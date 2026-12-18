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

## Huruf

Template memakai **Plus Jakarta Sans** (teks) dan **Newsreader** (judul). Ganti di `--font-ui` dan `--font-judul`.

## Ingin lebih dari itu?

Gunakan bantuan AI: lihat **[Ubah pakai AI](./pakai-ai)**.
