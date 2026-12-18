# Cara tercepat: unduh ZIP

Cara ini **tanpa koding dan tanpa mengetik kunci**. ZIP dari panel sudah berisi alamat API dan kunci publik toko Anda.

## 1. Unduh ZIP dari panel

Buka panel mitra → **Saluran** → **Website sendiri** → kartu **Mulai dalam 3 langkah** → **HTML polos** → tombol **Unduh ZIP siap pakai**.

::: tip Letak menu
Menu **Website sendiri** tersedia untuk semua mitra, di sub-tab **Saluran** (bukan di Beranda panel).
:::

<div class="video-tutorial">
<video controls preload="none" playsinline poster="https://bangunweb.com/video/mitra-website-sendiri-v1.jpg" src="https://bangunweb.com/video/mitra-website-sendiri-v1.mp4" aria-label="Video tutorial Website sendiri"></video>
</div>

Seluruh langkah halaman ini dalam video 1,5 menit. Tidak bisa diputar? Buka [halaman videonya](https://bangunweb.com/video/mitra-website-sendiri?dari=docs-mitra-kit).

![Kartu Mulai dalam 3 langkah](/gambar/panel-langkah.png)

Isi ZIP adalah folder `toko-html` berisi halaman-halaman website. Satu-satunya berkas pengaturan, `config.js`, sudah terisi:

```js
window.TOKO_CONFIG = {
  "apiUrl": "https://namatoko.bangunweb.com",
  "publishableKey": "pk_live_…"
};
```

::: info Kunci publik aman di website
Kunci `pk_live_…` memang dibuat untuk dipasang di website. Ia hanya berfungsi dari alamat website yang Anda daftarkan
(langkah 3). Yang **tidak boleh** dipasang di website adalah kunci rahasia `sk_live_…`.
:::

::: warning Jangan buka index.html langsung dari komputer
Klik dua kali `index.html` sesudah ekstrak **tidak** akan menampilkan toko (alamat diawali `file://`, website belum bisa
tersambung). Unggah dulu ke hosting seperti langkah 2, lalu buka lewat alamat websitenya.
:::

## 2. Unggah ke hosting

Pilih salah satu. Semua isi folder `toko-html` (bukan foldernya) diunggah ke folder utama website.

### cPanel / hosting biasa
1. Buka **File Manager** → masuk folder `public_html` (atau folder domain/subdomain Anda).
2. Klik **Upload** → pilih ZIP → setelah selesai, klik kanan ZIP → **Extract**.
3. Pindahkan isi folder `toko-html` ke `public_html` bila perlu, lalu hapus ZIP-nya.

### Netlify Drop (gratis, perlu akun Netlify)
1. **Masuk atau daftar dulu** di [app.netlify.com](https://app.netlify.com) (gratis, bisa pakai akun Google/GitHub).
2. Buka [app.netlify.com/drop](https://app.netlify.com/drop).
3. Ekstrak ZIP di komputer, lalu seret **folder** `toko-html` ke halaman itu.
4. Netlify memberi alamat seperti `https://nama-acak.netlify.app`. Ganti namanya di **Site configuration** bila mau.
5. Buka alamat itu di jendela penyamaran (incognito). Harus langsung tampil toko Anda, bukan halaman kata sandi Netlify.

::: warning Sudah terlanjur menyeret folder tanpa masuk akun?
Situs yang diunggah tanpa akun **dikunci kata sandi sementara** oleh Netlify sampai Anda mengklaimnya, jadi pengunjung
hanya melihat halaman kata sandi. Tekan tombol **Claim** di halaman hasil unggah lalu masuk/daftar. Bila sesudah itu situs
masih privat, ubah aksesnya menjadi publik di pengaturan proyek Netlify (bagian akses/visibilitas).
:::

### GitHub Pages
1. Buat repositori baru di GitHub, unggah isi folder `toko-html` (tombol **Add file → Upload files**).
2. **Settings → Pages → Branch: main / root → Save**.
3. Alamat website: `https://namaanda.github.io/nama-repo/`. Semua halaman berfungsi di subfolder.

## 3. Daftarkan alamat website

Website baru bisa memakai kunci toko sesudah alamatnya didaftarkan. Lanjut ke **[Daftarkan alamat website](./daftarkan-alamat)**.

Sebelum alamat didaftarkan, website menampilkan pita merah **"Toko sedang disiapkan. Silakan coba lagi beberapa saat lagi."**
dan belum memakai nama serta logo toko Anda. Itu wajar. Untuk melihat petunjuk lengkap, buka alamat website dengan `?debug`
di belakangnya (contoh `https://nama-acak.netlify.app/?debug`).

## Hasilnya

<div class="berdampingan">

![Beranda di komputer](/gambar/nyata-beranda-pc.png)

<div class="gambar-hp">

![Beranda di HP](/gambar/nyata-beranda-hp.png)

</div>
</div>

Mau mencoba dulu tanpa kunci? Kosongkan `apiUrl` dan `publishableKey` di `config.js`: website berjalan dalam
**mode contoh** (data contoh, tidak tersambung ke toko mana pun).
