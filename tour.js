/**
 * Lux Photobooth — Interactive Tutorial Tour Registry
 *
 * Seluruh 9 tur tutorial kini dijalankan di halaman simulasi interaktif
 * (/tutorial-demo?tour=<key>&step=<idx>) agar tidak pernah terhalang
 * login, password galeri, atau akun Free yang belum memiliki data.
 */
(function () {
  'use strict';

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
      desc: 'Keliling langsung dari dashboard, pilih format foto, admin template, hasil & QR, sampai galeri.',
      realUrl: '/app',
      steps: [
        {
          screen: 'app',
          selector: '#demo-strip-card',
          title: 'Pilih Format Photostrip',
          desc: 'Klik kartu ini untuk memulai sesi <b>Photostrip 5×15 cm</b>. Cocok untuk cetak 1 atau 2 strip.',
          tip: 'Kamu bisa klik kartu Photobox di sebelahnya kalau mau layout 10×15 cm.'
        },
        {
          screen: 'app',
          selector: '#demo-modes-panel',
          title: 'Template & Mode Kreatif',
          desc: 'Di sini tersedia 10+ mode kreatif seperti <b>Vintage, Ganci, Kalender, ID Card, Magazine, Trading Card</b>, dan lainnya.',
          tip: 'Semua mode langsung siap pakai tanpa perlu setup tambahan.'
        },
        {
          screen: 'app',
          selector: '#demo-start-btn',
          title: 'Mulai Ambil Foto',
          desc: 'Setelah memilih format di kiri, klik tombol <b>Mulai Ambil Foto</b> untuk lanjut memilih template dan membuka kamera.',
          tip: 'Preview format yang aktif tampil tepat di atas tombol ini.'
        },
        {
          screen: 'app',
          selector: '#demo-menu-btn',
          title: 'Menu Navigasi Lengkap',
          desc: 'Klik tombol <b>Menu</b> di pojok kiri atas untuk berpindah ke Galeri, Event, Admin, Analytics, dan pengaturan akun.',
          tip: 'Kita lanjut lihat tampilan Admin & Template Manager.'
        },
        {
          screen: 'admin-template',
          selector: '#demo-upload-area',
          title: 'Upload Template Custom',
          desc: 'Di <b>Template Manager</b>, klik kotak upload ini untuk mengunggah desain frame PNG milikmu sendiri, lalu atur slot fotonya.',
          tip: 'Gunakan PNG transparan beresolusi tinggi agar hasil cetak tajam.'
        },
        {
          screen: 'result',
          selector: '#demo-result-qr-btn',
          title: 'Buka QR Code Setelah Selesai Foto',
          desc: 'Begitu sesi foto &amp; filter selesai, di halaman Hasil tombol <b>Tampilkan QR Code</b> langsung aktif — tamu bisa langsung scan QR untuk mengunduh foto HD, foto satuan, GIF &amp; Live Strip ke HP.',
          tip: 'Kalau tamu lupa scan, QR Code tetap bisa dibuka ulang kapan saja dari Galeri.'
        },
        {
          screen: 'gallery',
          selector: '#demo-tab-print',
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
      realUrl: '/app',
      steps: [
        {
          screen: 'app',
          selector: '#demo-strip-card',
          title: '1. Pilih Photostrip',
          desc: 'Pilih <b>Photostrip</b> untuk format strip 5×15 cm (bisa dicetak 1 strip atau 2 strip sekaligus).',
          tip: 'Tap kartu untuk melihat preview ukurannya di panel kanan.'
        },
        {
          screen: 'app',
          selector: '#demo-box-card',
          title: '2. Atau Pilih Photobox',
          desc: 'Pilih <b>Photobox</b> untuk layout penuh 10×15 cm yang langsung siap cetak.',
          tip: 'Format bisa diganti kapan saja sebelum mulai foto.'
        },
        {
          screen: 'app',
          selector: '#demo-preview-card',
          title: '3. Cek Preview & Mulai',
          desc: 'Panel kanan menampilkan preview layout yang dipilih. Klik tombol <b>Mulai Ambil Foto</b> di bawahnya untuk masuk ke pemilihan template & kamera.',
          tip: 'Di kamera, ikuti hitung mundur lalu atur filter sebelum masuk halaman Hasil.'
        },
        {
          screen: 'result',
          selector: '#demo-result-qr-btn',
          title: '4. Buka QR Code Setelah Foto',
          desc: 'Setelah selesai foto dan filter, langsung klik tombol <b>Tampilkan QR Code</b> di halaman Hasil agar tamu bisa scan dan simpan foto HD, foto satuan, GIF &amp; Live Strip langsung ke HP mereka.',
          tip: 'Kamu juga bisa langsung cetak 1/2 strip atau buka ulang QR dari Galeri kapan saja.'
        }
      ]
    },
    setup: {
      icon: ICON_SETUP,
      title: 'Setup Awal Owner',
      desc: 'Atur nama booth, logo, tema warna aplikasi, dan upload template pertama kamu.',
      realUrl: '/admin',
      steps: [
        {
          screen: 'admin-profile',
          selector: '#demo-admin-nav-profile',
          title: 'Buka Profil Photobooth',
          desc: 'Di bagian <b>Profil Photobooth</b>, lengkapi nama booth, nomor WhatsApp, dan upload logo brand kamu.',
          tip: 'Logo yang diupload otomatis tampil di header aplikasi.'
        },
        {
          screen: 'admin-profile',
          selector: '#demo-theme-picker',
          title: 'Pilih Tema Warna Aplikasi',
          desc: 'Pilih warna tema favoritmu di sini (Pink, Biru, Teal, Hijau, Ungu, Emas, dll.) agar tampilan booth sesuai identitas brand.',
          tip: 'Tema otomatis tersimpan ke akun dan berlaku di semua perangkat.'
        },
        {
          screen: 'admin-template',
          selector: '#demo-upload-area',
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
      realUrl: '/admin#template-manager',
      steps: [
        {
          screen: 'admin-template',
          selector: '#demo-admin-nav-template',
          title: 'Menu Template Manager',
          desc: 'Semua pengelolaan frame custom berada di tab <b>Template Manager</b> ini (tersedia di paket Pro).',
          tip: 'Kamu bisa upload template Photostrip maupun Photobox.'
        },
        {
          screen: 'admin-template',
          selector: '#demo-upload-area',
          title: 'Upload Gambar Frame',
          desc: 'Klik kotak ini untuk memilih file PNG transparan template. Setelah terunggah, atur posisi slot foto, teks, dan kategori.',
          tip: 'Disarankan PNG transparan supaya foto terlihat rapi di belakang frame.'
        },
        {
          screen: 'admin-template',
          selector: '#demo-template-list',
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
      realUrl: '/event',
      steps: [
        {
          screen: 'event',
          selector: '#demo-event-name',
          title: 'Isi Nama Event',
          desc: 'Ketik nama acara di kolom ini, misalnya <b>Wedding Amel &amp; Raka</b> atau <b>Birthday Party</b>.',
          tip: 'Nama event juga tercatat di Analytics agar mudah dipantau.'
        },
        {
          screen: 'event',
          selector: '#demo-welcome-upload',
          title: 'Upload Welcome Screen',
          desc: 'Klik kotak ini untuk menambahkan gambar <b>Welcome Screen</b> (opsional) yang tampil sebelum tamu mulai foto.',
          tip: 'PNG transparan juga bisa dipakai sebagai overlay kamera.'
        },
        {
          screen: 'event',
          selector: '#demo-event-templates',
          title: 'Pilih Template Khusus Event',
          desc: 'Centang hanya template yang boleh tampil di acara ini agar tamu tidak memilih template lain.',
          tip: 'Gunakan kolom pencarian jika template kamu banyak.'
        },
        {
          screen: 'event',
          selector: '#demo-event-list',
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
      realUrl: '/gallery',
      steps: [
        {
          screen: 'gallery',
          selector: '#demo-prod-filter',
          title: 'Filter Jenis Produk',
          desc: 'Gunakan tab <b>Semua, Photostrip, dan Photobox</b> agar hasil foto tidak tercampur saat dicari atau dicetak.',
          tip: 'Tersedia juga filter tanggal di sebelahnya.'
        },
        {
          screen: 'gallery',
          selector: '#demo-tab-print',
          title: 'Mode Cetak Ulang (Print)',
          desc: 'Klik tab <b>Print</b> untuk memilih foto yang ingin dicetak ulang langsung dari galeri.',
          tip: 'Photostrip bisa digabung 2 strip berdampingan; Photobox cukup pilih 1 file.'
        },
        {
          screen: 'gallery',
          selector: '#demo-tab-delete',
          title: 'Mode Hapus Sesi',
          desc: 'Klik tab <b>Hapus</b> jika ingin membersihkan sesi foto tertentu secara permanen dari server.',
          tip: 'Foto hasil juga dibersihkan otomatis sesuai masa retensi 14 hari.'
        },
        {
          screen: 'gallery',
          selector: '#demo-sessions-grid',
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
      realUrl: '/analytics',
      steps: [
        {
          screen: 'content',
          selector: '#demo-consent-toggle',
          title: 'Aktifkan Consent Repost',
          desc: 'Ubah status ini menjadi <b>Aktif</b> jika ingin menampilkan popup izin repost &amp; tag media sosial sebelum tamu download foto.',
          tip: 'Izin bersifat sukarela — tamu tetap bisa download walau memilih lewati.'
        },
        {
          screen: 'content',
          selector: '#demo-consent-brand',
          title: 'Atur Akun Brand',
          desc: 'Isi username Instagram &amp; TikTok brand kamu agar tampil di pesan consent halaman download tamu.',
          tip: 'Data persetujuan & username pelanggan otomatis masuk ke tabel monitoring di bawah.'
        },
        {
          screen: 'analytics',
          selector: '#demo-analytics-range',
          title: 'Filter Periode Analytics',
          desc: 'Pilih rentang waktu (7 hari, 30 hari, atau tanggal custom) serta filter per event untuk melihat performa booth.',
          tip: 'Data diperbarui otomatis setiap ada sesi foto baru.'
        },
        {
          screen: 'analytics',
          selector: '#demo-analytics-chart',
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
      realUrl: '/gallery',
      steps: [
        {
          screen: 'result',
          selector: '#demo-result-qr-btn',
          title: 'Tombol Scan QR di Halaman Hasil',
          desc: 'Begitu sesi foto selesai (akun <b>Pro</b>), tombol <b>Scan QR Code</b> otomatis aktif di halaman Hasil. Tamu tinggal scan untuk unduh foto HD, foto satuan, GIF &amp; Live Strip.',
          tip: 'Link download QR aktif selama 14 hari sebelum dibersihkan otomatis.'
        },
        {
          screen: 'gallery',
          selector: '#demo-qr-modal-box',
          title: 'Buka Ulang QR dari Galeri',
          desc: 'Kalau tamu lupa scan di booth, buka <b>Galeri → tab Lihat</b> lalu klik kartu foto sesinya — QR Code bisa ditampilkan ulang kapan saja!',
          tip: 'Di modal detail sesi juga tersedia tombol Download dan Copy Link.'
        },
        {
          screen: 'admin-profile',
          selector: '#demo-autodl-toggle',
          title: 'Opsi Auto-Download saat Scan QR',
          desc: 'Aktifkan toggle <b>Auto-Download</b> di Profil Photobooth jika ingin semua file foto otomatis terunduh begitu tamu membuka link QR di HP.',
          tip: 'Jangan lupa klik Simpan Profil setelah mengubah pengaturan ini.'
        },
        {
          screen: 'content',
          selector: '#demo-consent-toggle',
          title: 'Popup Izin Repost di Halaman QR',
          desc: 'Jika <b>Content Sharing</b> diaktifkan, tamu akan melihat popup izin repost &amp; kolom username IG/TikTok sebelum download — tetap opsional dan tidak menghambat download.',
          tip: 'Cocok untuk mengumpulkan izin konten promosi brand booth kamu.'
        }
      ]
    },
    printGuide: {
      icon: ICON_PRINT,
      title: 'Cetak 1/2 Strip (Laptop & iPad)',
      desc: 'Panduan cetak ukuran 10×15 cm di laptop maupun iPad + printer Epson non-AirPrint.',
      realUrl: '/app',
      steps: [
        {
          screen: 'result',
          selector: '#demo-result-print-box',
          title: 'Cetak 1 Strip / 2 Strip (Laptop & AirPrint)',
          desc: 'Di halaman Hasil, pilih <b>1 Strip</b> atau <b>2 Strip</b> (2 strip berdampingan dalam 1 lembar 10×15 cm), lalu klik <b>Cetak Sekarang</b>.',
          tip: 'Cocok untuk Laptop Windows/Mac dan printer yang support Apple AirPrint (misal Canon SELPHY CP1500).'
        },
        {
          screen: 'result',
          selector: '#demo-result-share-box',
          title: 'Cetak di iPad + Printer Epson (L8050 / L3250)',
          desc: 'Untuk printer Epson yang <b>tidak support AirPrint</b>, di kotak <b>Share / Bagikan</b> pilih <b>2 Strip → Share Sekarang</b>, lalu kirim langsung ke <b>Epson Smart Panel</b> atau <b>Simpan Gambar</b>!',
          tip: 'File yang tersimpan otomatis sudah 2 strip ukuran 10×15 cm siap cetak di Epson Smart Panel.'
        },
        {
          screen: 'app',
          selector: '#demo-box-card',
          title: 'Format Photobox (10×15 cm)',
          desc: 'Untuk <b>Photobox</b>, hasilnya sudah ukuran penuh 10×15 cm sehingga cukup cetak 1 file saja tanpa perlu digandakan 2 strip.',
          tip: 'Atur scale 100% dan margin 0 (borderless) di pengaturan printer.'
        },
        {
          screen: 'gallery',
          selector: '#demo-tab-print',
          title: 'Cetak Ulang dari Galeri',
          desc: 'Buka tab <b>Print</b> di Galeri untuk mencetak ulang sesi lama. Untuk Photostrip kamu bisa menggabungkan 2 sesi strip berbeda dalam 1 lembar 10×15 cm.',
          tip: 'Gunakan filter Photostrip / Photobox di sampingnya agar tidak tertukar.'
        }
      ]
    }
  };

  function navigateTop(url) {
    try {
      if (window.top && window.top !== window) {
        window.top.location.href = url;
        return;
      }
    } catch (_) {}
    window.location.href = url;
  }

  function start(key, stepIdx) {
    if (!TOURS[key]) return;
    var idx = Math.max(0, Number(stepIdx) || 0);
    // Hapus state lama jika ada supaya tidak pernah mengganggu halaman asli
    try { sessionStorage.removeItem('lux_active_tour'); } catch (_) {}
    navigateTop('/tutorial-demo?tour=' + encodeURIComponent(key) + '&step=' + idx);
  }

  window.LUX_TOURS = TOURS;
  window.LuxTour = {
    tours: TOURS,
    start: start,
    stop: function () {
      try { sessionStorage.removeItem('lux_active_tour'); } catch (_) {}
    }
  };
})();
