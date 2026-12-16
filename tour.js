/**
 * Lux Photobooth — Interactive Spotlight Guided Tour Engine
 *
 * Membawa pengguna langsung ke halaman fitur terkait, menyorot ("mengotaki")
 * elemen UI asli dengan spotlight cutout, dan menampilkan kartu panduan
 * langkah demi langkah lintas halaman.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'lux_active_tour';

  var ICON_ROCKET = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>';
  var ICON_UPLOAD = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>';
  var ICON_CAMERA = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  var ICON_EVENT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>';
  var ICON_GALLERY = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
  var ICON_ANALYTICS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>';
  var ICON_SETUP = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
  var ICON_QR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/></svg>';
  var ICON_PRINT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>';

  var TOURS = {
    all: {
      icon: ICON_ROCKET,
      title: 'Tur Lengkap (End-to-End)',
      desc: 'Keliling langsung dari dashboard, pilih format foto, admin template, event, sampai galeri.',
      steps: [
        {
          url: '/app',
          selector: '.product-card.strip',
          title: 'Pilih Format Photostrip',
          desc: 'Klik kartu ini untuk memulai sesi <b>Photostrip 5×15 cm</b>. Cocok untuk cetak 1 atau 2 strip.',
          tip: 'Kamu bisa klik kartu Photobox di sebelahnya kalau mau layout 10×15 cm.'
        },
        {
          url: '/app',
          selector: '.modes-panel',
          title: 'Template & Mode Kreatif',
          desc: 'Di sini tersedia berbagai mode kreatif seperti <b>Vintage, Ganci, Kalender, ID Card, Magazine, Trading Card</b>, dan lainnya.',
          tip: 'Semua mode langsung siap pakai tanpa perlu setup tambahan.'
        },
        {
          url: '/app',
          selector: '#btnMulaiPreview',
          title: 'Mulai Ambil Foto',
          desc: 'Setelah memilih format di kiri, klik tombol <b>Mulai Ambil Foto</b> untuk lanjut memilih template dan membuka kamera.',
          tip: 'Preview format yang aktif tampil tepat di atas tombol ini.'
        },
        {
          url: '/app',
          selector: '#menuMount',
          title: 'Menu Navigasi Lengkap',
          desc: 'Klik tombol <b>Menu</b> di pojok kiri atas untuk berpindah ke Galeri, Event, Admin, Analytics, dan pengaturan akun.',
          tip: 'Kita lanjut langsung ke halaman Admin & Template Manager.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="template-manager"]',
          selector: '#uploadArea',
          title: 'Upload Template Custom',
          desc: 'Di <b>Template Manager</b>, klik kotak upload ini untuk mengunggah desain frame PNG/JPG milikmu sendiri, lalu atur slot fotonya.',
          tip: 'Gunakan PNG transparan beresolusi tinggi agar hasil cetak tajam.'
        },
        {
          url: '/gallery',
          selector: '#tabPrint',
          title: 'Galeri & Cetak Ulang',
          desc: 'Semua hasil foto tersimpan di Galeri. Gunakan tab <b>Print</b> untuk cetak ulang, atau <b>Lihat</b> untuk buka QR & download.',
          tip: 'Tur lengkap selesai! Kamu sudah siap menjalankan photobooth.'
        }
      ]
    },
    photo: {
      icon: ICON_CAMERA,
      title: 'Cara Ambil Foto',
      desc: 'Panduan interaktif memilih format, mode kreatif, dan memulai sesi kamera di beranda.',
      steps: [
        {
          url: '/app',
          selector: '.product-card.strip',
          title: '1. Pilih Photostrip',
          desc: 'Pilih <b>Photostrip</b> untuk format strip 5×15 cm (bisa dicetak 1 strip atau 2 strip sekaligus).',
          tip: 'Tap kartu untuk melihat preview ukurannya di panel kanan.'
        },
        {
          url: '/app',
          selector: '.product-card.box',
          title: '2. Atau Pilih Photobox',
          desc: 'Pilih <b>Photobox</b> untuk layout penuh 10×15 cm yang langsung siap cetak.',
          tip: 'Format bisa diganti kapan saja sebelum mulai foto.'
        },
        {
          url: '/app',
          selector: '.side-card',
          title: '3. Cek Preview & Mulai',
          desc: 'Panel kanan menampilkan preview layout yang dipilih. Klik tombol <b>Mulai Ambil Foto</b> di bawahnya untuk masuk ke pemilihan template & kamera.',
          tip: 'Di kamera, ikuti hitung mundur lalu atur filter sebelum download atau print.'
        }
      ]
    },
    setup: {
      icon: ICON_SETUP,
      title: 'Setup Awal Owner',
      desc: 'Atur nama booth, logo, tema warna aplikasi, dan upload template pertama kamu.',
      steps: [
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="profil-photobooth"]',
          selector: '.admin-side-link[data-section="profil-photobooth"]',
          title: 'Buka Profil Photobooth',
          desc: 'Di bagian <b>Profil Photobooth</b>, lengkapi nama booth, nomor WhatsApp, dan upload logo brand kamu.',
          tip: 'Logo yang diupload otomatis tampil di header aplikasi.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="profil-photobooth"]',
          selector: '#themePicker',
          title: 'Pilih Tema Warna Aplikasi',
          desc: 'Pilih warna tema favoritmu di sini (Pink, Biru, Teal, Hijau, Ungu, Emas, dll.) agar tampilan booth sesuai identitas brand.',
          tip: 'Tema otomatis tersimpan ke akun dan berlaku di semua perangkat.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="template-manager"]',
          selector: '#uploadArea',
          title: 'Upload Template Pertama',
          desc: 'Buka <b>Template Manager</b> lalu klik area ini untuk upload frame PNG pertama dan pasang slot fotonya.',
          tip: 'Setelah disimpan, template langsung muncul saat tamu memilih template.'
        }
      ]
    },
    upload: {
      icon: ICON_UPLOAD,
      title: 'Upload & Kelola Template',
      desc: 'Langkah upload frame PNG/JPG, atur slot foto, dan kelola daftar template di Admin.',
      steps: [
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="template-manager"]',
          selector: '.admin-side-link[data-section="template-manager"]',
          title: 'Menu Template Manager',
          desc: 'Semua pengelolaan frame custom berada di tab <b>Template Manager</b> ini.',
          tip: 'Kamu bisa upload template Photostrip maupun Photobox.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="template-manager"]',
          selector: '#uploadArea',
          title: 'Upload Gambar Frame',
          desc: 'Klik kotak ini untuk memilih file PNG/JPG template. Setelah terunggah, atur posisi slot foto, teks, dan kategori.',
          tip: 'Disarankan PNG transparan supaya foto terlihat rapi di belakang frame.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="template-manager"]',
          selector: '#templateList',
          title: 'Daftar Template Tersimpan',
          desc: 'Semua template yang sudah disimpan muncul di sini. Kamu bisa mengubah posisi layer foto (depan/belakang) atau menghapus template.',
          tip: 'Coba tes 1 sesi foto setelah upload untuk memastikan crop sudah pas.'
        }
      ]
    },
    event: {
      icon: ICON_EVENT,
      title: 'Buat & Jalankan Event',
      desc: 'Buat acara khusus (wedding, ulang tahun, corporate) dengan welcome screen & template pilihan.',
      steps: [
        {
          url: '/event',
          selector: '#eventName',
          title: 'Isi Nama Event',
          desc: 'Ketik nama acara di kolom ini, misalnya <b>Wedding Amel & Raka</b> atau <b>Birthday Party</b>.',
          tip: 'Nama event juga tercatat di Analytics agar mudah dipantau.'
        },
        {
          url: '/event',
          selector: '#welcomeUpload',
          title: 'Upload Welcome Screen',
          desc: 'Klik kotak ini untuk menambahkan gambar <b>Welcome Screen</b> (opsional) yang tampil sebelum tamu mulai foto.',
          tip: 'PNG transparan juga bisa dipakai sebagai overlay kamera.'
        },
        {
          url: '/event',
          selector: '#templateList',
          title: 'Pilih Template Khusus Event',
          desc: 'Centang hanya template yang boleh tampil di acara ini agar tamu tidak memilih template lain.',
          tip: 'Gunakan kolom pencarian di atas daftar jika template kamu banyak.'
        },
        {
          url: '/event',
          selector: '#eventList',
          title: 'Daftar & Mulai Event',
          desc: 'Event yang sudah dibuat muncul di sebelah kanan. Klik <b>Mulai Event</b> untuk langsung membuka mode booth acara.',
          tip: 'Kamu bisa punya beberapa event sekaligus dan berganti kapan saja.'
        }
      ]
    },
    gallery: {
      icon: ICON_GALLERY,
      title: 'Galeri, Filter & Print',
      desc: 'Lihat semua hasil foto tersimpan, filter per tanggal/produk, cetak ulang, atau hapus sesi.',
      steps: [
        {
          url: '/gallery',
          selector: '#prodAll',
          title: 'Filter Jenis Produk',
          desc: 'Gunakan tab <b>Semua, Photostrip, dan Photobox</b> agar hasil foto tidak tercampur saat dicari atau dicetak.',
          tip: 'Tersedia juga filter tanggal di sebelahnya.'
        },
        {
          url: '/gallery',
          selector: '#tabPrint',
          title: 'Mode Cetak Ulang (Print)',
          desc: 'Klik tab <b>Print</b> untuk memilih foto yang ingin dicetak ulang langsung dari galeri.',
          tip: 'Photostrip bisa digabung 2 strip berdampingan; Photobox cukup pilih 1 file.'
        },
        {
          url: '/gallery',
          selector: '#tabDelete',
          title: 'Mode Hapus Sesi',
          desc: 'Klik tab <b>Hapus</b> jika ingin membersihkan sesi foto tertentu secara permanen dari server.',
          tip: 'Foto hasil juga dibersihkan otomatis sesuai masa retensi 14 hari.'
        },
        {
          url: '/gallery',
          selector: '#sessionsGrid',
          title: 'Daftar Hasil Sesi',
          desc: 'Klik kartu foto mana saja di sini untuk melihat pratinjau penuh, menampilkan ulang QR code, atau download ulang.',
          tip: 'Cocok kalau tamu lupa scan QR di booth!'
        }
      ]
    },
    analytics: {
      icon: ICON_ANALYTICS,
      title: 'Analytics & Content Sharing',
      desc: 'Aktifkan izin repost pelanggan (consent) dan pantau performa sesi di Business Analytics.',
      steps: [
        {
          url: '/content-sharing',
          selector: '#enabled',
          title: 'Aktifkan Consent Repost',
          desc: 'Ubah status ini menjadi <b>Aktif</b> jika ingin menampilkan popup izin repost & tag media sosial sebelum tamu download foto.',
          tip: 'Izin bersifat sukarela — tamu tetap bisa download walau memilih lewati.'
        },
        {
          url: '/content-sharing',
          selector: '#instagramBrand',
          title: 'Atur Akun Brand',
          desc: 'Isi username Instagram & TikTok brand kamu agar tampil di pesan consent halaman download tamu.',
          tip: 'Data persetujuan & username pelanggan otomatis masuk ke tabel monitoring di bawah.'
        },
        {
          url: '/analytics',
          selector: '#range',
          title: 'Filter Periode Analytics',
          desc: 'Pilih rentang waktu (7 hari, 30 hari, atau tanggal custom) serta filter per event untuk melihat performa booth.',
          tip: 'Data diperbarui otomatis setiap ada sesi foto baru.'
        },
        {
          url: '/analytics',
          selector: '#trendChart',
          title: 'Grafik Tren & Insight',
          desc: 'Pantau grafik jumlah sesi harian, jam paling ramai (peak hours), template terpopuler, hingga persentase consent pelanggan.',
          tip: 'Gunakan insight ini untuk menentukan template favorit dan jam sibuk event.'
        }
      ]
    },
    qrShare: {
      icon: ICON_QR,
      title: 'QR Code & Share ke Tamu',
      desc: 'Cara bagikan softcopy foto HD, foto satuan, GIF & Live Strip ke HP tamu lewat QR Code.',
      steps: [
        {
          url: '/gallery',
          selector: '#tabView',
          title: 'QR Otomatis & Bisa Dibuka Ulang',
          desc: 'Pada akun <b>Pro</b>, setiap sesi foto selesai otomatis membuat <b>QR Code</b> di halaman Hasil. Jika tamu lupa scan di booth, kamu bisa buka ulang QR kapan saja dari tab <b>Lihat</b> di Galeri.',
          tip: '1 kali scan QR membawa foto utama HD, foto satuan, GIF animasi, dan Live Strip.'
        },
        {
          url: '/gallery',
          selector: '#sessionsGrid',
          title: 'Klik Sesi untuk Tampilkan QR',
          desc: 'Klik salah satu kartu foto di daftar ini untuk membuka jendela detail, lalu klik tombol <b>QR Code</b> agar tamu langsung scan dari HP mereka.',
          tip: 'Link download QR aktif selama 14 hari sebelum dibersihkan otomatis.'
        },
        {
          url: '/admin',
          clickBefore: '.admin-side-link[data-section="profil-photobooth"]',
          selector: '#autoDownloadToggle',
          title: 'Opsi Auto-Download saat Scan QR',
          desc: 'Aktifkan toggle <b>Auto-Download</b> ini di Profil Photobooth jika ingin semua file foto otomatis terunduh begitu tamu membuka link QR di HP.',
          tip: 'Jangan lupa klik Simpan Profil setelah mengubah pengaturan ini.'
        },
        {
          url: '/content-sharing',
          selector: '#enabled',
          title: 'Popup Izin Repost di Halaman QR',
          desc: 'Jika <b>Content Sharing</b> diaktifkan, tamu akan melihat popup izin repost & kolom username IG/TikTok sebelum download — tetap opsional dan tidak menghambat download.',
          tip: 'Cocok untuk mengumpulkan izin konten promosi brand booth kamu.'
        }
      ]
    },
    printGuide: {
      icon: ICON_PRINT,
      title: 'Cetak 1/2 Strip (Laptop & iPad)',
      desc: 'Panduan cetak ukuran 10×15 cm di laptop maupun iPad + printer Epson non-AirPrint.',
      steps: [
        {
          url: '/app',
          selector: '.product-card.strip',
          title: 'Format Photostrip (5×15 cm)',
          desc: 'Photostrip bisa dicetak sebagai <b>1 Strip</b> atau <b>2 Strip berdampingan</b> dalam 1 lembar kertas 10×15 cm.',
          tip: 'Di halaman Hasil, pilih 2 Strip sebelum cetak supaya langsung penuh 1 lembar 10×15 cm.'
        },
        {
          url: '/app',
          selector: '.product-card.box',
          title: 'Format Photobox (10×15 cm)',
          desc: 'Photobox sudah berukuran penuh <b>10×15 cm</b>, jadi cukup dicetak 1 file tanpa perlu digandakan 2 strip.',
          tip: 'Atur scale 100% dan margin 0 (borderless) di pengaturan printer.'
        },
        {
          url: '/gallery',
          selector: '#tabPrint',
          title: 'Cetak Ulang dari Galeri',
          desc: 'Buka tab <b>Print</b> di Galeri untuk mencetak ulang sesi lama. Untuk Photostrip kamu bisa gabungkan 2 sesi strip berbeda dalam 1 lembar 10×15 cm.',
          tip: 'Gunakan filter Photostrip / Photobox di sampingnya agar tidak tertukar.'
        },
        {
          url: '/gallery',
          selector: '#prodPhotostrip',
          title: 'Tips iPad + Printer Epson (Non-AirPrint)',
          desc: 'Jika pakai <b>iPad</b> dengan printer yang tidak support AirPrint (misal <b>Epson L8050 / L3250</b>), di halaman Hasil pilih <b>Share / Bagikan → 2 Strip → Share Sekarang</b>, lalu kirim langsung ke <b>Epson Smart Panel</b> atau <b>Simpan Gambar</b>.',
          tip: 'Untuk printer AirPrint (seperti Canon SELPHY CP1500) atau Laptop Windows/Mac, tombol Cetak Sekarang bisa langsung dipakai.'
        }
      ]
    }
  };

  /* ───────── State persistence ───────── */
  function readState() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !TOURS[parsed.key]) return null;
      return parsed;
    } catch (_) { return null; }
  }

  function saveState(state) {
    try {
      if (!state) sessionStorage.removeItem(STORAGE_KEY);
      else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function normalizePath(url) {
    try {
      var u = new URL(url, window.location.origin);
      return u.pathname.replace(/\.html$/i, '') || '/';
    } catch (_) { return '/'; }
  }

  function isSamePage(targetUrl) {
    return normalizePath(window.location.href) === normalizePath(targetUrl);
  }

  function navigateTop(url) {
    try {
      if (window.top && window.top !== window) {
        window.top.location.href = url;
        return;
      }
    } catch (_) {}
    window.location.href = url;
  }

  /* ───────── Tour Overlay UI ───────── */
  var styleInjected = false;
  var rootEl = null;
  var spotEl = null;
  var popEl = null;
  var clickShieldEl = null;
  var currentTarget = null;
  var retryTimer = null;
  var activeState = null;

  function injectStyles() {
    if (styleInjected || !document.head) return;
    styleInjected = true;
    var s = document.createElement('style');
    s.id = 'lux-tour-styles';
    s.textContent =
      '.lux-tour-shield{position:fixed;inset:0;z-index:2147483000;background:transparent;}' +
      '.lux-tour-backdrop-only{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,0.62);backdrop-filter:blur(2px);}' +
      '.lux-tour-spot{position:fixed;z-index:2147483001;border-radius:16px;pointer-events:none;' +
        'box-shadow:0 0 0 9999px rgba(15,23,42,0.62),0 0 0 3px var(--pink,var(--orange,#C43B6E)),0 0 28px rgba(216,75,126,0.45);' +
        'transition:top 0.28s cubic-bezier(.22,1,.36,1),left 0.28s cubic-bezier(.22,1,.36,1),width 0.28s cubic-bezier(.22,1,.36,1),height 0.28s cubic-bezier(.22,1,.36,1);}' +
      '.lux-tour-popover{position:fixed;z-index:2147483002;width:min(360px,calc(100vw - 24px));background:#fff;' +
        'color:#1D3557;border:2px solid var(--border,#f3c6da);border-radius:20px;padding:18px;' +
        'box-shadow:0 22px 54px rgba(15,23,42,0.28);font-family:"Segoe UI",system-ui,-apple-system,sans-serif;' +
        'animation:luxTourPop 0.2s ease;}' +
      '@keyframes luxTourPop{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}' +
      '.lux-tour-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;}' +
      '.lux-tour-kicker{font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.8px;color:var(--pink,var(--orange,#C43B6E));}' +
      '.lux-tour-close{width:30px;height:30px;border-radius:10px;border:1.5px solid var(--border,#f3c6da);background:var(--bg,#FFF8FC);' +
        'color:#1D3557;font-size:16px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1;}' +
      '.lux-tour-close:hover{border-color:var(--pink,#C43B6E);color:var(--pink,#C43B6E);}' +
      '.lux-tour-bar{height:5px;background:var(--soft,#FFF0F6);border-radius:999px;overflow:hidden;margin-bottom:12px;}' +
      '.lux-tour-bar span{display:block;height:100%;background:linear-gradient(135deg,var(--pink,#C43B6E),var(--navy,#1D3557));border-radius:999px;transition:width 0.25s ease;}' +
      '.lux-tour-title{font-size:17px;font-weight:900;letter-spacing:-0.3px;color:#1D3557;margin-bottom:6px;line-height:1.25;}' +
      '.lux-tour-desc{font-size:13.5px;font-weight:600;color:#54688A;line-height:1.55;}' +
      '.lux-tour-desc b{color:#1D3557;font-weight:800;}' +
      '.lux-tour-tip{margin-top:10px;padding:9px 11px;border-radius:12px;background:var(--bg,#FFF8FC);border:1.5px dashed var(--border,#f3c6da);' +
        'font-size:12px;font-weight:700;color:#54688A;line-height:1.45;}' +
      '.lux-tour-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;}' +
      '.lux-tour-actions-right{display:flex;gap:8px;margin-left:auto;}' +
      '.lux-tour-btn{border:1.5px solid var(--border,#f3c6da);background:#fff;color:#1D3557;border-radius:12px;' +
        'padding:9px 13px;min-height:40px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;transition:all 0.15s ease;}' +
      '.lux-tour-btn:hover{border-color:var(--pink,#C43B6E);color:var(--pink,#C43B6E);}' +
      '.lux-tour-btn-primary{border-color:transparent;background:linear-gradient(135deg,var(--pink,#C43B6E),var(--navy,#1D3557));' +
        'color:#fff;box-shadow:0 6px 18px rgba(196,59,110,0.32);}' +
      '.lux-tour-btn-primary:hover{color:#fff;opacity:0.94;transform:translateY(-1px);}';
    document.head.appendChild(s);
  }

  function destroyOverlay() {
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
    rootEl = null; spotEl = null; popEl = null; clickShieldEl = null;
    currentTarget = null;
  }

  function ensureOverlay() {
    injectStyles();
    if (rootEl) return;
    rootEl = document.createElement('div');
    rootEl.id = 'luxTourRoot';

    clickShieldEl = document.createElement('div');
    clickShieldEl.className = 'lux-tour-shield';
    rootEl.appendChild(clickShieldEl);

    spotEl = document.createElement('div');
    spotEl.className = 'lux-tour-spot';
    rootEl.appendChild(spotEl);

    popEl = document.createElement('div');
    popEl.className = 'lux-tour-popover';
    popEl.setAttribute('role', 'dialog');
    popEl.setAttribute('aria-modal', 'true');
    rootEl.appendChild(popEl);

    document.body.appendChild(rootEl);
  }

  function isVisible(el) {
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  function positionSpotlightAndPopover() {
    if (!popEl || !spotEl) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var pad = 8;

    if (currentTarget && isVisible(currentTarget)) {
      var r = currentTarget.getBoundingClientRect();
      var top = Math.max(4, r.top - pad);
      var left = Math.max(4, r.left - pad);
      var width = Math.min(vw - left - 4, r.width + pad * 2);
      var height = Math.min(vh - top - 4, r.height + pad * 2);

      clickShieldEl.className = 'lux-tour-shield';
      spotEl.style.display = 'block';
      spotEl.style.top = top + 'px';
      spotEl.style.left = left + 'px';
      spotEl.style.width = width + 'px';
      spotEl.style.height = height + 'px';

      var popRect = popEl.getBoundingClientRect();
      var gap = 14;
      var popLeft = Math.max(12, Math.min(vw - popRect.width - 12, left + (width - popRect.width) / 2));
      var spaceBelow = vh - (top + height);
      var spaceAbove = top;
      var popTop;

      if (spaceBelow >= popRect.height + gap + 12) {
        popTop = top + height + gap;
      } else if (spaceAbove >= popRect.height + gap + 12) {
        popTop = top - popRect.height - gap;
      } else {
        popTop = Math.max(12, Math.min(vh - popRect.height - 12, vh - popRect.height - 16));
      }

      popEl.style.left = popLeft + 'px';
      popEl.style.top = popTop + 'px';
      popEl.style.transform = 'none';
    } else {
      // Fallback: tampil di tengah layar kalau elemen target belum tersedia
      clickShieldEl.className = 'lux-tour-backdrop-only';
      spotEl.style.display = 'none';
      popEl.style.left = '50%';
      popEl.style.top = '50%';
      popEl.style.transform = 'translate(-50%, -50%)';
    }
  }

  function renderActiveStep(attempt) {
    attempt = attempt || 0;
    if (!activeState) return;
    var tour = TOURS[activeState.key];
    if (!tour) { stop(); return; }
    var idx = Math.max(0, Math.min(activeState.step, tour.steps.length - 1));
    var step = tour.steps[idx];

    if (!isSamePage(step.url)) {
      saveState({ key: activeState.key, step: idx });
      navigateTop(step.url);
      return;
    }

    if (step.clickBefore && attempt === 0) {
      var trigger = document.querySelector(step.clickBefore);
      if (trigger && typeof trigger.click === 'function') {
        try { trigger.click(); } catch (_) {}
      }
    }

    var el = step.selector ? document.querySelector(step.selector) : null;
    if (step.selector && (!el || !isVisible(el)) && attempt < 12) {
      retryTimer = setTimeout(function () { renderActiveStep(attempt + 1); }, 140);
      return;
    }

    ensureOverlay();
    currentTarget = (el && isVisible(el)) ? el : null;

    var isLast = idx >= tour.steps.length - 1;
    var pct = Math.round(((idx + 1) / tour.steps.length) * 100);

    popEl.innerHTML =
      '<div class="lux-tour-head">' +
        '<div class="lux-tour-kicker">' + tour.title + ' · ' + (idx + 1) + '/' + tour.steps.length + '</div>' +
        '<button type="button" class="lux-tour-close" aria-label="Tutup tur" data-tour-action="stop">×</button>' +
      '</div>' +
      '<div class="lux-tour-bar"><span style="width:' + pct + '%"></span></div>' +
      '<div class="lux-tour-title">' + step.title + '</div>' +
      '<div class="lux-tour-desc">' + step.desc + '</div>' +
      (step.tip ? '<div class="lux-tour-tip"><b>Tips:</b> ' + step.tip + '</div>' : '') +
      '<div class="lux-tour-actions">' +
        (idx > 0 ? '<button type="button" class="lux-tour-btn" data-tour-action="prev">← Kembali</button>' : '<button type="button" class="lux-tour-btn" data-tour-action="stop">Lewati</button>') +
        '<div class="lux-tour-actions-right">' +
          '<button type="button" class="lux-tour-btn lux-tour-btn-primary" data-tour-action="next">' + (isLast ? 'Selesai' : 'Lanjut →') + '</button>' +
        '</div>' +
      '</div>';

    popEl.onclick = function (e) {
      var btn = e.target.closest('[data-tour-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-tour-action');
      if (action === 'next') next();
      else if (action === 'prev') prev();
      else if (action === 'stop') stop();
    };

    if (currentTarget) {
      try { currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } catch (_) {}
      setTimeout(positionSpotlightAndPopover, 60);
      setTimeout(positionSpotlightAndPopover, 320);
    } else {
      positionSpotlightAndPopover();
    }
  }

  function start(key, stepIdx) {
    if (!TOURS[key]) return;
    var idx = Number(stepIdx) || 0;
    activeState = { key: key, step: idx };
    saveState(activeState);
    var firstUrl = TOURS[key].steps[idx].url;
    if (!isSamePage(firstUrl)) {
      navigateTop(firstUrl);
      return;
    }
    renderActiveStep(0);
  }

  function next() {
    if (!activeState) return;
    var tour = TOURS[activeState.key];
    if (!tour) return stop();
    if (activeState.step >= tour.steps.length - 1) {
      stop();
      return;
    }
    activeState.step += 1;
    saveState(activeState);
    renderActiveStep(0);
  }

  function prev() {
    if (!activeState || activeState.step <= 0) return;
    activeState.step -= 1;
    saveState(activeState);
    renderActiveStep(0);
  }

  function stop() {
    activeState = null;
    saveState(null);
    destroyOverlay();
  }

  window.addEventListener('resize', positionSpotlightAndPopover);
  window.addEventListener('scroll', positionSpotlightAndPopover, true);
  document.addEventListener('keydown', function (e) {
    if (!activeState) return;
    if (e.key === 'Escape') stop();
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
  });

  window.LUX_TOURS = TOURS;
  window.LuxTour = {
    tours: TOURS,
    start: start,
    next: next,
    prev: prev,
    stop: stop,
    isActive: function () { return !!activeState; }
  };

  function bootIfActive() {
    // Jangan jalankan overlay tur di dalam iframe (misalnya tutorial embedded di admin)
    try { if (window.self !== window.top) return; } catch (_) {}
    var saved = readState();
    if (!saved) return;
    activeState = saved;
    setTimeout(function () { renderActiveStep(0); }, 260);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootIfActive);
  } else {
    bootIfActive();
  }
})();
