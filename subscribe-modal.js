/**
 * Lux Photobooth — Reusable Subscribe / Upgrade Pro Modal (Midtrans Snap + WhatsApp)
 *
 * Tab 1: Pembayaran Otomatis via Midtrans Snap (QRIS, GoPay, VA Bank, e-Wallet)
 *        -> Otomatis mengaktifkan / memperpanjang status Pro di Supabase.
 * Tab 2: Hubungi Admin via WhatsApp (/api/admin-contact)
 *
 * API: window.LuxSubscribe.open({ tab?, topic?, note?, title?, subtitle?, mode? })
 */
(function () {
  'use strict';

  var adminWaCache = null;
  var midtransConfigCache = null;
  var snapScriptPromise = null;
  var initialized = false;
  var activeTab = 'midtrans';
  var selectedPlanId = 'pro_30d';
  var lastOrderId = '';
  var lastRedirectUrl = '';

  function formatRupiah(amount) {
    return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById('lux-sub-modal-styles') || !document.head) return;
    var s = document.createElement('style');
    s.id = 'lux-sub-modal-styles';
    s.textContent =
      '.lux-sub-overlay{display:none;position:fixed;inset:0;z-index:2147483100;background:rgba(29,53,87,0.50);' +
        'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);align-items:center;justify-content:center;padding:16px;}' +
      '.lux-sub-overlay.open{display:flex;}' +
      '.lux-sub-box{width:100%;max-width:468px;max-height:calc(100dvh - 32px);overflow-y:auto;background:#fff;' +
        'border:1.5px solid var(--border,#f3c6da);border-radius:24px;padding:22px;color:#1D3557;' +
        'box-shadow:0 22px 60px rgba(29,53,87,0.24);font-family:"Segoe UI",system-ui,-apple-system,sans-serif;}' +
      '.lux-sub-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;}' +
      '.lux-sub-title{font-size:19px;font-weight:900;letter-spacing:-0.35px;color:#1D3557;}' +
      '.lux-sub-sub{font-size:12.5px;font-weight:600;color:#54688A;margin-top:3px;line-height:1.4;}' +
      '.lux-sub-close{width:34px;height:34px;border-radius:10px;border:1.5px solid var(--border,#f3c6da);' +
        'background:var(--bg,#FFF8FC);color:#1D3557;font-size:18px;font-weight:800;cursor:pointer;' +
        'display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.lux-sub-close:hover{border-color:var(--pink,#C43B6E);color:var(--pink,#C43B6E);}' +
      '.lux-sub-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border-radius:14px;' +
        'background:var(--bg,#FFF8FC);border:1.5px solid var(--border,#f3c6da);margin-bottom:14px;}' +
      '.lux-sub-tab{border:none;background:transparent;color:#54688A;border-radius:10px;padding:9px 10px;' +
        'font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;transition:all 0.15s ease;}' +
      '.lux-sub-tab.active{background:#fff;color:var(--pink,#C43B6E);box-shadow:0 3px 10px rgba(29,53,87,0.10);}' +
      '.lux-sub-pane{display:none;}' +
      '.lux-sub-pane.active{display:block;}' +
      '.lux-sub-sandbox{display:none;margin-bottom:10px;padding:7px 11px;border-radius:10px;' +
        'background:#fef3c7;border:1px solid #fcd34d;color:#92400e;font-size:11.5px;font-weight:700;}' +
      '.lux-sub-plans{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:6px;}' +
      '.lux-sub-plan{position:relative;display:flex;flex-direction:column;gap:4px;text-align:left;' +
        'border:1.5px solid var(--border,#f3c6da);background:var(--bg,#FFF8FC);color:#1D3557;' +
        'border-radius:14px;padding:12px;cursor:pointer;transition:all 0.15s ease;font:inherit;}' +
      '.lux-sub-plan:hover{border-color:var(--pink,#C43B6E);}' +
      '.lux-sub-plan.selected{border-color:var(--pink,#C43B6E);background:var(--soft,#FFF0F6);' +
        'box-shadow:0 0 0 2px rgba(196,59,110,0.14);}' +
      '.lux-sub-plan-top{display:flex;align-items:center;justify-content:space-between;gap:6px;}' +
      '.lux-sub-plan-name{font-size:13.5px;font-weight:900;color:#1D3557;}' +
      '.lux-sub-plan-badge{font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;' +
        'background:var(--pink,#C43B6E);color:#fff;white-space:nowrap;}' +
      '.lux-sub-plan-price{font-size:16px;font-weight:900;color:var(--pink,#C43B6E);margin-top:2px;}' +
      '.lux-sub-plan-desc{font-size:11px;font-weight:600;color:#54688A;line-height:1.35;}' +
      '.lux-sub-methods{margin-top:10px;font-size:11.5px;font-weight:600;color:#54688A;text-align:center;}' +
      '.lux-sub-status{display:none;margin-top:11px;padding:10px 12px;border-radius:12px;font-size:12.5px;font-weight:700;line-height:1.45;}' +
      '.lux-sub-status.info{display:block;background:#eff6ff;border:1px solid #93c5fd;color:#1e40af;}' +
      '.lux-sub-status.success{display:block;background:#dcfce7;border:1px solid #86efac;color:#166534;}' +
      '.lux-sub-status.error{display:block;background:#fee2e2;border:1px solid #fca5a5;color:#b91c1c;}' +
      '.lux-sub-status-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;}' +
      '.lux-sub-mini-btn{border:1px solid currentColor;background:#fff;color:inherit;border-radius:9px;' +
        'padding:6px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;}' +
      '.lux-sub-label{display:block;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.7px;color:#54688A;margin:12px 0 6px;}' +
      '.lux-sub-input,.lux-sub-textarea{width:100%;border:1.5px solid var(--border,#f3c6da);background:var(--bg,#FFF8FC);' +
        'color:#1D3557;border-radius:13px;padding:11px 13px;font:inherit;font-size:13.5px;font-weight:600;}' +
      '.lux-sub-textarea{min-height:76px;resize:vertical;}' +
      '.lux-sub-options{display:grid;grid-template-columns:1fr 1fr;gap:8px;}' +
      '.lux-sub-opt{display:flex;align-items:center;gap:8px;border:1.5px solid var(--border,#f3c6da);background:var(--bg,#FFF8FC);' +
        'color:#1D3557;border-radius:13px;padding:10px 11px;font-size:12.5px;font-weight:800;cursor:pointer;transition:all 0.15s ease;}' +
      '.lux-sub-opt input{accent-color:var(--pink,#C43B6E);width:16px;height:16px;flex-shrink:0;}' +
      '.lux-sub-opt:has(input:checked){border-color:var(--pink,#C43B6E);background:var(--soft,#FFF0F6);color:var(--pink,#C43B6E);}' +
      '.lux-sub-error{display:none;margin-top:10px;padding:9px 12px;border-radius:11px;background:#fee2e2;border:1px solid #fca5a5;color:#b91c1c;font-size:12.5px;font-weight:700;}' +
      '.lux-sub-actions{display:grid;grid-template-columns:1fr 1.7fr;gap:10px;margin-top:16px;}' +
      '.lux-sub-cancel{border:1.5px solid var(--border,#f3c6da);background:#fff;color:#1D3557;border-radius:13px;padding:12px;min-height:46px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;}' +
      '.lux-sub-pay{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;' +
        'background:linear-gradient(135deg,var(--pink,#C43B6E),#9d174d);color:#fff;border-radius:13px;' +
        'padding:12px 16px;min-height:46px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;' +
        'box-shadow:0 8px 20px rgba(196,59,110,0.28);}' +
      '.lux-sub-pay:disabled{opacity:0.55;cursor:not-allowed;}' +
      '.lux-sub-wa{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;background:linear-gradient(135deg,#16a34a,#15803d);' +
        'color:#fff;border-radius:13px;padding:12px 16px;min-height:46px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 8px 20px rgba(22,163,74,0.28);}' +
      '.lux-sub-wa:disabled{opacity:0.55;cursor:not-allowed;}' +
      '@media(max-width:520px){.lux-sub-plans,.lux-sub-options,.lux-sub-actions{grid-template-columns:1fr;}}';
    document.head.appendChild(s);
  }

  var FREE_OPTIONS = [
    { value: 'Berlangganan / Upgrade Pro', label: 'Berlangganan Pro' },
    { value: 'Tanya-tanya Fitur & Harga', label: 'Tanya Fitur & Harga' },
    { value: 'Konsultasi Event / Custom', label: 'Konsultasi Event' },
    { value: 'Bantuan Teknis', label: 'Bantuan Teknis' }
  ];

  var PRO_OPTIONS = [
    { value: 'Perpanjang Paket Pro', label: 'Perpanjang Pro' },
    { value: 'Lapor Error Aplikasi', label: 'Error Aplikasi' },
    { value: 'Konsultasi Penggunaan / Event', label: 'Konsultasi' },
    { value: 'Request Fitur / Bantuan Lainnya', label: 'Bantuan Lainnya' }
  ];

  function renderOptions(list, selectedValue) {
    var box = document.getElementById('luxSubOptions');
    if (!box) return;
    box.innerHTML = list.map(function (item, idx) {
      var checked = selectedValue ? (item.value === selectedValue) : (idx === 0);
      return '<label class="lux-sub-opt">' +
        '<input type="radio" name="luxSubTopic" value="' + escapeHtml(item.value) + '"' + (checked ? ' checked' : '') + '>' +
        '<span>' + escapeHtml(item.label) + '</span>' +
      '</label>';
    }).join('');
  }

  function setStatus(type, message, extraHtml) {
    var el = document.getElementById('luxSubMidtransStatus');
    if (!el) return;
    if (!type || !message) {
      el.className = 'lux-sub-status';
      el.innerHTML = '';
      return;
    }
    el.className = 'lux-sub-status ' + type;
    el.innerHTML = '<div>' + escapeHtml(message) + '</div>' + (extraHtml || '');
  }

  function switchTab(tab) {
    activeTab = tab === 'whatsapp' ? 'whatsapp' : 'midtrans';
    var tabs = document.querySelectorAll('.lux-sub-tab');
    tabs.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTab);
    });
    var paneMt = document.getElementById('luxSubPaneMidtrans');
    var paneWa = document.getElementById('luxSubPaneWhatsapp');
    if (paneMt) paneMt.classList.toggle('active', activeTab === 'midtrans');
    if (paneWa) paneWa.classList.toggle('active', activeTab === 'whatsapp');
  }

  function renderPlans(plans) {
    var container = document.getElementById('luxSubPlans');
    if (!container) return;
    if (!Array.isArray(plans) || !plans.length) {
      container.innerHTML = '<div style="grid-column:1/-1;font-size:13px;color:#54688A;">Paket belum tersedia.</div>';
      return;
    }
    if (!plans.some(function (p) { return p.id === selectedPlanId; })) {
      selectedPlanId = plans[0].id;
    }
    container.innerHTML = plans.map(function (p) {
      var isSel = p.id === selectedPlanId;
      return '<button type="button" class="lux-sub-plan' + (isSel ? ' selected' : '') + '" data-plan-id="' + escapeHtml(p.id) + '">' +
        '<div class="lux-sub-plan-top">' +
          '<span class="lux-sub-plan-name">' + escapeHtml(p.name) + '</span>' +
          (p.badge ? '<span class="lux-sub-plan-badge">' + escapeHtml(p.badge) + '</span>' : '') +
        '</div>' +
        '<div class="lux-sub-plan-price">' + escapeHtml(formatRupiah(p.price)) + '</div>' +
        '<div class="lux-sub-plan-desc">' + escapeHtml(p.description || '') + '</div>' +
      '</button>';
    }).join('');

    container.querySelectorAll('.lux-sub-plan').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPlanId = btn.getAttribute('data-plan-id') || selectedPlanId;
        container.querySelectorAll('.lux-sub-plan').forEach(function (b) {
          b.classList.toggle('selected', b === btn);
        });
      });
    });
  }

  async function fetchMidtransConfig() {
    var token = getAccessToken();
    var cacheKey = token ? token.slice(-16) : 'anon';
    if (midtransConfigCache && midtransConfigCache._key === cacheKey) {
      return midtransConfigCache;
    }
    var headers = token ? { Authorization: 'Bearer ' + token } : {};
    var res = await fetch('/api/midtrans?action=plans', { headers: headers, cache: 'no-store' });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Gagal memuat paket Pro.');
    }
    data._key = cacheKey;
    midtransConfigCache = data;
    return data;
  }

  function loadSnapScript(snapUrl, clientKey) {
    if (window.snap && typeof window.snap.pay === 'function') {
      return Promise.resolve(window.snap);
    }
    if (snapScriptPromise) return snapScriptPromise;
    snapScriptPromise = new Promise(function (resolve, reject) {
      var existing = document.getElementById('midtrans-snap-script');
      if (existing) existing.remove();
      var script = document.createElement('script');
      script.id = 'midtrans-snap-script';
      script.src = snapUrl;
      script.setAttribute('data-client-key', clientKey);
      script.async = true;
      script.onload = function () {
        if (window.snap && typeof window.snap.pay === 'function') {
          resolve(window.snap);
        } else {
          snapScriptPromise = null;
          reject(new Error('Snap JS tidak tersedia.'));
        }
      };
      script.onerror = function () {
        snapScriptPromise = null;
        reject(new Error('Gagal memuat popup Midtrans Snap.'));
      };
      document.head.appendChild(script);
    });
    return snapScriptPromise;
  }

  function getAccessToken() {
    try {
      var session = window.Auth && window.Auth.getSession ? window.Auth.getSession() : null;
      if (session && session.access_token) return session.access_token;
    } catch (_) {}
    try {
      var raw = localStorage.getItem('sb_session');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.access_token) return parsed.access_token;
      }
    } catch (_) {}
    return '';
  }

  async function refreshUserPlan() {
    try {
      if (window.Auth && typeof window.Auth.ensureValidSession === 'function') {
        await window.Auth.ensureValidSession({ forceServerCheck: true });
      }
    } catch (_) {}
  }

  async function checkOrderStatus(orderId) {
    var token = getAccessToken();
    if (!token || !orderId) return null;
    setStatus('info', 'Memverifikasi status pembayaran (' + orderId + ')...');
    try {
      var res = await fetch('/api/midtrans?action=status&order_id=' + encodeURIComponent(orderId), {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store'
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengecek status pembayaran.');
      }

      if (data.status === 'paid') {
        await refreshUserPlan();
        var untilText = data.pro_ends_at
          ? ' Berlaku s.d. ' + new Date(data.pro_ends_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + '.'
          : '';
        setStatus(
          'success',
          'Pembayaran berhasil! Paket ' + (data.plan_name || 'Pro') + ' sudah aktif otomatis.' + untilText,
          '<div class="lux-sub-status-actions">' +
            '<button type="button" class="lux-sub-mini-btn" id="luxSubReloadBtn">Refresh Halaman</button>' +
          '</div>'
        );
        var reloadBtn = document.getElementById('luxSubReloadBtn');
        if (reloadBtn) reloadBtn.onclick = function () { window.location.reload(); };
        return data;
      }

      if (data.status === 'pending') {
        var extra = '<div class="lux-sub-status-actions">' +
          '<button type="button" class="lux-sub-mini-btn" id="luxSubRecheckBtn">Cek Status Lagi</button>';
        if (lastRedirectUrl) {
          extra += '<button type="button" class="lux-sub-mini-btn" id="luxSubReopenBtn">Buka Halaman Bayar</button>';
        }
        extra += '</div>';
        setStatus('info', 'Pembayaran masih menunggu diselesaikan (Order ' + orderId + '). Setelah bayar, klik Cek Status Lagi.', extra);
        var recheckBtn = document.getElementById('luxSubRecheckBtn');
        if (recheckBtn) recheckBtn.onclick = function () { checkOrderStatus(orderId); };
        var reopenBtn = document.getElementById('luxSubReopenBtn');
        if (reopenBtn) reopenBtn.onclick = function () { window.open(lastRedirectUrl, '_blank', 'noopener,noreferrer'); };
        return data;
      }

      setStatus('error', 'Transaksi berstatus ' + data.status + '. Kamu bisa membuat transaksi baru kapan saja.');
      return data;
    } catch (e) {
      setStatus('error', (e && e.message) || 'Gagal mengecek status pembayaran.');
      return null;
    }
  }

  async function startMidtransPayment() {
    var btn = document.getElementById('luxSubPayBtn');
    var token = getAccessToken();
    if (!token) {
      setStatus('error', 'Silakan login akun LUX Photobooth terlebih dahulu sebelum membayar.');
      return;
    }

    var origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Menyiapkan Pembayaran...';
    setStatus('', '');

    try {
      var res = await fetch('/api/midtrans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({
          action: 'create',
          plan_id: selectedPlanId
        })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok || !data.snap_token) {
        throw new Error(data.error || 'Gagal membuat transaksi Midtrans.');
      }

      lastOrderId = data.order_id;
      lastRedirectUrl = data.redirect_url || '';

      try {
        var snap = await loadSnapScript(data.snap_url, data.client_key);
        snap.pay(data.snap_token, {
          onSuccess: function () {
            checkOrderStatus(data.order_id);
          },
          onPending: function () {
            checkOrderStatus(data.order_id);
          },
          onError: function () {
            setStatus('error', 'Pembayaran gagal diproses. Silakan coba lagi atau pilih metode lain.');
          },
          onClose: function () {
            checkOrderStatus(data.order_id);
          }
        });
      } catch (_snapErr) {
        // Fallback when Snap popup script is blocked (e.g. COEP on /result.html or adblocker)
        if (data.redirect_url) {
          var opened = window.open(data.redirect_url, '_blank', 'noopener,noreferrer');
          if (!opened) {
            window.location.href = data.redirect_url;
            return;
          }
          setStatus(
            'info',
            'Halaman pembayaran Midtrans dibuka di tab baru (Order ' + data.order_id + '). Setelah selesai membayar, klik tombol di bawah.',
            '<div class="lux-sub-status-actions">' +
              '<button type="button" class="lux-sub-mini-btn" id="luxSubRecheckBtn">Cek Status Pembayaran</button>' +
            '</div>'
          );
          var recheckBtn = document.getElementById('luxSubRecheckBtn');
          if (recheckBtn) recheckBtn.onclick = function () { checkOrderStatus(data.order_id); };
        } else {
          throw new Error('Popup pembayaran gagal dimuat. Coba refresh halaman.');
        }
      }
    } catch (e) {
      setStatus('error', (e && e.message) || 'Gagal memulai pembayaran Midtrans.');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function ensureModal() {
    if (initialized && document.getElementById('luxSubscribeModal')) return;
    initialized = true;
    injectStyles();

    var wrap = document.createElement('div');
    wrap.id = 'luxSubscribeModal';
    wrap.className = 'lux-sub-overlay';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'luxSubTitle');
    wrap.innerHTML =
      '<div class="lux-sub-box">' +
        '<div class="lux-sub-head">' +
          '<div>' +
            '<div class="lux-sub-title" id="luxSubTitle">Upgrade ke Pro</div>' +
            '<div class="lux-sub-sub" id="luxSubSubtitle">Pilih paket Pro untuk aktivasi otomatis via Midtrans, atau hubungi admin via WhatsApp.</div>' +
          '</div>' +
          '<button type="button" class="lux-sub-close" id="luxSubCloseBtn" aria-label="Tutup">×</button>' +
        '</div>' +

        '<div class="lux-sub-tabs" role="tablist">' +
          '<button type="button" class="lux-sub-tab active" data-tab="midtrans" role="tab">Bayar Otomatis</button>' +
          '<button type="button" class="lux-sub-tab" data-tab="whatsapp" role="tab">Chat WhatsApp</button>' +
        '</div>' +

        '<div class="lux-sub-pane active" id="luxSubPaneMidtrans">' +
          '<div class="lux-sub-sandbox" id="luxSubSandboxNotice">Mode Sandbox Midtrans aktif — hanya untuk simulasi testing, tidak memotong saldo asli.</div>' +
          '<div class="lux-sub-plans" id="luxSubPlans">' +
            '<div style="grid-column:1/-1;font-size:13px;color:#54688A;padding:12px 0;">Memuat paket Pro...</div>' +
          '</div>' +
          '<div class="lux-sub-methods">Mendukung QRIS, GoPay, ShopeePay, Transfer VA Bank &amp; Kartu (aktivasi otomatis)</div>' +
          '<div class="lux-sub-status" id="luxSubMidtransStatus"></div>' +
          '<div class="lux-sub-actions">' +
            '<button type="button" class="lux-sub-cancel" id="luxSubCancelBtnMt">Tutup</button>' +
            '<button type="button" class="lux-sub-pay" id="luxSubPayBtn">Bayar Sekarang</button>' +
          '</div>' +
        '</div>' +

        '<div class="lux-sub-pane" id="luxSubPaneWhatsapp">' +
          '<label class="lux-sub-label" for="luxSubName">Nama Kamu / Nama Booth</label>' +
          '<input type="text" class="lux-sub-input" id="luxSubName" placeholder="Contoh: Dhita / Studio Foto" autocomplete="name">' +
          '<label class="lux-sub-label">Keperluan</label>' +
          '<div class="lux-sub-options" id="luxSubOptions"></div>' +
          '<label class="lux-sub-label" for="luxSubNote">Pesan Tambahan (Opsional)</label>' +
          '<textarea class="lux-sub-textarea" id="luxSubNote" placeholder="Contoh: Mau tanya paket langganan bulanan / tahunan..."></textarea>' +
          '<div class="lux-sub-error" id="luxSubError"></div>' +
          '<div class="lux-sub-actions">' +
            '<button type="button" class="lux-sub-cancel" id="luxSubCancelBtn">Batal</button>' +
            '<button type="button" class="lux-sub-wa" id="luxSubSendBtn">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
              'Lanjut ke WhatsApp' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) close();
    });
    document.body.appendChild(wrap);

    wrap.querySelectorAll('.lux-sub-tab').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        switchTab(tabBtn.getAttribute('data-tab'));
      });
    });

    document.getElementById('luxSubCloseBtn').onclick = close;
    document.getElementById('luxSubCancelBtn').onclick = close;
    document.getElementById('luxSubCancelBtnMt').onclick = close;
    document.getElementById('luxSubPayBtn').onclick = startMidtransPayment;
    document.getElementById('luxSubSendBtn').onclick = sendWhatsApp;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  async function initMidtransPane(preferWhatsapp) {
    var payBtn = document.getElementById('luxSubPayBtn');
    var sandboxEl = document.getElementById('luxSubSandboxNotice');
    var tabsEl = document.querySelector('.lux-sub-tabs');
    try {
      var cfg = await fetchMidtransConfig();
      renderPlans(cfg.plans);
      if (sandboxEl) {
        sandboxEl.style.display = (cfg.configured && !cfg.is_production) ? 'block' : 'none';
      }
      // If restricted by MIDTRANS_ALLOWED_EMAILS and this user isn't allowed, hide Midtrans tab cleanly
      if (cfg.restricted && !cfg.allowed) {
        if (tabsEl) tabsEl.style.display = 'none';
        switchTab('whatsapp');
        return;
      }
      if (tabsEl) tabsEl.style.display = '';
      if (!cfg.configured) {
        if (payBtn) payBtn.disabled = true;
        setStatus(
          'info',
          'Pembayaran otomatis Midtrans belum diaktifkan di server. Silakan gunakan tab Chat WhatsApp untuk upgrade Pro.'
        );
      } else {
        if (payBtn) payBtn.disabled = false;
        if (!preferWhatsapp) switchTab('midtrans');
      }
    } catch (e) {
      if (payBtn) payBtn.disabled = true;
      setStatus('error', (e && e.message) || 'Gagal memuat opsi pembayaran.');
    }
  }

  function open(opts) {
    opts = opts || {};
    ensureModal();
    var modal = document.getElementById('luxSubscribeModal');
    var titleEl = document.getElementById('luxSubTitle');
    var subEl = document.getElementById('luxSubSubtitle');
    var nameInput = document.getElementById('luxSubName');
    var noteInput = document.getElementById('luxSubNote');
    var errEl = document.getElementById('luxSubError');

    var isProMode = opts.mode === 'pro';
    var optionsList = Array.isArray(opts.options) && opts.options.length
      ? opts.options
      : (isProMode ? PRO_OPTIONS : FREE_OPTIONS);
    renderOptions(optionsList, opts.topic || '');

    if (errEl) errEl.style.display = 'none';
    setStatus('', '');

    if (titleEl) {
      titleEl.textContent = opts.title || (isProMode ? 'Perpanjang Paket Pro' : 'Upgrade ke Pro');
    }
    if (subEl) {
      subEl.textContent = opts.subtitle || 'Bayar otomatis via QRIS / VA / e-Wallet (Midtrans) untuk langsung aktif, atau hubungi admin via WhatsApp.';
    }

    if (nameInput && !nameInput.value.trim()) {
      var profile = window.Auth && window.Auth.getProfile ? window.Auth.getProfile() : null;
      var defName = profile && profile.booth_name && profile.booth_name !== 'Photobooth' ? profile.booth_name : '';
      nameInput.value = defName;
    }
    if (noteInput) {
      noteInput.placeholder = isProMode
        ? 'Contoh: Mau perpanjang 1 bulan / kendala di halaman kamera...'
        : 'Contoh: Mau tanya paket langganan bulanan / tahunan...';
      if (opts.note !== undefined) noteInput.value = opts.note;
    }

    // If caller explicitly opened for non-upgrade support topic, open WhatsApp tab
    var wantWhatsapp = opts.tab === 'whatsapp' ||
      (opts.topic && /error|teknis|konsultasi|bantuan/i.test(String(opts.topic)));
    switchTab(wantWhatsapp ? 'whatsapp' : 'midtrans');

    modal.classList.add('open');
    initMidtransPane(wantWhatsapp);
  }

  function close() {
    var modal = document.getElementById('luxSubscribeModal');
    if (modal) modal.classList.remove('open');
  }

  async function fetchAdminWhatsApp() {
    if (adminWaCache) return adminWaCache;
    var res = await fetch('/api/admin-contact', { cache: 'no-store' });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.ok || !data.whatsapp_number) {
      throw new Error(data.error || 'Nomor WhatsApp admin belum tersedia.');
    }
    adminWaCache = data.whatsapp_number;
    return adminWaCache;
  }

  async function sendWhatsApp() {
    var name = (document.getElementById('luxSubName').value || '').trim();
    var checked = document.querySelector('input[name="luxSubTopic"]:checked');
    var topic = checked ? checked.value : 'Berlangganan / Upgrade Pro';
    var note = (document.getElementById('luxSubNote').value || '').trim();
    var errEl = document.getElementById('luxSubError');
    var btn = document.getElementById('luxSubSendBtn');

    if (!name) {
      errEl.textContent = 'Isi nama kamu dulu ya.';
      errEl.style.display = 'block';
      document.getElementById('luxSubName').focus();
      return;
    }
    errEl.style.display = 'none';

    var origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Menyiapkan WhatsApp...';
    try {
      var waNumber = await fetchAdminWhatsApp();
      var profile = window.Auth && window.Auth.getProfile ? window.Auth.getProfile() : null;
      var userEmail = localStorage.getItem('sb_user_email') || (profile && profile.email) || '-';
      var isPro = window.Auth && window.Auth.isPro ? window.Auth.isPro() : false;
      var daysLeft = window.Auth && window.Auth.getDaysLeft ? window.Auth.getDaysLeft() : 0;
      var planInfo = isPro ? ('Pro' + (daysLeft > 0 ? ' (sisa ' + daysLeft + ' hari)' : ' aktif')) : 'Free';
      var lines = [
        'Halo Admin Lux Photobooth,',
        '',
        'Nama: ' + name,
        'Email Akun: ' + userEmail,
        'Status Akun: ' + planInfo,
        'Keperluan: ' + topic
      ];
      if (note) lines.push('Pesan: ' + note);
      lines.push('', 'Mohon infonya ya, terima kasih!');

      var waUrl = 'https://wa.me/' + encodeURIComponent(waNumber) + '?text=' + encodeURIComponent(lines.join('\n'));
      close();
      var opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) window.location.href = waUrl;
    } catch (e) {
      errEl.textContent = (e && e.message) || 'Gagal membuka WhatsApp.';
      errEl.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }

  // Auto-check order status when returning from Midtrans redirect (?payment=finish&order_id=...)
  function checkPaymentReturnParams() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var orderId = params.get('order_id');
      if (params.get('payment') === 'finish' && orderId) {
        open({ tab: 'midtrans' });
        setTimeout(function () {
          checkOrderStatus(orderId);
        }, 300);
      }
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkPaymentReturnParams);
  } else {
    checkPaymentReturnParams();
  }

  window.LuxSubscribe = {
    open: open,
    close: close,
    checkOrderStatus: checkOrderStatus
  };
})();
