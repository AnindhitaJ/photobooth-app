# LUX Photobooth — Design Guide

Panduan desain UI standar untuk seluruh halaman aplikasi **LUX Photobooth**, mengacu pada tampilan dashboard [app.html](./app.html) dan sistem tema dinamis [ui-theme.js](./ui-theme.js).

---

## 1. Prinsip Utama

1. **Tema Dinamis (`ui-theme.js`)**: Semua halaman **wajib** memuat `<script src="/ui-theme.js"></script>` di `<head>` dan menggunakan palet warna dasar pink/navy/gold pada CSS variables agar hue-shifting tema per akun (Ocean Blue, Teal, Green, Lavender, dll.) bekerja otomatis.
2. **Layout Bersih & Terstruktur**: Gunakan kartu putih berbingkai tipis di atas latar lembut dengan pola titik halus, hirarki visual jelas, dan whitespace cukup.
3. **Tanpa Emoticon**: Seluruh ikon UI menggunakan **inline SVG 24×24** (`stroke="currentColor"`) agar seragam, tajam di semua perangkat, mengikuti warna tema, dan tetap tampil saat offline (PWA).
4. **Fungsionalitas Utuh**: Saat merapikan UI halaman lama, pertahankan seluruh `id`, atribut `data-auth-*`, `data-lux-permission`, dan handler JavaScript yang sudah ada.

---

## 2. Color Tokens (CSS Variables)

Gunakan blok `:root` standar berikut di setiap halaman:

```css
:root {
  --orange: #D84B7E;
  --pink: #D84B7E;      /* Warna aksen utama (otomatis bergeser mengikuti tema akun) */
  --yellow: #E5B842;    /* Warna aksen sekunder / highlight */
  --purple: #1D3557;    /* Warna gelap utama untuk gradient & teks kuat */
  --navy: #1D3557;
  --bg: #FFF8FC;        /* Latar halaman & permukaan sekunder */
  --soft: #FFF0F6;      /* Latar pill / state aktif lembut */
  --card: #ffffff;      /* Permukaan kartu utama */
  --border: #f5c6da;    /* Garis tepi standar */
  --border2: #fad0e4;   /* Garis tepi tombol sekunder */
  --text: #1D3557;      /* Teks utama (kontras 12.36:1 di #fff) */
  --text2: #54688A;     /* Teks sekunder / deskripsi (WCAG AA ~5.7:1 di #fff) */
}
```

### Aturan Warna
- **Latar halaman**: `background: var(--bg)` dengan dot pattern halus:
  ```css
  body::before {
    content: ''; position: fixed; inset: 0; z-index: -1;
    background-image: radial-gradient(circle, rgba(216,75,126,0.06) 1px, transparent 1px);
    background-size: 28px 28px;
  }
  ```
- **Badge status semantik** (tetap konsisten di semua tema):
  - **Pro / Sukses**: background `#d1fae5`, teks `#059669`
  - **Free / Info**: background `#e0f2fe`, teks `#0369a1`
  - **Nonaktif / Error**: background `#fee2e2`, teks `#dc2626`, border `#fca5a5`

---

## 3. Tipografi

Font stack standar (system UI, cepat & offline-friendly):
```css
font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
```

| Elemen | Ukuran | Ketebalan | Warna | Catatan |
| --- | --- | --- | --- | --- |
| Brand / Judul Halaman | `18px–22px` | `900` | `var(--text)` | `letter-spacing: -0.4px` |
| Judul Kartu Utama | `18px–19px` | `900` | `var(--text)` | `letter-spacing: -0.35px` |
| Judul Panel / Seksi | `16px` | `900` | `var(--text)` | `letter-spacing: -0.25px` |
| Judul Item / Fitur | `14px` | `900` | `var(--text)` | `line-height: 1.2` |
| Deskripsi / Subjudul | `12px–13px` | `600` | `var(--text2)` | `line-height: 1.35–1.45` |
| Label Seksi Uppercase | `11.5px` | `800` | `var(--text2)` | `text-transform: uppercase; letter-spacing: 0.9px` |
| Pill / Badge | `11px–12px` | `700–800` | `var(--pink)` | `border-radius: 8px` atau `999px` |

---

## 4. Sistem Layout & Breakpoints

### A. Sticky Topbar
- Full-width, `position: sticky; top: 0; z-index: 40`
- Latar `rgba(255, 255, 255, 0.94)` + `backdrop-filter: blur(10px)` + `border-bottom: 1.5px solid var(--border)`
- Kontainer isi `max-width: 1240px; margin: 0 auto`
- **Kiri**: Tombol navigasi (`☰ Menu` / tombol `← Kembali`), logo `36×36px` (`border-radius: 11px`), nama brand/halaman, dan badge status (`#planBadge`)
- **Kanan**: Pill info/filter cepat dan tombol aksi utama (`Logout` / aksi halaman)

### B. Kontainer Utama (2 Kolom + Sticky Sidebar)
- Lebar maksimum: `1240px`, padding `18px 20px 28px`
- Grid desktop: `grid-template-columns: minmax(0, 1.85fr) minmax(300px, 1fr); gap: 18px`
- **Kolom Kiri**: Area kerja utama (pilihan format/aksi cepat di atas, daftar konten/fitur di bawah)
- **Kolom Kanan**: `position: sticky; top: 74px` untuk pratinjau langsung, ringkasan, atau tombol CTA utama

### C. Responsive Breakpoints
| Breakpoint | Perilaku |
| --- | --- |
| `<= 1024px` (Tablet) | Grid 2 kolom menjadi 1 kolom; sidebar tidak lagi `sticky` |
| `<= 720px` (Mobile Landscape) | Padding dipadatkan (`14px`), badge dekoratif di topbar disembunyikan, grid fitur jadi 1 kolom |
| `<= 520px` (Mobile Portrait) | Baris kartu atas jadi 1 kolom penuh, aksi modal disusun vertikal full-width |

---

## 5. Spesifikasi Komponen

### Kartu / Panel (`.side-card`, `.modes-panel`)
- `background: var(--card)`
- `border: 1.5px solid var(--border)`
- `border-radius: 22px`
- `padding: 18px`
- `box-shadow: 0 4px 18px rgba(29,53,87,0.05)`

### Kartu Interaktif / Fitur Horizontal (`.feature-card`)
- Layout horizontal: kotak ikon `40×40px` (`border-radius: 12px`) di kiri + judul & deskripsi 1 baris di kanan
- Default: `background: var(--bg); border: 1.5px solid var(--border); border-radius: 16px; padding: 14px 15px`
- Hover: `transform: translateY(-2px); border-color: var(--pink); background: #fff; box-shadow: 0 8px 22px rgba(216,75,126,0.12)`

### Tombol
- **Primary CTA**:
  ```css
  background: linear-gradient(135deg, var(--pink), var(--purple));
  color: #fff; border: none; border-radius: 14px;
  padding: 13px 18px; font-size: 14.5px; font-weight: 800;
  box-shadow: 0 8px 22px rgba(216,75,126,0.32);
  ```
- **Secondary / Outline**:
  ```css
  background: #fff; color: var(--text);
  border: 1.5px solid var(--border2); border-radius: 12px;
  padding: 7px 14px; font-size: 13px; font-weight: 800;
  ```
- **Tombol Menu Gelap (Topbar)**:
  - `background: var(--navy); color: var(--yellow); border-radius: 12px; padding: 8px 15px; font-weight: 900`

### Modal / Overlay
- Overlay: `background: rgba(29,53,87,.55)` (atau `.46` + `backdrop-filter: blur(8px)`)
- Box: `background: #fff; border-radius: 24px–28px; padding: 22px–24px; box-shadow: 0 24px 60px rgba(29,53,87,.35)`

---

## 6. Standar Ikonografi

- Gunakan **inline SVG** bergaya Lucide:
  ```html
  <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    ...
  </svg>
  ```
- Utility class ukuran ikon:
  ```css
  .ico { width: 18px; height: 18px; display: inline-block; vertical-align: middle; flex: 0 0 auto; }
  .ico-sm { width: 15px; height: 15px; }
  .ico-lg { width: 22px; height: 22px; }
  .ico-xl { width: 28px; height: 28px; }
  .inline-ico { display: inline-flex; align-items: center; gap: 6px; }
  ```
- **Jangan** memakai emoji/emoticon di UI utama maupun dropdown/modal.

---

## 7. Checklist Saat Menyeragamkan Halaman Lain

- [ ] `<script src="/ui-theme.js"></script>` terpasang di `<head>`
- [ ] Semua warna memakai CSS variables (`--pink`, `--purple`, `--bg`, `--soft`, `--card`, `--border`, `--text`, `--text2`)
- [ ] Header memakai pola sticky `.topbar` (`max-width: 1240px`)
- [ ] Semua emoticon diganti dengan inline SVG `.ico`
- [ ] Seluruh `id`, `data-auth-*`, `data-lux-permission`, dan event handler JS existing tidak berubah
- [ ] Sudah lolos `npm run validate` dan `npm run test:e2e`
