import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

/**
 * Super-admin only endpoint: upload popup banner image to Cloudflare R2
 * (site/popup/<timestamp>.jpg) so popup banners serve with $0 egress
 * instead of consuming Supabase Storage Cached Egress.
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const R2_PUBLIC_URL = String(process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
const SUPER_ADMIN_EMAIL = String(process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com').trim().toLowerCase();
const MAX_BYTES = 2 * 1024 * 1024;

function getBearerToken(req) {
  const authorization = String(req.headers.authorization || '');
  return authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
}

async function verifySuperAdmin(accessToken) {
  if (!accessToken) {
    const err = new Error('Authorization token tidak ditemukan.');
    err.status = 401;
    throw err;
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${accessToken}` }
  });
  const user = await res.json().catch(() => ({}));
  if (!res.ok || !user?.email) {
    const err = new Error('Session tidak valid atau sudah kedaluwarsa.');
    err.status = 401;
    throw err;
  }
  if (String(user.email).trim().toLowerCase() !== SUPER_ADMIN_EMAIL) {
    const err = new Error('Akses ditolak. Hanya operator Lux Photobooth yang dapat mengunggah banner.');
    err.status = 403;
    throw err;
  }
  return user;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !R2_PUBLIC_URL || !process.env.R2_ENDPOINT || !process.env.R2_BUCKET) {
      return res.status(500).json({ ok: false, error: 'Konfigurasi server R2/Supabase belum lengkap.' });
    }

    await verifySuperAdmin(getBearerToken(req));

    let body = req.body || {};
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (_) { body = {}; }
    }

    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({ ok: false, error: 'Format gambar tidak valid (JPG/PNG/WebP).' });
    }

    const mime = match[1];
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > MAX_BYTES) {
      return res.status(400).json({ ok: false, error: 'Ukuran banner melebihi batas 2 MB.' });
    }

    const key = `site/popup/${Date.now()}.${ext}`;
    const client = new S3Client({
      region: 'auto',
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
      }
    });

    await client.send(new PutObjectCommand({
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mime,
      ContentLength: buffer.length,
      CacheControl: 'public, max-age=31536000, immutable'
    }));

    return res.status(200).json({ ok: true, key, url: `${R2_PUBLIC_URL}/${key}` });
  } catch (error) {
    console.error('Popup banner upload error:', error);
    return res.status(error?.status || 500).json({
      ok: false,
      error: error?.message || 'Gagal mengunggah banner ke R2.'
    });
  }
}
