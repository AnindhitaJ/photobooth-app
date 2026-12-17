/**
 * Public read-only contact, branding & event gallery endpoint:
 * - GET /api/admin-contact               -> super-admin WhatsApp number (for Free/Pro subscribe & support)
 * - GET /api/admin-contact?owner=<uuid>  -> public booth branding for guest QR download page
 * - GET /api/admin-contact?event=<uuid>  -> public read-only gallery strictly scoped to one event_id + owner user_id
 *
 * Combined into one route to stay within Vercel Hobby's 12 Serverless Functions limit.
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const R2_PUBLIC_URL = String(
  process.env.R2_PUBLIC_URL || 'https://media.lux-photo.web.id'
).replace(/\/+$/, '');
const SUPABASE_STORAGE_PUBLIC_URL = `${SUPABASE_URL}/storage/v1/object/public/photobooth`;
const R2_MIGRATION_DATE_MS = Date.parse('2026-07-16T17:00:00.000Z');
const SUPER_ADMIN_EMAIL = String(
  process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com'
).trim().toLowerCase();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serviceHeaders() {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`
  };
}

function normalizeWhatsApp(raw) {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  return digits;
}

function parsePhotoFilePath(path) {
  const cleanPath = String(path || '').trim().replace(/^\/+/, '');
  const fname = cleanPath.split('/').pop() || '';
  const accountFmt = fname.match(
    /^(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}|anon)_(\d{13})_(.+)$/i
  );
  const oldFmt = fname.match(/^(\d{13})_(.+)$/);
  const match = accountFmt || oldFmt;
  if (!match) return null;
  const ts = Number(match[1]);
  if (!Number.isFinite(ts)) return null;
  return { cleanPath, ts, rest: match[2] };
}

function getStorageUrlByDate(path, createdAt) {
  const rawPath = String(path || '').trim();
  if (/^https?:\/\//i.test(rawPath)) return rawPath;
  const parsed = parsePhotoFilePath(rawPath);
  const cleanPath = parsed ? parsed.cleanPath : rawPath.replace(/^\/+/, '');
  const ts = parsed ? parsed.ts : (Date.parse(createdAt || '') || 0);
  const baseUrl = ts >= R2_MIGRATION_DATE_MS ? R2_PUBLIC_URL : SUPABASE_STORAGE_PUBLIC_URL;
  return `${baseUrl}/${cleanPath}`;
}

async function fetchBrandForOwner(ownerId) {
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

  if (!p && !s) return null;
  return {
    booth_name: String(p?.booth_name || '').trim() || 'Lux Photobooth',
    logo_url: String(p?.logo_url || '').trim() || '',
    ui_theme: String(p?.ui_theme || '').trim() || 'pink',
    instagram_brand: String(s?.instagram_brand || '').trim() || '',
    tiktok_brand: String(s?.tiktok_brand || '').trim() || '',
    follow_message: String(s?.follow_message || '').trim() || ''
  };
}

async function handleBoothBrand(ownerId, res) {
  if (!UUID_RE.test(ownerId)) {
    return res.status(400).json({ ok: false, error: 'Owner ID tidak valid.' });
  }
  const brand = await fetchBrandForOwner(ownerId);
  if (!brand) {
    return res.status(404).json({ ok: false, error: 'Profil booth tidak ditemukan.' });
  }
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600');
  return res.status(200).json({ ok: true, brand });
}

async function handleEventGallery(eventId, res) {
  if (!UUID_RE.test(eventId)) {
    return res.status(400).json({ ok: false, error: 'ID event tidak valid.' });
  }

  // 1. Ambil metadata event & pastikan valid
  const evQuery = new URLSearchParams({
    id: `eq.${eventId}`,
    select: 'id,user_id,name,created_at',
    limit: '1'
  });
  const evRes = await fetch(`${SUPABASE_URL}/rest/v1/lux_events?${evQuery}`, {
    headers: serviceHeaders()
  });
  if (!evRes.ok) {
    throw new Error(`Gagal memuat data event (HTTP ${evRes.status})`);
  }
  const evRows = await evRes.json().catch(() => []);
  const ev = Array.isArray(evRows) ? evRows[0] : null;
  if (!ev || !ev.id || !ev.user_id) {
    return res.status(404).json({ ok: false, error: 'Galeri event tidak ditemukan atau sudah dihapus.' });
  }

  // 2. Query photo_sessions dengan DOUBLE LOCK: wajib event_id = ev.id DAN user_id = ev.user_id
  const photosQuery = new URLSearchParams({
    select: 'file_path,product_type,template_name,template_category,created_at,session_id,event_id,user_id',
    event_id: `eq.${ev.id}`,
    user_id: `eq.${ev.user_id}`,
    order: 'created_at.desc',
    limit: '1000'
  });

  const [photosRes, brand] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/photo_sessions?${photosQuery}`, { headers: serviceHeaders() }),
    fetchBrandForOwner(String(ev.user_id)).catch(() => null)
  ]);

  if (!photosRes.ok) {
    throw new Error(`Gagal memuat foto event (HTTP ${photosRes.status})`);
  }
  const rawRows = await photosRes.json().catch(() => []);
  const rows = Array.isArray(rawRows)
    ? rawRows.filter(r =>
        String(r?.event_id || '') === String(ev.id) &&
        String(r?.user_id || '') === String(ev.user_id)
      )
    : [];

  // 3. Group per sesi berdasarkan timestamp file
  const sessMap = {};
  rows.forEach(row => {
    const parsed = parsePhotoFilePath(row.file_path);
    if (!parsed) return;
    const { ts, rest } = parsed;
    if (!sessMap[ts]) {
      sessMap[ts] = {
        ts,
        created_at: row.created_at || new Date(ts).toISOString(),
        product_type: row.product_type || 'photostrip',
        template_name: row.template_name || '',
        strip_url: '',
        individuals: [],
        gif_url: ''
      };
    }
    if (row.product_type) sessMap[ts].product_type = row.product_type;
    if (row.template_name) sessMap[ts].template_name = row.template_name;

    const url = getStorageUrlByDate(row.file_path, row.created_at);
    if (rest.startsWith('strip') || rest.startsWith('foto.')) {
      if (!sessMap[ts].strip_url) sessMap[ts].strip_url = url;
    } else if (rest.startsWith('foto-')) {
      sessMap[ts].individuals.push({ name: rest, url });
    } else if (rest.startsWith('animated')) {
      sessMap[ts].gif_url = url;
    }
  });

  const sessions = Object.values(sessMap)
    .filter(s => Boolean(s.strip_url))
    .sort((a, b) => b.ts - a.ts)
    .map(s => ({
      ts: s.ts,
      created_at: s.created_at,
      product_type: String(s.product_type || '').toLowerCase() === 'photobox' ? 'photobox' : 'photostrip',
      template_name: s.template_name,
      strip_url: s.strip_url,
      individuals: s.individuals.sort((a, b) => a.name.localeCompare(b.name)).map(i => i.url),
      gif_url: s.gif_url
    }));

  res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30');
  return res.status(200).json({
    ok: true,
    event: {
      id: ev.id,
      name: String(ev.name || 'Event Photobooth').trim(),
      created_at: ev.created_at || null
    },
    brand: brand || {
      booth_name: 'Lux Photobooth',
      logo_url: '',
      ui_theme: 'pink',
      instagram_brand: '',
      tiktok_brand: '',
      follow_message: ''
    },
    sessions
  });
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
    const rawEvent = Array.isArray(req.query?.event) ? req.query.event[0] : req.query?.event;
    const eventId = String(rawEvent || '').trim();
    if (eventId) {
      return await handleEventGallery(eventId, res);
    }

    const rawOwner = Array.isArray(req.query?.owner) ? req.query.owner[0] : req.query?.owner;
    const ownerId = String(rawOwner || '').trim();
    if (ownerId) {
      return await handleBoothBrand(ownerId, res);
    }

    const query = new URLSearchParams({
      email: `eq.${SUPER_ADMIN_EMAIL}`,
      select: 'booth_name,whatsapp_number',
      limit: '1'
    });

    const response = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${query}`, {
      headers: serviceHeaders()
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
      error: error?.message || 'Gagal memuat data.'
    });
  }
}
