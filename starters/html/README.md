# Website toko AI — template HTML tanpa build

Template resmi [Mitra Kit](https://github.com/Bangunweb/mitra-kit) untuk website toko AI yang tersambung ke akun mitra:
harga, saldo, pembayaran QRIS, dan gerbang AI tetap diproses server toko.

**[Unduh ZIP](https://github.com/Bangunweb/toko-html/releases/latest/download/toko-html.zip)** ·
[Coba demo](https://bangunweb.github.io/mitra-kit/demo/) ·
[Panduan pemula (tanpa koding)](https://bangunweb.github.io/mitra-kit/pemula/cara-tercepat-zip) ·
[Dokumentasi](https://bangunweb.github.io/mitra-kit/)

<a href="https://bangunweb.github.io/mitra-kit/demo/"><img src="https://raw.githubusercontent.com/Bangunweb/mitra-kit/main/docs/public/gambar/hero.png" alt="Contoh website toko dari template ini di komputer dan HP" width="760"></a>

Paling mudah: unduh ZIP dari panel mitra (**Saluran → Website sendiri → Unduh ZIP siap pakai**), karena kunci toko Anda
sudah terisi. ZIP dari tautan di atas masih kosong (mode contoh) sampai `config.js` diisi.

## Mulai

1. Isi `config.js` dengan **Alamat API** dan **Kunci publik** dari panel (Saluran → Website sendiri), atau biarkan kosong
   untuk mode contoh. ZIP dari tombol **Unduh ZIP siap pakai** di panel sudah terisi.
2. Unggah semua berkas ke hosting (cPanel, Netlify Drop, GitHub Pages, Cloudflare Pages). Berfungsi juga di subfolder.
3. Daftarkan alamat website di panel: **Alamat website yang diizinkan**.

Mencoba di komputer: `npx serve -l 4173 .` lalu buka http://localhost:4173 (jangan buka `index.html` langsung dari disk).

## Ubah tampilan

| Folder | Isi |
|---|---|
| `tema/` | **milik Anda**: `gaya.css` (warna, huruf, komponen), `teks.js` (semua tulisan), `ikon.js`, `tema.js` (kait tambahan) |
| `*/index.html` | cangkang halaman (judul tab, huruf, urutan skrip) |
| `inti/` | logika, **jangan diedit**: diperbarui otomatis lewat PR "Perbarui template" |

SDK dimuat dari jsDelivr dengan versi persis + `integrity` (SRI) yang sama dengan salinan lokal `inti/vendor/toko.global.js`;
bila CDN gagal, isinya berbeda, atau lebih dari 4 detik, salinan lokal dipakai. CDN yang lambat tidak menahan halaman.
Tanpa CDN pihak ketiga: tambahkan `data-sdk="lokal"` pada tag `<html>` (ZIP dan repo template sudah memakainya selama
paket SDK belum terbit di npm).

Judul tab dan pratinjau tautan (WhatsApp, Telegram, Facebook) dibaca dari `<title>` dan `<meta>` di `index.html`, sebelum
JavaScript berjalan. Isi nama toko di sana agar tautan yang dibagikan tidak tampil sebagai "Toko"
([caranya](https://bangunweb.github.io/mitra-kit/pemula/ganti-tampilan#judul-dan-pratinjau-tautan)).

Panduan: [Cara tercepat](https://bangunweb.github.io/mitra-kit/pemula/cara-tercepat-zip) ·
[Ganti tampilan](https://bangunweb.github.io/mitra-kit/pemula/ganti-tampilan) · aturan agen AI di [AGENTS.md](./AGENTS.md).

Lisensi MIT.
