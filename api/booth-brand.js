/**
 * Public read-only endpoint: returns safe public branding for a booth owner
 * (booth_name, logo_url, ui_theme, instagram_brand, tiktok_brand, follow_message)
 * so the guest QR download page (download.html) reflects the booth's brand.
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serviceHeaders() {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return res.status(500).json({ ok: false, error: 'Konfigurasi server belum lengkap.' });
  }

  const rawOwner = Array.isArray(req.query?.owner) ? req.query.owner[0] : req.query?.owner;
  const ownerId = String(rawOwner || '').trim();
  if (!UUID_RE.test(ownerId)) {
    return res.status(400).json({ ok: false, error: 'Owner ID tidak valid.' });
  }

  try {
    const profileQuery = new URLSearchParams({
      id: `eq.${ownerId}`,
      select: 'booth_name,logo_url,ui_theme',
      limit: '1'
    });
    const shareQuery = new URLSearchParams({
      user_id: `eq.${ownerId}`,
      select: 'instagram_brand,tiktok_brand,follow_message',
      limit: '1'
    });

    const [profRes, shareRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/profiles?${profileQuery}`, { headers: serviceHeaders() }),
      fetch(`${SUPABASE_URL}/rest/v1/content_sharing_settings?${shareQuery}`, { headers: serviceHeaders() }).catch(() => null)
    ]);

    const profRows = profRes.ok ? await profRes.json().catch(() => []) : [];
    const shareRows = (shareRes && shareRes.ok) ? await shareRes.json().catch(() => []) : [];

    const p = Array.isArray(profRows) ? profRows[0] : null;
    const s = Array.isArray(shareRows) ? shareRows[0] : null;

    if (!p && !s) {
      return res.status(404).json({ ok: false, error: 'Profil booth tidak ditemukan.' });
    }

    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600');
    return res.status(200).json({
      ok: true,
      brand: {
        booth_name: String(p?.booth_name || '').trim() || 'Lux Photobooth',
        logo_url: String(p?.logo_url || '').trim() || '',
        ui_theme: String(p?.ui_theme || '').trim() || 'pink',
        instagram_brand: String(s?.instagram_brand || '').trim() || '',
        tiktok_brand: String(s?.tiktok_brand || '').trim() || '',
        follow_message: String(s?.follow_message || '').trim() || ''
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error?.message || 'Gagal memuat branding booth.' });
  }
}
