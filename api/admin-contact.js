/**
 * Public read-only endpoint: returns the WhatsApp contact number registered
 * on the super-admin account (default: luxphotobooth.id@gmail.com) so Free
 * users can contact or subscribe via WhatsApp.
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPER_ADMIN_EMAIL = String(
  process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com'
).trim().toLowerCase();

function normalizeWhatsApp(raw) {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  return digits;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return res.status(500).json({ ok: false, error: 'Konfigurasi server belum lengkap.' });
  }

  try {
    const query = new URLSearchParams({
      email: `eq.${SUPER_ADMIN_EMAIL}`,
      select: 'booth_name,whatsapp_number',
      limit: '1'
    });

    const response = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`
      }
    });

    const rows = await response.json().catch(() => []);
    if (!response.ok) {
      throw new Error(`Gagal memuat kontak admin (HTTP ${response.status})`);
    }

    const row = Array.isArray(rows) ? rows[0] : null;
    const whatsapp = normalizeWhatsApp(row?.whatsapp_number);
    if (!whatsapp) {
      return res.status(404).json({
        ok: false,
        error: 'Nomor WhatsApp admin belum terdaftar di profil.'
      });
    }

    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600');
    return res.status(200).json({
      ok: true,
      booth_name: row?.booth_name || 'Lux Photobooth',
      whatsapp_number: whatsapp
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error?.message || 'Gagal memuat kontak admin.'
    });
  }
}
