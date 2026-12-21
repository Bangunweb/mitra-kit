# Tampilan v1.1 "Etalase"

Mitra Kit v1.1 (21 Desember 2026) merombak tampilan kedua starter: katalog model dulu, harga jelas, logo pembuat model,
dan dasbor bersidebar. Halaman ini menjelaskan isi, alamat halaman, cara mengatur tampilan, dan cara memperbarui situs lama.

## Halaman

| Halaman | HTML | Next.js | Isi |
|---|---|---|---|
| Beranda | `/` | `/` | Cari model, harga mulai per jenis, kisi penyedia berlogo, etalase per jenis, kode multi-endpoint, tabel paket + nominal bebas + kupon, kalkulator biaya, FAQ |
| Model | `/model/` | `/model` | Tab jenis, saring penyedia/harga/akses, cari, urut, 20 per halaman. Parameter: `?jenis=` `?penyedia=` `?q=` `?urut=` |
| Detail model | `/model/?id=<id>` | `/model/<id>` (juga menerima `?id=`) | Spesifikasi, cara kerja, parameter, contoh kode, jumlah per paket, model mirip |
| Panduan | `/panduan/` | `/panduan` | Base URL, kunci, contoh kode chat/gambar/musik/video/suara, streaming, kode galat |
| Harga | `/harga/` | `/harga` | Tabel paket dengan bonus saldo, harga mulai per jenis |
| Dasbor | `/dasbor/…` | `/dasbor/…` | Sidebar bergrup (Ringkasan, Playground, Kunci API, Pemakaian, Panduan, Isi saldo, Riwayat, Tagihan, Profil & sandi); di HP navigasi bawah 5 tab + menu laci |

Detail model HTML memakai `?id=` supaya jalan di hosting statis tanpa aturan rewrite (cPanel, GitHub Pages, Netlify,
Vercel). Alamat gaya Next `/model/<id>` yang dibuka di situs HTML dialihkan otomatis oleh `404.html`.

## Data yang dipakai

Semua angka dari [Storefront API](./api-referensi): `provider`, `logo`, `media`, harga gambar per gambar, dan `rupiah`
per hari/per model di pemakaian adalah tambahan API v1.1. Situs tetap jalan dengan server lama: penyedia ditebak dari nama
model, logo diganti kotak huruf, grafik pemakaian memakai token.

Bonus paket (`saldo diterima ÷ harga − 1`), kalkulator, dan "jumlah video per paket" hanya **perkiraan tampilan**; harga yang
ditagih tetap dihitung server.

## Mengatur tampilan

| Berkas | Milik | Isi |
|---|---|---|
| `inti/dasar.css` · `src/inti/dasar.css` | template | Gaya lengkap. Ikut pembaruan otomatis |
| `inti/font/` · `src/inti/font/` | template | Plus Jakarta Sans + JetBrains Mono (SIL OFL), tanpa Google Fonts |
| `tema/gaya.css` · `src/tema/gaya.css` | Anda | Token yang menimpa gaya dasar + aturan Anda sendiri |
| `tema/teks.js` · `src/tema/teks.ts` | Anda | Semua teks. Kunci baru v1.1 bertanda `// v1.1` |

Warna merek diambil dari panel toko (`--warna-merek`); turunan terang/gelap dihitung dengan `color-mix`. Warna merek yang
sangat terang (kuning) otomatis memakai teks tombol gelap dan aksen teks yang digelapkan.

## Memperbarui situs lama (v1.0.x)

### HTML

PR pembaruan otomatis hanya mengganti `inti/**`. Itu sudah cukup untuk tampilan baru:

- `inti/muat.js` memasang `inti/dasar.css` sendiri. `tema/gaya.css` lama (gaya penuh v1.0, tanpa baris `--kit-gaya: 2`)
  **dimatikan otomatis** karena markupnya sudah berbeda. Ingin tetap memuatnya? Tambahkan `<html data-gaya-lama="pakai">`.
- Ikon dan teks baru punya bawaan di inti (`inti/ikon-bawaan.js`, `inti/teks-bawaan.js`); teks yang sudah Anda ubah tetap dipakai.
- Detail model memakai halaman `model/` yang sudah ada. Halaman Panduan tampil lewat `404.html` di hosting yang
  memakainya (GitHub Pages, Netlify, Vercel, Cloudflare Pages).

Agar rapi sepenuhnya, salin juga dari [toko-html v1.1.0](https://github.com/Bangunweb/toko-html/releases/tag/v1.1.0):

1. folder `panduan/` (halaman Panduan di semua hosting, termasuk cPanel),
2. semua `*/index.html` dan `404.html` (memuat `inti/dasar.css` sebelum tema, tanpa Google Fonts),
3. `tema/gaya.css` baru, lalu pindahkan ubahan warna/huruf lama Anda ke blok `:root` di sana,
4. `tema/ikon.js` dan `tema/teks.js` bila ingin mengubah ikon/teks baru (tidak wajib).

### Next.js

PR otomatis mengganti `src/inti/**` saja. Halaman Next ada di `src/tema` dan `src/app` (milik Anda), jadi **situs Next
lama tetap memakai tampilan v1.0** sampai Anda menyalin berkas tampilan baru. Tidak ada yang rusak.

Untuk tampilan v1.1, salin dari [toko-next v1.1.0](https://github.com/Bangunweb/toko-next/releases/tag/v1.1.0):
`src/app/**` (rute baru `model/[id]`, `panduan`, `dasbor/tagihan/page.tsx`, `dasbor/not-found.tsx`,
`dasbor/[...lain]`; diubah `layout.tsx`, `dasbor/layout.tsx`, `harga/page.tsx`, `sitemap.ts`) dan `src/tema/**` (baru
`Etalase.tsx`, `Kerangka.tsx`, `KerangkaDasbor.tsx`, `halaman/DetailModel.tsx`, `halaman/Panduan.tsx`,
`halaman/dasbor/DaftarTagihan.tsx`), lalu hapus `src/tema/tokens.css`. Pindahkan ubahan warna Anda ke `src/tema/gaya.css`.

## Keamanan

Teks dari server selalu dipasang sebagai teks (bukan HTML). Logo hanya dimuat dari `https://` atau alamat relatif.
Tautan kontak toko hanya `http(s)`, `mailto:`, dan `tg:`.
