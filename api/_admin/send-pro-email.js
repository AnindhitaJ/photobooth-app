/**
 * Vercel server route: send Pro activation/renewal confirmation email via Resend HTTP API.
 * Only the LUX super admin is authorized.
 *
 * Required environment variables:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - RESEND_API_KEY
 * Optional:
 * - SUPER_ADMIN_EMAIL (default: luxphotobooth.id@gmail.com)
 * - EMAIL_FROM (default: LUX Photobooth <noreply@lux-photo.web.id>)
 * - EMAIL_REPLY_TO (default: SUPER_ADMIN_EMAIL)
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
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

function send(res, status, body) {
  res.status(status).json(body);
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try { return JSON.parse(text); }
  catch { return { message: text }; }
}

async function verifyRequester(accessToken) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${accessToken}`
    }
  });
  const data = await readJson(response);
  if (!response.ok || !data?.email) {
    const error = new Error('Session admin tidak valid atau sudah kedaluwarsa.');
    error.statusCode = 401;
    throw error;
  }
  if (String(data.email).trim().toLowerCase() !== SUPER_ADMIN_EMAIL) {
    const error = new Error('Akses ditolak. Hanya super admin yang dapat mengirim email konfirmasi.');
    error.statusCode = 403;
    throw error;
  }
  return data;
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

function buildEmailPayload(data) {
  const isExtend = data.actionType === 'extend_pro';
  const email = String(data.email || '').trim().toLowerCase();
  const rawBoothName = String(data.boothName || '').trim();
  const hasCustomBoothName = rawBoothName && rawBoothName.toLowerCase() !== 'photobooth';
  const greeting = hasCustomBoothName ? `Halo Kak ${rawBoothName},` : 'Halo Kak,';
  const actionTitle = isExtend ? 'Perpanjangan Paket Pro Berhasil' : 'Paket Pro Sudah Aktif!';
  const subject = isExtend
    ? 'Konfirmasi Perpanjangan Paket Pro — LUX Photobooth'
    : 'Paket Pro LUX Photobooth Sudah Aktif!';

  const intro = isExtend
    ? 'Terima kasih telah memperpanjang langganan paket Pro LUX Photobooth! Masa aktif Pro untuk akun Kakak sudah berhasil diperbarui.'
    : 'Selamat! Akun LUX Photobooth Kakak kini sudah resmi aktif dengan paket Pro. Seluruh fitur Pro sekarang siap digunakan untuk kebutuhan booth dan event.';

  const previousDaysLeft = Number(data.previousDaysLeft || 0);
  const newDaysLeft = Number(data.newDaysLeft || 0);
  const durationLabel = String(data.durationLabel || 'Paket Pro').trim();
  const previousStatus = data.wasPro
    ? `Pro aktif (sisa ${previousDaysLeft} hari, s.d. ${formatDateTimeID(data.previousProEndsAt)})`
    : String(data.previousPlanLabel || 'Free');
  const newStatus = `Aktif ${newDaysLeft} hari (berlaku s.d. ${formatDateTimeID(data.newProEndsAt)})`;
  const processedAt = formatDateTimeID(data.performedAt || new Date().toISOString());

  const text = [
    greeting,
    '',
    intro,
    '',
    'Berikut rincian layanan Kakak:',
    `- Akun Email        : ${email || '-'}`,
    `- Nama Photobooth   : ${rawBoothName || '-'}`,
    `- Paket             : Pro (${durationLabel})`,
    `- Status Sebelumnya : ${previousStatus}`,
    `- Masa Aktif Baru   : ${newStatus}`,
    `- Waktu Proses      : ${processedAt}`,
    '',
    `Silakan login atau refresh halaman LUX Photobooth (${APP_URL}) apabila status Pro belum otomatis terbarui.`,
    '',
    'Jika ada pertanyaan atau kendala seputar fitur Pro, cukup balas email ini ya Kak. Tim kami siap membantu!',
    '',
    'Terima kasih telah mempercayakan LUX Photobooth.',
    '',
    'Salam hangat,',
    'Tim LUX Photobooth'
  ].join('\n');

  const rows = [
    ['Akun Email', email || '-'],
    ['Nama Photobooth', rawBoothName || '-'],
    ['Paket', `Pro (${durationLabel})`],
    ['Status Sebelumnya', previousStatus],
    ['Masa Aktif Baru', newStatus],
    ['Waktu Proses', processedAt]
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

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:22px;">
                ${rowsHtml}
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                <tr>
                  <td style="border-radius:10px;background-color:#0f172a;">
                    <a href="${escapeHtml(APP_URL)}" target="_blank" rel="noopener" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Buka LUX Photobooth</a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">Silakan login atau refresh halaman LUX Photobooth apabila status Pro belum otomatis terbarui.</p>
              <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#475569;">Jika ada pertanyaan atau kendala seputar fitur Pro, cukup balas email ini ya Kak. Tim kami siap membantu!</p>

              <p style="margin:0;font-size:13px;line-height:1.6;color:#0f172a;">
                Terima kasih telah mempercayakan LUX Photobooth.<br>
                <strong>Tim LUX Photobooth</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:12px;color:#64748b;text-align:center;">
              Email ini dikirim otomatis dari sistem LUX Photobooth &bull; <a href="${escapeHtml(APP_URL)}" style="color:#475569;text-decoration:underline;">${escapeHtml(APP_URL.replace(/^https?:\/\//, ''))}</a>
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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return send(res, 500, {
      ok: false,
      error: 'SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diset di environment deployment.'
    });
  }

  if (!RESEND_API_KEY) {
    return send(res, 500, {
      ok: false,
      error: 'RESEND_API_KEY belum diset di environment deployment.'
    });
  }

  try {
    const authorization = String(req.headers.authorization || '');
    const accessToken = authorization.startsWith('Bearer ')
      ? authorization.slice(7).trim()
      : '';
    if (!accessToken) {
      return send(res, 401, { ok: false, error: 'Authorization token tidak ditemukan.' });
    }

    await verifyRequester(accessToken);

    let body = req.body || {};
    if (typeof body === 'string') {
      try { body = JSON.parse(body); }
      catch { return send(res, 400, { ok: false, error: 'Body JSON tidak valid.' }); }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};

    const email = String(body.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return send(res, 400, { ok: false, error: 'Email penerima tidak valid.' });
    }

    const { subject, text, html } = buildEmailPayload({ ...body, email });

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [email],
        reply_to: EMAIL_REPLY_TO,
        subject,
        html,
        text
      })
    });

    const resendData = await readJson(resendRes);
    if (!resendRes.ok) {
      const msg = resendData?.message || resendData?.error?.message || `Resend HTTP ${resendRes.status}`;
      return send(res, resendRes.status >= 400 && resendRes.status < 500 ? 400 : 502, {
        ok: false,
        error: `Gagal kirim email via Resend: ${msg}`
      });
    }

    return send(res, 200, {
      ok: true,
      id: resendData?.id || null,
      to: email,
      from: EMAIL_FROM
    });
  } catch (err) {
    return send(res, err?.statusCode || 500, {
      ok: false,
      error: err?.message || 'Gagal mengirim email konfirmasi.'
    });
  }
}
