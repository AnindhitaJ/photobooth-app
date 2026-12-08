import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const R2_PUBLIC_URL = String(process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
const SUPER_ADMIN_EMAIL = String(process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com').trim().toLowerCase();

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/webm', 'video/mp4', 'application/json'
]);

function getBearerToken(req) {
  const authorization = String(req.headers.authorization || '');
  return authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
}

async function verifyProUser(accessToken) {
  if (!accessToken) {
    const err = new Error('Session tidak ditemukan. Login ulang.');
    err.status = 401;
    throw err;
  }
  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${accessToken}` }
  });
  const user = await userRes.json().catch(() => ({}));
  if (!userRes.ok || !user?.id) {
    const err = new Error('Session tidak valid atau sudah kedaluwarsa.');
    err.status = 401;
    throw err;
  }
  if (String(user.email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL) return user;

  const query = new URLSearchParams({ id: `eq.${user.id}`, select: 'plan,pro_ends_at,is_active', limit: '1' });
  const profRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}` }
  });
  const rows = await profRes.json().catch(() => []);
  const profile = Array.isArray(rows) ? rows[0] : null;
  const isPro = Boolean(
    profile &&
    profile.is_active !== false &&
    profile.plan === 'pro' &&
    (!profile.pro_ends_at || Date.parse(profile.pro_ends_at) > Date.now())
  );
  if (!isPro) {
    const err = new Error('Upload ke cloud hanya tersedia di versi Pro.');
    err.status = 403;
    throw err;
  }
  return user;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !R2_PUBLIC_URL) {
      return res.status(500).json({ error: 'Konfigurasi server belum lengkap.' });
    }

    const user = await verifyProUser(getBearerToken(req));
    const { fileName, contentType, data } = req.body || {};

    const cleanName = String(fileName || '').trim();
    const expectedPrefix = `results/${user.id}_`;
    if (!cleanName.startsWith(expectedPrefix) || cleanName.includes('..') || !/^results\/[A-Za-z0-9._-]+$/.test(cleanName)) {
      return res.status(400).json({ error: 'Nama file tidak valid.' });
    }

    const mime = String(contentType || 'image/jpeg').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(mime)) {
      return res.status(400).json({ error: 'Tipe file tidak diizinkan.' });
    }

    const buffer = Buffer.from(String(data || ''), 'base64');
    if (!buffer.length || buffer.length > MAX_BYTES) {
      return res.status(400).json({ error: 'Ukuran file tidak valid atau melebihi 4 MB.' });
    }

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
      Key: cleanName,
      Body: buffer,
      ContentType: mime
    }));

    return res.status(200).json({ url: `${R2_PUBLIC_URL}/${cleanName}` });
  } catch (e) {
    console.error('Upload error:', e);
    return res.status(e?.status || 500).json({ error: e?.message || 'Upload gagal' });
  }
}
