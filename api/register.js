/**
 * Vercel server route: public self-registration without email confirmation.
 * Uses Supabase Admin API with email_confirm: true so the user can sign in immediately.
 *
 * Required environment variables:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

function serviceHeaders(extra = {}) {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); }
  catch { return { message: text }; }
}

async function rollbackUser(userId) {
  if (!userId) return;
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: serviceHeaders()
  }).catch(() => {});
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return send(res, 500, {
      ok: false,
      error: 'Konfigurasi server belum lengkap (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).'
    });
  }

  try {
    let body = req.body || {};
    if (typeof body === 'string') {
      try { body = JSON.parse(body); }
      catch { return send(res, 400, { ok: false, error: 'Body JSON tidak valid.' }); }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};

    const email = String(body.email || '').trim().toLowerCase();
    const whatsapp = String(body.whatsapp_number || '').replace(/[\s\-().]/g, '');
    const password = String(body.password || '');
    const boothName = String(body.booth_name || '').trim() || email.split('@')[0] || 'LUX Photobooth';
    const permissions = ['all'];

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return send(res, 400, { ok: false, error: 'Format email tidak valid.' });
    }
    if (!/^\+?[0-9]{8,20}$/.test(whatsapp)) {
      return send(res, 400, { ok: false, error: 'Nomor HP / WhatsApp tidak valid (8–20 digit).' });
    }
    if (password.length < 6) {
      return send(res, 400, { ok: false, error: 'Password minimal 6 karakter.' });
    }
    if (password.length > 128) {
      return send(res, 400, { ok: false, error: 'Password terlalu panjang.' });
    }

    const createResponse = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: serviceHeaders(),
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          booth_name: boothName,
          whatsapp_number: whatsapp
        }
      })
    });
    const created = await readJson(createResponse);
    if (!createResponse.ok) {
      const rawMsg = String(created?.msg || created?.message || created?.error || '');
      if (/already been registered|already exists|duplicate/i.test(rawMsg)) {
        return send(res, 409, { ok: false, error: 'Email ini sudah terdaftar. Silakan login.' });
      }
      throw new Error(rawMsg || 'Gagal membuat akun.');
    }

    const userId = created?.id || created?.user?.id;
    if (!userId) throw new Error('Server tidak mengembalikan user ID.');

    const profileResponse = await fetch(`${SUPABASE_URL}/rest/v1/profiles?on_conflict=id`, {
      method: 'POST',
      headers: serviceHeaders({
        Prefer: 'resolution=merge-duplicates,return=representation'
      }),
      body: JSON.stringify({
        id: userId,
        booth_name: boothName,
        email,
        whatsapp_number: whatsapp,
        permissions
      })
    });
    const profile = await readJson(profileResponse);

    if (!profileResponse.ok) {
      await rollbackUser(userId);
      throw new Error(profile?.message || profile?.details || 'Gagal menyimpan profil akun.');
    }

    return send(res, 200, {
      ok: true,
      user: {
        id: userId,
        email,
        booth_name: boothName,
        whatsapp_number: whatsapp
      }
    });
  } catch (error) {
    return send(res, error?.statusCode || 400, {
      ok: false,
      error: error?.message || 'Gagal mendaftarkan akun.'
    });
  }
}
