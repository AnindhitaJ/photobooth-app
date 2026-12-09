/**
 * Lux Photobooth — Reusable Subscribe / Upgrade Pro WhatsApp Modal
 *
 * Menampilkan form singkat (Nama, Keperluan, Pesan opsional) lalu langsung
 * mengarahkan ke WhatsApp nomor HP yang terdaftar di akun super admin
 * (luxphotobooth.id@gmail.com) melalui endpoint /api/admin-contact.
 *
 * API: window.LuxSubscribe.open({ topic?, note?, title?, subtitle? })
 */
(function () {
  'use strict';

  var adminWaCache = null;
  var initialized = false;

  function injectStyles() {
    if (document.getElementById('lux-sub-modal-styles') || !document.head) return;
    var s = document.createElement('style');
    s.id = 'lux-sub-modal-styles';
    s.textContent =
      '.lux-sub-overlay{display:none;position:fixed;inset:0;z-index:2147483100;background:rgba(29,53,87,0.50);' +
        'backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);align-items:center;justify-content:center;padding:16px;}' +
      '.lux-sub-overlay.open{display:flex;}' +
      '.lux-sub-box{width:100%;max-width:440px;max-height:calc(100dvh - 32px);overflow-y:auto;background:#fff;' +
        'border:1.5px solid var(--border,#f3c6da);border-radius:24px;padding:22px;color:#1D3557;' +
        'box-shadow:0 22px 60px rgba(29,53,87,0.24);font-family:"Segoe UI",system-ui,-apple-system,sans-serif;}' +
      '.lux-sub-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;}' +
      '.lux-sub-title{font-size:19px;font-weight:900;letter-spacing:-0.35px;color:#1D3557;}' +
      '.lux-sub-sub{font-size:12.5px;font-weight:600;color:#54688A;margin-top:3px;line-height:1.4;}' +
      '.lux-sub-close{width:34px;height:34px;border-radius:10px;border:1.5px solid var(--border,#f3c6da);' +
        'background:var(--bg,#FFF8FC);color:#1D3557;font-size:18px;font-weight:800;cursor:pointer;' +
        'display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.lux-sub-close:hover{border-color:var(--pink,#C43B6E);color:var(--pink,#C43B6E);}' +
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
      '.lux-sub-actions{display:grid;grid-template-columns:1fr 1.6fr;gap:10px;margin-top:16px;}' +
      '.lux-sub-cancel{border:1.5px solid var(--border,#f3c6da);background:#fff;color:#1D3557;border-radius:13px;padding:12px;min-height:46px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;}' +
      '.lux-sub-wa{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;background:linear-gradient(135deg,#16a34a,#15803d);' +
        'color:#fff;border-radius:13px;padding:12px 16px;min-height:46px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 8px 20px rgba(22,163,74,0.28);}' +
      '.lux-sub-wa:disabled{opacity:0.55;cursor:not-allowed;}' +
      '@media(max-width:520px){.lux-sub-options,.lux-sub-actions{grid-template-columns:1fr;}}';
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
        '<input type="radio" name="luxSubTopic" value="' + item.value.replace(/"/g, '&quot;') + '"' + (checked ? ' checked' : '') + '>' +
        '<span>' + item.label + '</span>' +
      '</label>';
    }).join('');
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
            '<div class="lux-sub-title" id="luxSubTitle">Upgrade ke Pro / Hubungi Admin</div>' +
            '<div class="lux-sub-sub" id="luxSubSubtitle">Isi detail singkat di bawah, lalu kamu akan langsung diarahkan ke WhatsApp admin Lux Photobooth.</div>' +
          '</div>' +
          '<button type="button" class="lux-sub-close" id="luxSubCloseBtn" aria-label="Tutup">×</button>' +
        '</div>' +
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
      '</div>';

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) close();
    });
    document.body.appendChild(wrap);

    document.getElementById('luxSubCloseBtn').onclick = close;
    document.getElementById('luxSubCancelBtn').onclick = close;
    document.getElementById('luxSubSendBtn').onclick = sendWhatsApp;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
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
    if (titleEl) {
      titleEl.textContent = opts.title || (isProMode ? 'Perpanjang Pro & Bantuan' : 'Upgrade ke Pro / Hubungi Admin');
    }
    if (subEl) {
      subEl.textContent = opts.subtitle || 'Isi detail singkat di bawah, lalu kamu akan langsung diarahkan ke WhatsApp admin Lux Photobooth.';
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

    modal.classList.add('open');
    setTimeout(function () { if (nameInput) nameInput.focus(); }, 60);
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

  window.LuxSubscribe = { open: open, close: close };
})();
