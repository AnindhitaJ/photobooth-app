/**
 * Vercel / dev-server API route: Midtrans Snap integration for LUX Photobooth Pro subscriptions.
 *
 * Endpoints (all handled by /api/midtrans):
 * - GET  /api/midtrans?action=plans                -> Public plan catalog + Midtrans Snap client config
 * - GET  /api/midtrans?action=status&order_id=...  -> Check order status (auth required, syncs with Midtrans API)
 * - POST /api/midtrans  { action: "create", plan_id } -> Create Midtrans Snap transaction (auth required)
 * - POST /api/midtrans  (Midtrans webhook payload) -> Verify SHA-512 signature & auto-activate/extend Pro
 *
 * Required environment variables:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - MIDTRANS_SERVER_KEY
 * - MIDTRANS_CLIENT_KEY
 *
 * Optional environment variables:
 * - MIDTRANS_IS_PRODUCTION ("true" for production, default "false" = Sandbox)
 * - PRO_PRICE_7D   (default 35000)
 * - PRO_PRICE_30D  (default 99000)
 * - PRO_PRICE_90D  (default 249000)
 * - PRO_PRICE_365D (default 799000)
 * - APP_URL        (default https://lux-photo.web.id)
 * - RESEND_API_KEY, EMAIL_FROM, EMAIL_REPLY_TO (optional auto email after paid)
 */

import crypto from 'node:crypto';

const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

const MIDTRANS_SERVER_KEY = String(process.env.MIDTRANS_SERVER_KEY || '').trim();
const MIDTRANS_CLIENT_KEY = String(process.env.MIDTRANS_CLIENT_KEY || '').trim();
const MIDTRANS_SIGNATURE_KEY = String(process.env.MIDTRANS_SIGNATURE_KEY || '').trim();
const MIDTRANS_IS_PRODUCTION = String(process.env.MIDTRANS_IS_PRODUCTION || '').trim().toLowerCase() === 'true';

const MIDTRANS_SNAP_API = MIDTRANS_IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/v1/transactions'
  : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
const MIDTRANS_CORE_API = MIDTRANS_IS_PRODUCTION
  ? 'https://api.midtrans.com'
  : 'https://api.sandbox.midtrans.com';
const MIDTRANS_SNAP_JS = MIDTRANS_IS_PRODUCTION
  ? 'https://app.midtrans.com/snap/snap.js'
  : 'https://app.sandbox.midtrans.com/snap/snap.js';

const APP_URL = String(process.env.APP_URL || 'https://lux-photo.web.id').replace(/\/$/, '');
const SUPER_ADMIN_EMAIL = String(process.env.SUPER_ADMIN_EMAIL || 'luxphotobooth.id@gmail.com').trim().toLowerCase();
const ALLOWED_EMAILS = new Set(
  String(process.env.MIDTRANS_ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);
const RESEND_API_KEY = String(process.env.RESEND_API_KEY || '').trim();
const EMAIL_FROM = String(process.env.EMAIL_FROM || 'LUX Photobooth <noreply@lux-photo.web.id>').trim();
const EMAIL_REPLY_TO = String(process.env.EMAIL_REPLY_TO || SUPER_ADMIN_EMAIL).trim();

function positiveInt(envValue, fallback) {
  const n = Number(envValue);
  return Number.isFinite(n) && n >= 1000 ? Math.round(n) : fallback;
}

function getPlans() {
  return [
    {
      id: 'pro_7d',
      name: 'Pro 7 Hari',
      badge: 'Event',
      duration_days: 7,
      duration_label: '7 hari (1 minggu)',
      price: positiveInt(process.env.PRO_PRICE_7D, 35000),
      description: 'Cocok untuk 1x event / weekend'
    },
    {
      id: 'pro_30d',
      name: 'Pro 1 Bulan',
      badge: 'Populer',
      duration_days: 30,
      duration_label: '30 hari (1 bulan)',
      price: positiveInt(process.env.PRO_PRICE_30D, 99000),
      description: 'Akses penuh semua fitur Pro 30 hari'
    },
    {
      id: 'pro_90d',
      name: 'Pro 3 Bulan',
      badge: 'Hemat',
      duration_days: 90,
      duration_label: '90 hari (3 bulan)',
      price: positiveInt(process.env.PRO_PRICE_90D, 249000),
      description: 'Lebih hemat untuk operasional rutin'
    },
    {
      id: 'pro_365d',
      name: 'Pro 1 Tahun',
      badge: 'Best Value',
      duration_days: 365,
      duration_label: '365 hari (1 tahun)',
      price: positiveInt(process.env.PRO_PRICE_365D, 799000),
      description: 'Langganan tahunan paling hemat'
    }
  ];
}

function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

function serviceHeaders(extra = {}) {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

function midtransAuthHeader() {
  const token = Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString('base64');
  return `Basic ${token}`;
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function verifyUser(accessToken) {
  if (!accessToken) {
    const err = new Error('Silakan login terlebih dahulu.');
    err.statusCode = 401;
    throw err;
  }
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${accessToken}`
    }
  });
  const data = await readJson(response);
  if (!response.ok || !data?.id || !data?.email) {
    const err = new Error('Sesi login tidak valid atau sudah kedaluwarsa.');
    err.statusCode = 401;
    throw err;
  }
  return data;
}

async function fetchProfile(userId) {
  const q = new URLSearchParams({
    id: `eq.${userId}`,
    select: 'id,email,booth_name,plan,pro_ends_at,is_active,whatsapp_number',
    limit: '1'
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${q}`, {
    headers: serviceHeaders()
  });
  const rows = await readJson(res);
  if (!res.ok) {
    throw new Error(rows?.message || 'Gagal membaca profil user.');
  }
  return Array.isArray(rows) ? rows[0] || null : null;
}

function extractBearer(req) {
  const auth = String(req.headers.authorization || '');
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

function generateOrderId(planId) {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  const tag = String(planId || 'PRO').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8);
  return `LUX-${tag}-${ts}-${rnd}`;
}

function verifyMidtransSignature(payload) {
  const orderId = String(payload?.order_id || '');
  const statusCode = String(payload?.status_code || '');
  const grossAmount = String(payload?.gross_amount || '');
  const incoming = String(payload?.signature_key || '').trim().toLowerCase();

  const keys = [...new Set([MIDTRANS_SIGNATURE_KEY, MIDTRANS_SERVER_KEY].filter(Boolean))];
  if (!orderId || !statusCode || !grossAmount || !incoming || keys.length === 0) {
    return false;
  }

  const incomingBuf = Buffer.from(incoming, 'utf8');
  return keys.some((secretKey) => {
    const expected = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${secretKey}`)
      .digest('hex')
      .toLowerCase();
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (expectedBuf.length !== incomingBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, incomingBuf);
  });
}

function mapMidtransStatus(transactionStatus, fraudStatus) {
  const tx = String(transactionStatus || '').toLowerCase();
  const fraud = String(fraudStatus || '').toLowerCase();

  if (tx === 'settlement') return 'paid';
  if (tx === 'capture') {
    if (!fraud || fraud === 'accept') return 'paid';
    if (fraud === 'challenge') return 'pending';
    return 'failed';
  }
  if (tx === 'pending' || tx === 'authorize') return 'pending';
  if (tx === 'expire') return 'expired';
  if (tx === 'cancel') return 'cancelled';
  if (tx === 'deny' || tx === 'failure') return 'failed';
  if (tx === 'refund' || tx === 'partial_refund' || tx === 'chargeback') return 'refunded';
  return 'pending';
}

function remainingDaysUntil(isoString) {
  if (!isoString) return 0;
  const ms = Date.parse(isoString);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.ceil((ms - Date.now()) / 86400000));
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

async function sendProConfirmationEmail({ order, profile, wasPro, previousProEndsAt, previousDaysLeft, newProEndsAt, newDaysLeft }) {
  if (!RESEND_API_KEY || !order?.user_email) return;
  try {
    const isExtend = wasPro;
    const subject = isExtend
      ? 'Konfirmasi Perpanjangan Paket Pro — LUX Photobooth'
      : 'Paket Pro LUX Photobooth Sudah Aktif!';
    const boothName = String(profile?.booth_name || order.booth_name || '').trim();
    const greeting = boothName && boothName.toLowerCase() !== 'photobooth'
      ? `Halo Kak ${boothName},`
      : 'Halo Kak,';
    const text = [
      greeting,
      '',
      isExtend
        ? 'Pembayaran Midtrans berhasil diterima! Masa aktif Paket Pro LUX Photobooth Kakak telah otomatis diperpanjang.'
        : 'Pembayaran Midtrans berhasil diterima! Paket Pro LUX Photobooth Kakak kini sudah aktif otomatis.',
      '',
      'Rincian Transaksi:',
      `- Order ID        : ${order.order_id}`,
      `- Paket           : ${order.plan_name} (${order.duration_days} hari)`,
      `- Total Bayar     : Rp ${Number(order.gross_amount || 0).toLocaleString('id-ID')}`,
      `- Masa Aktif Baru : ${newDaysLeft} hari (berlaku s.d. ${formatDateTimeID(newProEndsAt)})`,
      '',
      `Buka LUX Photobooth: ${APP_URL}`,
      '',
      'Terima kasih,',
      'Tim LUX Photobooth'
    ].join('\n');

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [order.user_email],
        reply_to: EMAIL_REPLY_TO,
        subject,
        text
      })
    });
  } catch (err) {
    console.warn('[midtrans] Gagal mengirim email konfirmasi:', err?.message || err);
  }
}

/**
 * Sync Midtrans transaction state into payment_orders and idempotently activate/extend Pro.
 */
async function syncOrderWithMidtransPayload(order, midtransData) {
  const txStatus = String(midtransData?.transaction_status || '');
  const fraudStatus = String(midtransData?.fraud_status || '');
  const mappedStatus = mapMidtransStatus(txStatus, fraudStatus);
  const nowIso = new Date().toISOString();

  const basePatch = {
    midtrans_transaction_id: midtransData?.transaction_id || order.midtrans_transaction_id || null,
    midtrans_transaction_status: txStatus || order.midtrans_transaction_status || null,
    midtrans_fraud_status: fraudStatus || order.midtrans_fraud_status || null,
    payment_type: midtransData?.payment_type || order.payment_type || null,
    raw_notification: midtransData || order.raw_notification || null,
    updated_at: nowIso
  };

  if (mappedStatus !== 'paid') {
    // Only update status if not already paid (never downgrade a paid order on late pending/expire)
    const nextStatus = order.status === 'paid' ? 'paid' : mappedStatus;
    const q = new URLSearchParams({ order_id: `eq.${order.order_id}` });
    await fetch(`${SUPABASE_URL}/rest/v1/payment_orders?${q}`, {
      method: 'PATCH',
      headers: serviceHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify({ ...basePatch, status: nextStatus })
    });
    return {
      status: nextStatus,
      activated: false,
      pro_ends_at: order.pro_ends_at_after || null
    };
  }

  // Atomic idempotency claim: only proceed if pro_activated_at IS NULL
  const claimQuery = new URLSearchParams({
    order_id: `eq.${order.order_id}`,
    pro_activated_at: 'is.null'
  });
  const claimRes = await fetch(`${SUPABASE_URL}/rest/v1/payment_orders?${claimQuery}`, {
    method: 'PATCH',
    headers: serviceHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      ...basePatch,
      status: 'paid',
      pro_activated_at: nowIso
    })
  });
  const claimedRows = await readJson(claimRes);
  if (!claimRes.ok) {
    throw new Error(claimedRows?.message || 'Gagal mengklaim aktivasi order.');
  }

  // Already activated previously by another webhook or status poll
  if (!Array.isArray(claimedRows) || claimedRows.length === 0) {
    return {
      status: 'paid',
      activated: false,
      already_activated: true,
      pro_ends_at: order.pro_ends_at_after || null
    };
  }

  // Extend or activate Pro on user's profile
  const profile = await fetchProfile(order.user_id);
  const nowMs = Date.now();
  const prevEndMs = profile?.pro_ends_at ? Date.parse(profile.pro_ends_at) : NaN;
  const wasPro = Boolean(
    profile &&
    profile.plan === 'pro' &&
    profile.is_active !== false &&
    (!profile.pro_ends_at || (Number.isFinite(prevEndMs) && prevEndMs > nowMs))
  );
  const previousProEndsAt = profile?.pro_ends_at || null;
  const previousDaysLeft = wasPro ? remainingDaysUntil(previousProEndsAt) : 0;

  const baseStartMs = wasPro && Number.isFinite(prevEndMs) && prevEndMs > nowMs ? prevEndMs : nowMs;
  const newProEndsAt = new Date(baseStartMs + Number(order.duration_days) * 86400000).toISOString();
  const newDaysLeft = remainingDaysUntil(newProEndsAt);

  const profileQuery = new URLSearchParams({ id: `eq.${order.user_id}` });
  const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?${profileQuery}`, {
    method: 'PATCH',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      plan: 'pro',
      pro_ends_at: newProEndsAt,
      is_active: true,
      updated_at: nowIso
    })
  });
  if (!profileRes.ok) {
    const errBody = await readJson(profileRes);
    // Rollback claim so next webhook retry can succeed
    await fetch(`${SUPABASE_URL}/rest/v1/payment_orders?order_id=eq.${encodeURIComponent(order.order_id)}`, {
      method: 'PATCH',
      headers: serviceHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify({ pro_activated_at: null, updated_at: new Date().toISOString() })
    });
    throw new Error(errBody?.message || 'Gagal mengaktifkan status Pro pada profil user.');
  }

  // Save final pro_ends_at_after on payment_orders
  await fetch(`${SUPABASE_URL}/rest/v1/payment_orders?order_id=eq.${encodeURIComponent(order.order_id)}`, {
    method: 'PATCH',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({ pro_ends_at_after: newProEndsAt, updated_at: new Date().toISOString() })
  });

  // Record in pro_extension_logs (best-effort, consistent with CMS history)
  try {
    const actionType = wasPro ? 'extend_pro' : 'activate_pro';
    await fetch(`${SUPABASE_URL}/rest/v1/pro_extension_logs`, {
      method: 'POST',
      headers: serviceHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify({
        owner_user_id: order.user_id,
        owner_email: order.user_email,
        owner_booth_name: profile?.booth_name || order.booth_name || null,
        previous_plan: profile?.plan || 'free',
        previous_pro_ends_at: previousProEndsAt,
        previous_days_left: previousDaysLeft,
        new_plan: 'pro',
        new_pro_ends_at: newProEndsAt,
        new_days_left: newDaysLeft,
        duration_label: `${order.plan_name} (Midtrans)`,
        action_type: actionType,
        performed_by: order.user_id,
        performed_by_email: 'midtrans-auto',
        receipt_text: `Aktivasi otomatis via Midtrans (${order.order_id}) — ${order.plan_name}, Rp ${Number(order.gross_amount).toLocaleString('id-ID')}. Berlaku s.d. ${formatDateTimeID(newProEndsAt)}.`
      })
    });
  } catch (logErr) {
    console.warn('[midtrans] Gagal mencatat pro_extension_logs:', logErr?.message || logErr);
  }

  await sendProConfirmationEmail({
    order,
    profile,
    wasPro,
    previousProEndsAt,
    previousDaysLeft,
    newProEndsAt,
    newDaysLeft
  });

  return {
    status: 'paid',
    activated: true,
    pro_ends_at: newProEndsAt,
    days_left: newDaysLeft
  };
}

async function fetchOrderByOrderId(orderId) {
  const q = new URLSearchParams({
    order_id: `eq.${orderId}`,
    select: '*',
    limit: '1'
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/payment_orders?${q}`, {
    headers: serviceHeaders()
  });
  const rows = await readJson(res);
  if (!res.ok) {
    throw new Error(rows?.message || 'Gagal membaca data transaksi.');
  }
  return Array.isArray(rows) ? rows[0] || null : null;
}

function isEmailAllowed(email) {
  if (ALLOWED_EMAILS.size === 0) return true;
  const normalized = String(email || '').trim().toLowerCase();
  return Boolean(normalized) && ALLOWED_EMAILS.has(normalized);
}

async function handleGetPlans(req, res) {
  const configured = Boolean(MIDTRANS_SERVER_KEY && MIDTRANS_CLIENT_KEY);
  let allowed = ALLOWED_EMAILS.size === 0;
  if (!allowed && SUPABASE_URL && SERVICE_ROLE_KEY) {
    const token = extractBearer(req);
    if (token) {
      try {
        const user = await verifyUser(token);
        allowed = isEmailAllowed(user.email);
      } catch (_) {
        allowed = false;
      }
    }
  }
  return send(res, 200, {
    ok: true,
    configured: configured && allowed,
    restricted: ALLOWED_EMAILS.size > 0,
    allowed,
    is_production: MIDTRANS_IS_PRODUCTION,
    client_key: configured && allowed ? MIDTRANS_CLIENT_KEY : '',
    snap_url: MIDTRANS_SNAP_JS,
    plans: getPlans()
  });
}

async function handleCreateTransaction(req, res) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return send(res, 500, { ok: false, error: 'Konfigurasi Supabase server belum lengkap.' });
  }
  if (!MIDTRANS_SERVER_KEY || !MIDTRANS_CLIENT_KEY) {
    return send(res, 503, {
      ok: false,
      error: 'Pembayaran otomatis Midtrans belum dikonfigurasi. Hubungi admin via WhatsApp.'
    });
  }

  const user = await verifyUser(extractBearer(req));
  if (!isEmailAllowed(user.email)) {
    return send(res, 403, {
      ok: false,
      error: 'Pembayaran otomatis sedang dalam tahap uji coba terbatas. Silakan hubungi admin via WhatsApp.'
    });
  }
  const planId = String(req.body?.plan_id || '').trim();
  const plan = getPlans().find((p) => p.id === planId);
  if (!plan) {
    return send(res, 400, { ok: false, error: 'Paket Pro yang dipilih tidak valid.' });
  }

  const profile = await fetchProfile(user.id);
  const boothName = String(profile?.booth_name || '').trim();
  const orderId = generateOrderId(plan.id);
  const customerName = (boothName && boothName.toLowerCase() !== 'photobooth'
    ? boothName
    : user.email.split('@')[0]
  ).slice(0, 50);

  const snapPayload = {
    transaction_details: {
      order_id: orderId,
      gross_amount: plan.price
    },
    item_details: [
      {
        id: plan.id,
        price: plan.price,
        quantity: 1,
        name: `LUX Photobooth ${plan.name}`.slice(0, 50)
      }
    ],
    customer_details: {
      first_name: customerName,
      email: user.email,
      ...(profile?.whatsapp_number ? { phone: String(profile.whatsapp_number).slice(0, 20) } : {})
    },
    callbacks: {
      finish: `${APP_URL}/app?payment=finish&order_id=${encodeURIComponent(orderId)}`
    },
    custom_field1: user.id,
    custom_field2: plan.id
  };

  const midtransRes = await fetch(MIDTRANS_SNAP_API, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: midtransAuthHeader()
    },
    body: JSON.stringify(snapPayload)
  });
  const snapData = await readJson(midtransRes);
  if (!midtransRes.ok || !snapData?.token) {
    const detail = Array.isArray(snapData?.error_messages)
      ? snapData.error_messages.join('; ')
      : (snapData?.status_message || snapData?.message || `HTTP ${midtransRes.status}`);
    return send(res, 502, {
      ok: false,
      error: `Gagal membuat transaksi Midtrans: ${detail}`
    });
  }

  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/payment_orders`, {
    method: 'POST',
    headers: serviceHeaders({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      order_id: orderId,
      user_id: user.id,
      user_email: user.email,
      booth_name: boothName || null,
      plan_id: plan.id,
      plan_name: plan.name,
      duration_days: plan.duration_days,
      gross_amount: plan.price,
      status: 'pending',
      snap_token: snapData.token,
      redirect_url: snapData.redirect_url || null
    })
  });
  if (!insertRes.ok) {
    const dbErr = await readJson(insertRes);
    return send(res, 500, {
      ok: false,
      error: `Transaksi dibuat tetapi gagal disimpan ke database (${dbErr?.message || insertRes.status}). Pastikan tabel payment_orders sudah dibuat.`
    });
  }

  return send(res, 200, {
    ok: true,
    order_id: orderId,
    snap_token: snapData.token,
    redirect_url: snapData.redirect_url || '',
    client_key: MIDTRANS_CLIENT_KEY,
    snap_url: MIDTRANS_SNAP_JS,
    is_production: MIDTRANS_IS_PRODUCTION,
    plan
  });
}

async function handleCheckStatus(req, res) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return send(res, 500, { ok: false, error: 'Konfigurasi Supabase server belum lengkap.' });
  }
  const user = await verifyUser(extractBearer(req));
  const orderId = String(req.query?.order_id || '').trim();
  if (!orderId) {
    return send(res, 400, { ok: false, error: 'Parameter order_id wajib diisi.' });
  }

  const order = await fetchOrderByOrderId(orderId);
  if (!order || order.user_id !== user.id) {
    return send(res, 404, { ok: false, error: 'Transaksi tidak ditemukan.' });
  }

  // If already paid & activated, return immediately
  if (order.status === 'paid' && order.pro_activated_at) {
    return send(res, 200, {
      ok: true,
      order_id: order.order_id,
      status: 'paid',
      plan_name: order.plan_name,
      pro_ends_at: order.pro_ends_at_after || null
    });
  }

  // Fallback sync directly from Midtrans Status API (also makes localhost sandbox testing seamless)
  if (MIDTRANS_SERVER_KEY) {
    try {
      const mtRes = await fetch(`${MIDTRANS_CORE_API}/v2/${encodeURIComponent(order.order_id)}/status`, {
        headers: {
          Accept: 'application/json',
          Authorization: midtransAuthHeader()
        }
      });
      const mtData = await readJson(mtRes);
      if (mtRes.ok && mtData?.transaction_status) {
        const result = await syncOrderWithMidtransPayload(order, mtData);
        return send(res, 200, {
          ok: true,
          order_id: order.order_id,
          status: result.status,
          transaction_status: mtData.transaction_status,
          payment_type: mtData.payment_type || order.payment_type || null,
          plan_name: order.plan_name,
          pro_ends_at: result.pro_ends_at || null
        });
      }
    } catch (err) {
      console.warn('[midtrans] Status API fallback error:', err?.message || err);
    }
  }

  return send(res, 200, {
    ok: true,
    order_id: order.order_id,
    status: order.status,
    transaction_status: order.midtrans_transaction_status || 'pending',
    payment_type: order.payment_type || null,
    plan_name: order.plan_name,
    pro_ends_at: order.pro_ends_at_after || null
  });
}

async function handleWebhook(req, res) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !MIDTRANS_SERVER_KEY) {
    return send(res, 500, { ok: false, error: 'Konfigurasi server Midtrans/Supabase belum lengkap.' });
  }

  const payload = req.body && typeof req.body === 'object' ? req.body : {};
  if (!verifyMidtransSignature(payload)) {
    return send(res, 403, { ok: false, error: 'Invalid Midtrans signature_key.' });
  }

  const orderId = String(payload.order_id || '').trim();
  const order = await fetchOrderByOrderId(orderId);
  if (!order) {
    // Return 200 for unknown/test orders from Midtrans dashboard ping so Midtrans doesn't keep retrying forever
    if (orderId.startsWith('payment_notif_test_')) {
      return send(res, 200, { ok: true, ignored: true, message: 'Test notification received.' });
    }
    return send(res, 404, { ok: false, error: 'Order tidak ditemukan.' });
  }

  // Verify gross_amount matches our stored order amount
  const paidAmount = Math.round(Number(payload.gross_amount));
  if (!Number.isFinite(paidAmount) || paidAmount !== Number(order.gross_amount)) {
    return send(res, 400, { ok: false, error: 'Nominal gross_amount tidak cocok dengan order.' });
  }

  const result = await syncOrderWithMidtransPayload(order, payload);
  return send(res, 200, {
    ok: true,
    order_id: orderId,
    ...result
  });
}

export default async function handler(req, res) {
  try {
    const action = String(req.query?.action || req.body?.action || '').trim().toLowerCase();

    if (req.method === 'GET') {
      if (action === 'status') return await handleCheckStatus(req, res);
      return await handleGetPlans(req, res);
    }

    if (req.method === 'POST') {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const looksLikeWebhook =
        action === 'webhook' ||
        (Boolean(body.signature_key) && Boolean(body.order_id) && Boolean(body.transaction_status));

      if (looksLikeWebhook) {
        return await handleWebhook(req, res);
      }
      if (action === 'create' || body.plan_id) {
        return await handleCreateTransaction(req, res);
      }
      return send(res, 400, { ok: false, error: 'Action POST tidak dikenali.' });
    }

    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    const code = Number(err?.statusCode) || 500;
    return send(res, code, {
      ok: false,
      error: err?.message || 'Terjadi kesalahan pada server Midtrans.'
    });
  }
}
