# Pertanyaan umum

### Apakah harus bayar hosting?
Tidak harus. GitHub Pages, Netlify, dan Vercel punya paket gratis yang cukup untuk toko kecil-menengah.

### Apakah tampilan bawaan saya hilang?
Tidak. Tema bawaan tetap ada dan bisa dipakai lagi dengan satu klik di kartu **Tampilan toko**.

### Bisakah saya mengubah harga dari website?
Tidak. Harga hanya diatur di panel (Produk & harga). Website hanya menampilkan harga dari server, sehingga tidak bisa
diakali dari browser.

### Apakah pelanggan lama harus daftar ulang?
Tidak. Akun pelanggan sama dengan akun di tema bawaan. Mereka cukup masuk dengan email dan sandi yang sama.

### Bisakah memakai nama BangunWeb di website saya?
Tidak perlu. Website untuk pelanggan tidak menampilkan nama BangunWeb sama sekali. Yang tampil adalah nama dan logo toko Anda.

### Bagaimana dengan pembaruan template?
Tergantung cara website Anda dibuat:

- **Repo GitHub** (hasil Deploy ke Vercel/Netlify, atau CLI yang Anda unggah ke GitHub): pembaruan datang sebagai
  **Pull Request** otomatis setiap minggu, **sesudah** Anda mengizinkannya sekali di repo: **Settings → Actions → General →
  Workflow permissions → Read and write** dan centang **Allow GitHub Actions to create and approve pull requests**.
  Sebelum diizinkan, yang dibuat hanya *issue* berisi langkah manual. Bagian tampilan Anda tidak ditimpa.
- **ZIP / cPanel / Netlify Drop** (tanpa repo): tidak ada pembaruan otomatis. Unduh ZIP terbaru dari panel, lalu ganti
  **hanya folder `inti/`** di hosting. Folder `tema/`, halaman, dan `config.js` Anda tetap.

Rinciannya di [Pembaruan template](/profesional/pembaruan-template). Panel menandai **Ada versi baru** di kartu
**Versi template**.

### Bisakah website sendiri menjual VPS, domain, hosting, dan AI Studio?
Bisa. Nyalakan di panel → **Layanan & Studio**; template v1.2 ke atas menampilkan menu **Layanan** otomatis. Lihat
[Aktifkan Website sendiri](./aktifkan-website-sendiri#menjual-vps-domain-hosting-dan-ai-studio).

### Apakah aman menaruh kunci publik di website?
Ya. Kunci publik hanya berfungsi dari alamat website yang Anda daftarkan. Jangan menaruh kunci **rahasia** (`sk_live_…`).

### Toko saya memakai alamat gratis `namatoko.bangunweb.com`. Bisa?
Bisa. Website sendiri mendukung semua jenis toko, baik subdomain gratis maupun domain sendiri. Menu **Saluran →
Website sendiri** sudah tersedia di panel semua mitra.

### Toko saya memakai domain sendiri. Bisakah website baru memakai domain itu?
Tidak. Domain toko (dan `www.`-nya) tetap menjadi alamat API, pembayaran, login Google, dan gerbang AI, jadi jangan
mengubah DNS-nya. Website Anda memakai alamat lain, misalnya `tokoanda.vercel.app`, domain lain, atau subdomain seperti
`web.tokoanda.com`. Pengunjung domain toko tetap otomatis dialihkan ke website Anda.
Lihat [Toko dengan domain sendiri](./domain-sendiri).
