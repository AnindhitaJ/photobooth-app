import { timingSafeEqual } from 'node:crypto';

/**
 * Vercel Cron Job (harian pukul 00:00 UTC / 07:00 WIB):
 * 1. Hapus file Supabase Storage (results/) yang lebih tua dari masa retensi.
 * 2. Kirim email otomatis via Resend:
 *    - Akun Ex-Pro (sudah expired): follow-up perpanjangan pada H+3, H+30, dan H+90 setelah expired.
 *    - Akun Free (belum pernah Pro): penawaran upgrade Pro + fitur pada H+3 setelah daftar dan setiap 30 hari sekali (H+33, H+63, dst).
 *
 * Digabung dalam satu route agar tetap berada di batas 12 Serverless Functions Vercel Hobby.
 *
 * Environment variables:
 * - CRON_SECRET (wajib)
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY (wajib untuk email reminder otomatis)
 * - RESEND_API_KEY (wajib untuk kirim email otomatis)
 * - SUPER_ADMIN_EMAIL (opsional, default: luxphotobooth.id@gmail.com)
 * - EMAIL_FROM (opsional, default: LUX Photobooth <noreply@lux-photo.web.id>)
 * - EMAIL_REPLY_TO (opsional, default: SUPER_ADMIN_EMAIL)
 * - APP_URL (opsional, default: https://lux-photo.web.id)
 */

const SUPABASE_URL = String(
  process.env.SUPABASE_URL || 'https://eguiubpsijwjwxaxvkhi.supabase.co'
).replace(/\/$/, '');
const SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const STORAGE_KEY = SERVICE_ROLE_KEY
  || process.env.SUPABASE_ANON_KEY
  || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVndWl1YnBzaWp3and4YXh2a2hpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzMTM4NTcsImV4cCI6MjA5NDg4OTg1N30.jwFtqnsbWlhSEtEeF-ZTEBq63CUQpN4jHPRmFpY827o';
const BUCKET = process.env.SUPABASE_BUCKET || 'photobooth';
const RETENTION_DAYS = Math.max(1, Number(process.env.RETENTION_DAYS || 14));
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const SUPER_ADMIN_EMAIL = String(
  process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com'
).trim().toLowerCase();
const RESEND_API_KEY = String(process.env.RESEND_API_KEY || '').trim();
const EMAIL_FROM = String(
  process.env.EMAIL_FROM || 'LUX Photobooth <noreply@lux-photo.web.id>'
).trim();
const EMAIL_REPLY_TO = String(
  process.env.EMAIL_REPLY_TO || SUPER_ADMIN_EMAIL
).trim();
const APP_URL = String(
  process.env.APP_URL || 'https://lux-photo.web.id'
).replace(/\/$/, '');

const MAX_EMAILS_PER_RUN = Math.min(
  50,
  Math.max(1, Number(process.env.REMINDER_MAX_PER_RUN || 15))
);
const RESEND_SEND_DELAY_MS = 550;
const NEVER_PRO_COOLDOWN_DAYS = 25;

const EXPIRED_MILESTONES = Object.freeze([
  { days: 3, type: 'expired_h3', code: 'h3' },
  { days: 30, type: 'expired_h30', code: 'h30' },
  { days: 90, type: 'expired_h90', code: 'h90' }
]);

const PRO_FEATURES = Object.freeze([
  {
    title: 'Tanpa Watermark',
    desc: 'Hasil cetak dan foto digital tampil bersih profesional dengan branding booth Kakak sendiri.'
  },
  {
    title: 'QR Code Download Instan, GIF & Live Strip',
    desc: 'Tamu cukup scan QR untuk langsung simpan foto HD, foto satuan, GIF bergerak, dan video Live Strip ke HP.'
  },
  {
    title: 'Upload Template Frame Custom',
    desc: 'Unggah desain frame PNG transparan milik sendiri dan atur slot foto, teks, serta kategori acara.'
  },
  {
    title: 'Cloud Galeri & Cetak Ulang',
    desc: 'Semua hasil sesi tersimpan rapi di cloud sehingga mudah diunduh atau dicetak ulang kapan saja.'
  },
  {
    title: 'Mode Event & Welcome Screen Custom',
    desc: 'Buat sesi khusus wedding, ulang tahun, atau corporate lengkap dengan welcome screen dan pilihan template terkontrol.'
  },
  {
    title: '10+ Mode Produk Kreatif',
    desc: 'Photostrip 5x15, Photobox 10x15, Vintage Film, ID Card, Magazine Cover, Trading Card, Kalender, hingga Ganci.'
  }
]);

function storageHeaders() {
  return {
    apikey: STORAGE_KEY,
    Authorization: `Bearer ${STORAGE_KEY}`,
    'Content-Type': 'application/json'
  };
}

function serviceHeaders(extra = {}) {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); }
  catch { return { message: text }; }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateTimeID(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta'
  }).format(d) + ' WIB';
}

function normalizeWhatsApp(raw) {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  return digits;
}

function buildWhatsAppUrl(adminWa, message) {
  const wa = normalizeWhatsApp(adminWa);
  if (!wa) return '';
  return `https://wa.me/${encodeURIComponent(wa)}?text=${encodeURIComponent(message)}`;
}

// ── STORAGE CLEANUP ──────────────────────────────────────────────────────────

function fileTimestamp(file) {
  const createdAt = Date.parse(file?.created_at || file?.createdAt || '');
  if (Number.isFinite(createdAt)) return createdAt;

  // Format upload aplikasi: <userId>_<13 digit timestamp>_<filename>.
  const nameMatch = String(file?.name || '').match(/(?:^|_)(\d{13})(?:_|$)/);
  return nameMatch ? Number(nameMatch[1]) : NaN;
}

async function listAllFiles() {
  const allFiles = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`, {
      method: 'POST',
      headers: storageHeaders(),
      body: JSON.stringify({
        prefix: 'results/',
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: 'created_at', order: 'asc' }
      })
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`List gagal: HTTP ${response.status}${detail ? ` — ${detail}` : ''}`);
    }

    const page = await response.json();
    if (!Array.isArray(page)) throw new Error('Response Supabase Storage tidak valid');
    allFiles.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return allFiles;
}

async function runStorageCleanup(now) {
  const log = [];
  const files = await listAllFiles();
  const toDelete = [];

  for (const file of files) {
    if (!file?.name) continue;
    const timestamp = fileTimestamp(file);
    if (!Number.isFinite(timestamp)) {
      log.push(`LEWATI: ${file.name} (tanggal tidak dikenali)`);
      continue;
    }

    const age = now - timestamp;
    if (age > RETENTION_MS) {
      toDelete.push(`results/${file.name}`);
      log.push(`HAPUS: ${file.name} (umur ${Math.floor(age / DAY_MS)} hari)`);
    }
  }

  const BATCH_SIZE = 100;
  let totalDeleted = 0;
  for (let i = 0; i < toDelete.length; i += BATCH_SIZE) {
    const batch = toDelete.slice(i, i + BATCH_SIZE);
    const response = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}`, {
      method: 'DELETE',
      headers: storageHeaders(),
      body: JSON.stringify({ prefixes: batch })
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      log.push(`GAGAL batch ${i}-${i + batch.length - 1}: HTTP ${response.status}${detail ? ` — ${detail}` : ''}`);
      continue;
    }

    const deleted = await response.json().catch(() => []);
    totalDeleted += Array.isArray(deleted) ? deleted.length : batch.length;
  }

  return {
    retentionDays: RETENTION_DAYS,
    checked: files.length,
    candidates: toDelete.length,
    deleted: totalDeleted,
    message: toDelete.length ? `${totalDeleted} file dihapus` : 'Tidak ada file yang perlu dihapus',
    log
  };
}

// ── AUTOMATED PRO REMINDER & OFFER EMAILS ────────────────────────────────────

async function fetchAllRestRows(pathWithQuery) {
  const rows = [];
  const separator = pathWithQuery.includes('?') ? '&' : '?';
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const url = `${SUPABASE_URL}/rest/v1/${pathWithQuery}${separator}limit=${PAGE_SIZE}&offset=${offset}`;
    const response = await fetch(url, { headers: serviceHeaders() });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Query ${pathWithQuery} gagal: HTTP ${response.status}${detail ? ` — ${detail}` : ''}`);
    }
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error(`Response tidak valid untuk ${pathWithQuery}`);
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

export function evaluateUserReminder(user, context) {
  const {
    nowMs = Date.now(),
    everProUserIds = new Set(),
    lastProEndByUser = new Map(),
    sentKeys = new Set(),
    lastNeverProSentAtByUser = new Map(),
    superAdminEmail = SUPER_ADMIN_EMAIL
  } = context || {};

  if (!user || user.is_active === false) return null;

  const email = String(user.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return null;
  if (email === superAdminEmail) return null;

  const isMarkedPro = user.plan === 'pro';
  const profileProEndMs = user.pro_ends_at ? Date.parse(user.pro_ends_at) : NaN;
  const hasValidProEnd = !user.pro_ends_at || (Number.isFinite(profileProEndMs) && profileProEndMs > nowMs);
  if (isMarkedPro && hasValidProEnd) return null; // Masih Pro aktif

  const hasEverSubscribed = Boolean(user.pro_ends_at) || everProUserIds.has(user.id);

  if (hasEverSubscribed) {
    const rawExpiredAt = user.pro_ends_at || lastProEndByUser.get(user.id) || null;
    const expiredMs = rawExpiredAt ? Date.parse(rawExpiredAt) : NaN;
    if (!Number.isFinite(expiredMs) || expiredMs > nowMs) return null;

    const daysSinceExpired = Math.floor((nowMs - expiredMs) / DAY_MS);
    const expiredDateKey = new Date(expiredMs).toISOString().slice(0, 10);

    for (const milestone of EXPIRED_MILESTONES) {
      if (daysSinceExpired >= milestone.days && daysSinceExpired <= milestone.days + 1) {
        const cycleKey = `expired:${expiredDateKey}:${milestone.code}`;
        const dedupeKey = `${user.id}|${milestone.type}|${cycleKey}`;
        if (sentKeys.has(dedupeKey)) return null;
        return {
          userId: user.id,
          email,
          boothName: String(user.booth_name || '').trim(),
          reminderType: milestone.type,
          cycleKey,
          referenceAt: new Date(expiredMs).toISOString(),
          daysSince: daysSinceExpired,
          expiredAt: new Date(expiredMs).toISOString()
        };
      }
    }
    return null;
  }

  // Belum pernah berlangganan Pro sama sekali
  const createdMs = user.created_at ? Date.parse(user.created_at) : NaN;
  if (!Number.isFinite(createdMs) || createdMs > nowMs) return null;

  const daysSinceSignup = Math.floor((nowMs - createdMs) / DAY_MS);

  // H+3 setelah daftar (jendela s/d H+7 sebagai catch-up jika cron sempat terlewat; tetap aman anti-dobel via dedupeKey)
  if (daysSinceSignup >= 3 && daysSinceSignup <= 7) {
    const reminderType = 'never_pro_h3';
    const cycleKey = 'never_pro:h3';
    const dedupeKey = `${user.id}|${reminderType}|${cycleKey}`;
    if (sentKeys.has(dedupeKey)) return null;
    return {
      userId: user.id,
      email,
      boothName: String(user.booth_name || '').trim(),
      reminderType,
      cycleKey,
      referenceAt: new Date(createdMs).toISOString(),
      daysSince: daysSinceSignup,
      expiredAt: null
    };
  }

  // Setiap 30 hari sekali setelah H+3 (H+33, H+63, H+93, dst)
  const daysAfterH3 = daysSinceSignup - 3;
  if (daysAfterH3 >= 30 && (daysAfterH3 % 30) <= 1) {
    const periodIndex = Math.floor(daysAfterH3 / 30);
    const milestoneDay = 3 + periodIndex * 30;
    const reminderType = 'never_pro_monthly';
    const cycleKey = `never_pro:d${milestoneDay}`;
    const dedupeKey = `${user.id}|${reminderType}|${cycleKey}`;
    if (sentKeys.has(dedupeKey)) return null;

    const lastSentMs = lastNeverProSentAtByUser.get(user.id);
    if (Number.isFinite(lastSentMs) && (nowMs - lastSentMs) < NEVER_PRO_COOLDOWN_DAYS * DAY_MS) {
      return null;
    }

    return {
      userId: user.id,
      email,
      boothName: String(user.booth_name || '').trim(),
      reminderType,
      cycleKey,
      referenceAt: new Date(createdMs).toISOString(),
      daysSince: daysSinceSignup,
      expiredAt: null
    };
  }

  return null;
}

export function buildReminderEmailPayload(job, options = {}) {
  const appUrl = String(options.appUrl || APP_URL).replace(/\/$/, '');
  const adminWa = String(options.adminWa || '').trim();
  const email = String(job.email || '').trim().toLowerCase();
  const rawBoothName = String(job.boothName || '').trim();
  const hasCustomBoothName = rawBoothName && rawBoothName.toLowerCase() !== 'photobooth' && rawBoothName.toLowerCase() !== 'my photobooth';
  const greeting = hasCustomBoothName ? `Halo Kak ${rawBoothName},` : 'Halo Kak,';
  const isExpiredFlow = job.reminderType.startsWith('expired_');

  let actionTitle = '';
  let subject = '';
  let intro = '';
  let ctaLabel = '';
  let waPrefill = '';

  if (job.reminderType === 'expired_h3') {
    actionTitle = 'Masa Aktif Paket Pro Baru Saja Berakhir';
    subject = 'Pengingat Perpanjangan Paket Pro — LUX Photobooth';
    intro = 'Masa aktif paket Pro untuk akun LUX Photobooth Kakak baru saja berakhir 3 hari yang lalu. Yuk perpanjang sekarang supaya seluruh fitur Pro tetap lancar dipakai untuk event dan operasional booth berikutnya!';
    ctaLabel = 'Perpanjang Paket Pro';
    waPrefill = `Halo Admin LUX Photobooth, saya ingin perpanjang paket Pro untuk akun ${email}.`;
  } else if (job.reminderType === 'expired_h30') {
    actionTitle = 'Sudah 1 Bulan Tanpa Fitur Pro — Yuk Aktifkan Lagi!';
    subject = 'Yuk Perpanjang Paket Pro — LUX Photobooth';
    intro = 'Sudah 30 hari sejak masa aktif paket Pro untuk akun Kakak berakhir. Kalau ada jadwal event, wedding, atau operasional booth dalam waktu dekat, yuk aktifkan kembali paket Pro agar hasil foto tetap bebas watermark dan siap QR download instan.';
    ctaLabel = 'Perpanjang Paket Pro';
    waPrefill = `Halo Admin LUX Photobooth, saya ingin mengaktifkan kembali paket Pro untuk akun ${email}.`;
  } else if (job.reminderType === 'expired_h90') {
    actionTitle = 'Kami Rindu Booth Kakak di Paket Pro!';
    subject = 'Siap Event Lagi? Perpanjang Paket Pro — LUX Photobooth';
    intro = 'Sudah 3 bulan sejak masa aktif paket Pro Kakak berakhir. Akun LUX Photobooth Kakak masih tersimpan aman — kapan pun siap dipakai lagi untuk event atau studio, Kakak bisa langsung perpanjang paket Pro dengan proses cepat.';
    ctaLabel = 'Aktifkan Kembali Pro';
    waPrefill = `Halo Admin LUX Photobooth, saya ingin perpanjang paket Pro untuk akun ${email}.`;
  } else if (job.reminderType === 'never_pro_h3') {
    actionTitle = 'Tingkatkan Booth Kakak dengan Paket Pro!';
    subject = 'Coba Fitur Lengkap Paket Pro — LUX Photobooth';
    intro = 'Terima kasih sudah mendaftar dan mencoba LUX Photobooth! Sudah 3 hari sejak Kakak bergabung — jika Kakak ingin hasil foto yang lebih profesional untuk kebutuhan booth, wedding, atau event, yuk upgrade ke paket Pro dan nikmati semua fitur unggulannya.';
    ctaLabel = 'Upgrade ke Paket Pro';
    waPrefill = `Halo Admin LUX Photobooth, saya tertarik upgrade ke paket Pro untuk akun ${email}. Boleh info daftar paketnya?`;
  } else {
    actionTitle = 'Maksimalkan Event & Studio dengan Paket Pro';
    subject = 'Penawaran Upgrade Paket Pro — LUX Photobooth';
    intro = 'Masih menggunakan akun Free di LUX Photobooth? Jika Kakak sedang menyiapkan event, wedding, atau ingin meningkatkan kualitas layanan photobooth, paket Pro hadir dengan fitur lengkap yang langsung siap pakai dari browser.';
    ctaLabel = 'Upgrade ke Paket Pro';
    waPrefill = `Halo Admin LUX Photobooth, saya tertarik upgrade ke paket Pro untuk akun ${email}. Boleh info daftar paketnya?`;
  }

  const waUrl = buildWhatsAppUrl(adminWa, waPrefill);
  const primaryHref = waUrl || appUrl;
  const primaryBtnText = waUrl ? `${ctaLabel} via WhatsApp` : 'Buka LUX Photobooth';

  const rows = isExpiredFlow
    ? [
        ['Akun Email', email || '-'],
        ['Nama Photobooth', rawBoothName || '-'],
        ['Status Saat Ini', 'Free (Masa aktif Pro berakhir)'],
        ['Berakhir Pada', formatDateTimeID(job.expiredAt)],
        ['Pilihan Paket Pro', '1 Minggu / 1 Bulan / 3 Bulan']
      ]
    : [
        ['Akun Email', email || '-'],
        ['Nama Photobooth', rawBoothName || '-'],
        ['Status Saat Ini', 'Free'],
        ['Pilihan Paket Pro', '1 Minggu / 1 Bulan / 3 Bulan']
      ];

  const rowsHtml = rows.map(([label, val], idx) => {
    const borderTop = idx === 0 ? '' : 'border-top:1px solid #e2e8f0;';
    return `
      <tr>
        <td style="padding:11px 14px;font-size:13px;color:#64748b;font-weight:600;width:38%;vertical-align:top;${borderTop}">${escapeHtml(label)}</td>
        <td style="padding:11px 14px;font-size:13px;color:#0f172a;font-weight:700;vertical-align:top;${borderTop}">${escapeHtml(val)}</td>
      </tr>
    `;
  }).join('');

  const featuresHeading = isExpiredFlow
    ? 'Fitur Pro yang langsung aktif kembali:'
    : 'Fitur unggulan yang Kakak dapatkan di Paket Pro:';

  const featuresHtml = PRO_FEATURES.map((feat, idx) => {
    const borderTop = idx === 0 ? '' : 'border-top:1px solid #e2e8f0;';
    return `
      <tr>
        <td style="padding:10px 14px;font-size:13px;line-height:1.5;${borderTop}">
          <div style="color:#0f172a;font-weight:700;margin-bottom:2px;"><span style="color:#f59e0b;margin-right:6px;">&#10003;</span>${escapeHtml(feat.title)}</div>
          <div style="color:#475569;font-size:12.5px;">${escapeHtml(feat.desc)}</div>
        </td>
      </tr>
    `;
  }).join('');

  const secondaryLinkHtml = waUrl
    ? `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">Atau buka langsung dashboard LUX Photobooth di <a href="${escapeHtml(appUrl)}" target="_blank" rel="noopener" style="color:#0f172a;font-weight:700;text-decoration:underline;">${escapeHtml(appUrl.replace(/^https?:\/\//, ''))}</a>.</p>`
    : '';

  const text = [
    greeting,
    '',
    intro,
    '',
    'Ringkasan akun Kakak:',
    ...rows.map(([label, val]) => `- ${label.padEnd(18, ' ')}: ${val}`),
    '',
    featuresHeading,
    ...PRO_FEATURES.map((feat) => `- ${feat.title}: ${feat.desc}`),
    '',
    waUrl
      ? `${ctaLabel} via WhatsApp: ${waUrl}`
      : `Buka LUX Photobooth: ${appUrl}`,
    '',
    'Jika ingin tanya paket, harga terbaru, atau butuh bantuan aktivasi, cukup balas email ini ya Kak. Tim kami siap membantu!',
    '',
    'Terima kasih telah mempercayakan LUX Photobooth.',
    '',
    'Salam hangat,',
    'Tim LUX Photobooth'
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);padding:26px 28px;text-align:left;">
              <div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#f59e0b;font-weight:800;margin-bottom:6px;">LUX PHOTOBOOTH</div>
              <div style="font-size:21px;line-height:1.3;color:#ffffff;font-weight:800;">${escapeHtml(actionTitle)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 18px;">
              <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#0f172a;font-weight:700;">${escapeHtml(greeting)}</p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#334155;">${escapeHtml(intro)}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:18px;">
                ${rowsHtml}
              </table>

              <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(featuresHeading)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:22px;">
                ${featuresHtml}
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                <tr>
                  <td style="border-radius:10px;background-color:#0f172a;">
                    <a href="${escapeHtml(primaryHref)}" target="_blank" rel="noopener" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">${escapeHtml(primaryBtnText)}</a>
                  </td>
                </tr>
              </table>

              ${secondaryLinkHtml}
              <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#475569;">Jika ingin tanya paket, harga terbaru, atau butuh bantuan aktivasi, cukup balas email ini ya Kak. Tim kami siap membantu!</p>

              <p style="margin:0;font-size:13px;line-height:1.6;color:#0f172a;">
                Terima kasih telah mempercayakan LUX Photobooth.<br>
                <strong>Tim LUX Photobooth</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:12px;color:#64748b;text-align:center;">
              Email ini dikirim otomatis dari sistem LUX Photobooth &bull; <a href="${escapeHtml(appUrl)}" style="color:#475569;text-decoration:underline;">${escapeHtml(appUrl.replace(/^https?:\/\//, ''))}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

async function sendViaResend({ to, subject, html, text }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      reply_to: EMAIL_REPLY_TO,
      subject,
      html,
      text
    })
  });
  const data = await readJson(response);
  if (!response.ok) {
    const msg = data?.message || data?.error?.message || `Resend HTTP ${response.status}`;
    throw new Error(msg);
  }
  return data?.id || null;
}

async function recordReminderLog(entry) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/email_reminder_logs`, {
    method: 'POST',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify(entry)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Simpan log reminder gagal: HTTP ${response.status}${detail ? ` — ${detail}` : ''}`);
  }
}

async function runProReminders(nowMs, { dryRun = false } = {}) {
  if (!SERVICE_ROLE_KEY) {
    return {
      skipped: true,
      reason: 'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.'
    };
  }
  if (!dryRun && !RESEND_API_KEY) {
    return {
      skipped: true,
      reason: 'RESEND_API_KEY belum dikonfigurasi.'
    };
  }

  const [profiles, extensionLogs, reminderLogs] = await Promise.all([
    fetchAllRestRows('profiles?select=id,email,booth_name,plan,pro_ends_at,is_active,created_at,whatsapp_number'),
    fetchAllRestRows('pro_extension_logs?select=owner_user_id,new_pro_ends_at,created_at&order=created_at.desc'),
    fetchAllRestRows('email_reminder_logs?select=user_id,reminder_type,cycle_key,status,sent_at&status=eq.sent')
  ]);

  const everProUserIds = new Set();
  const lastProEndByUser = new Map();
  for (const row of extensionLogs) {
    if (!row?.owner_user_id) continue;
    everProUserIds.add(row.owner_user_id);
    if (row.new_pro_ends_at && !lastProEndByUser.has(row.owner_user_id)) {
      lastProEndByUser.set(row.owner_user_id, row.new_pro_ends_at);
    }
  }

  const sentKeys = new Set();
  const lastNeverProSentAtByUser = new Map();
  for (const row of reminderLogs) {
    if (!row?.user_id || !row?.reminder_type || !row?.cycle_key) continue;
    sentKeys.add(`${row.user_id}|${row.reminder_type}|${row.cycle_key}`);
    if (row.reminder_type.startsWith('never_pro_') && row.sent_at) {
      const ts = Date.parse(row.sent_at);
      const prev = lastNeverProSentAtByUser.get(row.user_id);
      if (Number.isFinite(ts) && (!Number.isFinite(prev) || ts > prev)) {
        lastNeverProSentAtByUser.set(row.user_id, ts);
      }
    }
  }

  const adminProfile = profiles.find(
    (p) => String(p?.email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL
  );
  const adminWa = normalizeWhatsApp(adminProfile?.whatsapp_number || '');

  const dueJobs = [];
  for (const user of profiles) {
    const job = evaluateUserReminder(user, {
      nowMs,
      everProUserIds,
      lastProEndByUser,
      sentKeys,
      lastNeverProSentAtByUser,
      superAdminEmail: SUPER_ADMIN_EMAIL
    });
    if (job) dueJobs.push(job);
  }

  const toProcess = dueJobs.slice(0, MAX_EMAILS_PER_RUN);
  const sent = [];
  const failed = [];

  for (let i = 0; i < toProcess.length; i++) {
    const job = toProcess[i];
    if (dryRun) {
      sent.push({
        email: job.email,
        reminderType: job.reminderType,
        cycleKey: job.cycleKey,
        daysSince: job.daysSince,
        dryRun: true
      });
      continue;
    }

    const { subject, text, html } = buildReminderEmailPayload(job, { appUrl: APP_URL, adminWa });
    try {
      const resendId = await sendViaResend({ to: job.email, subject, html, text });
      await recordReminderLog({
        user_id: job.userId,
        email: job.email,
        reminder_type: job.reminderType,
        cycle_key: job.cycleKey,
        reference_at: job.referenceAt,
        resend_id: resendId,
        status: 'sent'
      });
      sent.push({
        email: job.email,
        reminderType: job.reminderType,
        cycleKey: job.cycleKey,
        resendId
      });
    } catch (err) {
      const errMsg = err?.message || String(err);
      failed.push({
        email: job.email,
        reminderType: job.reminderType,
        cycleKey: job.cycleKey,
        error: errMsg
      });
      await recordReminderLog({
        user_id: job.userId,
        email: job.email,
        reminder_type: job.reminderType,
        cycle_key: job.cycleKey,
        reference_at: job.referenceAt,
        status: 'failed',
        error_message: errMsg.slice(0, 500)
      }).catch(() => {});
    }

    if (i < toProcess.length - 1) {
      await sleep(RESEND_SEND_DELAY_MS);
    }
  }

  return {
    dryRun,
    checkedProfiles: profiles.length,
    dueCount: dueJobs.length,
    processed: toProcess.length,
    deferred: Math.max(0, dueJobs.length - toProcess.length),
    sentCount: sent.length,
    failedCount: failed.length,
    sent,
    failed
  };
}

// ── AUTH & HANDLER ───────────────────────────────────────────────────────────

function isValidCronAuth(authHeader, secret) {
  const expected = Buffer.from(`Bearer ${secret}`, 'utf8');
  const provided = Buffer.from(String(authHeader || ''), 'utf8');
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const cronSecret = String(process.env.CRON_SECRET || '').trim();
  if (!cronSecret) {
    return res.status(500).json({
      success: false,
      error: 'CRON_SECRET belum dikonfigurasi di environment.'
    });
  }

  if (!isValidCronAuth(req.headers.authorization, cronSecret)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const now = Date.now();
  const task = String(req.query?.task || 'all').trim().toLowerCase();
  const dryRun = String(req.query?.dryRun || '').trim() === '1';
  const shouldRunCleanup = task === 'all' || task === 'cleanup';
  const shouldRunReminders = task === 'all' || task === 'reminders';

  let cleanupResult = null;
  let cleanupError = null;
  let remindersResult = null;
  let remindersError = null;

  if (shouldRunCleanup) {
    try {
      cleanupResult = await runStorageCleanup(now);
    } catch (error) {
      cleanupError = error?.message || String(error);
    }
  }

  if (shouldRunReminders) {
    try {
      remindersResult = await runProReminders(now, { dryRun });
    } catch (error) {
      remindersError = error?.message || String(error);
    }
  }

  const hasError = Boolean(cleanupError || remindersError);
  return res.status(hasError ? 500 : 200).json({
    success: !hasError,
    ...(cleanupResult || {}),
    cleanupError,
    reminders: remindersResult,
    remindersError
  });
}
