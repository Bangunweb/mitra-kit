# Ganti warna, logo, dan teks

Template dibagi dua bagian:

| Folder | Milik | Boleh diubah? |
|---|---|---|
| `tema/` (HTML) atau `src/tema/` (Next.js) | **Anda** | Ya, bebas. Tidak pernah ditimpa pembaruan. |
| `inti/` (HTML) atau `src/inti/` (Next.js) | template | Jangan. Diperbarui otomatis (lihat [pembaruan template](/profesional/pembaruan-template)). |

## Warna dan logo

Warna utama dan logo **diambil otomatis dari panel** (menu Tampilan toko Anda). Ganti di sana, website ikut berubah.

Ingin warna lain khusus website? Buka `tema/gaya.css` (HTML) atau `src/tema/tokens.css` (Next.js), bagian paling atas:

```css
:root {
  --latar: #f5f6f8;   /* warna latar halaman */
  --kartu: #ffffff;   /* warna kartu */
  --tinta: #0e1726;   /* warna teks utama */
  --radius: 12px;     /* kelengkungan sudut kartu */
}
```

Mode gelap mengikuti pengaturan HP/komputer pengunjung (blok `@media (prefers-color-scheme: dark)` di berkas yang sama).

## Teks

Semua tulisan yang dilihat pelanggan ada di **satu berkas**: `tema/teks.js` (HTML) atau `src/tema/teks.ts` (Next.js).

```js
beranda: {
  mulai: 'Mulai sekarang',          // ← ganti jadi 'Coba gratis'
  lihat_harga: 'Lihat harga',
  faq: [
    { t: 'Apakah saldo bisa hangus?', j: 'Tidak. Saldo tetap tersimpan sampai habis dipakai.' },
  ],
},
```

Ubah teks di antara tanda kutip saja. Bagian `{toko}` atau `{nama}` diganti otomatis (nama toko, nama pelanggan).

Judul besar dan deskripsi di beranda diambil dari **tagline** dan **deskripsi** toko di panel.

## Judul dan pratinjau tautan

Saat tautan website dibagikan di WhatsApp, Telegram, atau Facebook, yang tampil adalah judul, deskripsi, dan gambar dari
kepala halaman. Aplikasi itu **tidak menjalankan JavaScript**, jadi nama toko yang dipasang otomatis tidak terbaca.

- **Next.js**: sudah otomatis (judul, deskripsi, dan Open Graph dibuat di server dari data toko).
- **HTML polos**: buka `index.html` (beranda) dan ganti bagian atasnya, contohnya:

```html
<title>Nama Toko Anda · Tagline singkat</title>
<meta name="description" content="Satu kalimat tentang toko Anda.">
<meta property="og:title" content="Nama Toko Anda">
<meta property="og:description" content="Satu kalimat tentang toko Anda.">
<meta property="og:image" content="https://alamat-website-anda.com/gambar-pratinjau.png">
```

Gambar pratinjau sebaiknya 1200×630 piksel dan diunggah bersama website. Lakukan hal yang sama di `harga/index.html`
bila halaman harga sering dibagikan.

## Huruf

Template memakai **Plus Jakarta Sans** (teks) dan **Newsreader** (judul). Ganti di `--font-ui` dan `--font-judul`.

## Ingin lebih dari itu?

Gunakan bantuan AI: lihat **[Ubah pakai AI](./pakai-ai)**.
