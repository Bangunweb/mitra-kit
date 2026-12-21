# create-bangunweb-toko

## 1.0.4

### Patch Changes

- Daftar model menampilkan musik, video, dan suara dengan harga per satuan

## 1.0.3

### Patch Changes

- Pita merah saat alamat website belum didaftarkan kini jelas untuk pemilik toko: "Website ini belum tersambung ke toko" beserta alamat persis yang harus didaftarkan dan letaknya di panel (sebelumnya hanya "Toko sedang disiapkan"; petunjuk lengkap hanya tampil di localhost atau dengan ?debug). Panduan Deploy ke Vercel: cara memperbaiki isian yang salah, arti tiap pesan, dan DEPLOYMENT_NOT_FOUND.

## 1.0.2

### Patch Changes

- Paket terbit di npm: starter HTML kembali memuat SDK dari jsDelivr (cadangan salinan lokal tetap), template Next.js bergantung ke `@bangunweb/toko` dari npm, dokumentasi tanpa kotak "npm belum terbit".

## 1.0.1

### Patch Changes

- Perbaikan sesudah rilis pertama. SDK: GET diulang sekali saat timeout/jaringan putus (POST tidak pernah), `apiUrl`
  berakhiran `/v1` dinormalkan, Node 18 ditolak dengan galat jelas `not_supported` (butuh Node 20+). Starter: daftar akun
  diulang otomatis bila jawaban hilang, bilah Bayar lengket di HP, merek toko tetap tampil saat server lambat (tombol
  "Coba lagi"), tagihan menampilkan tanggal, daftar model dipotong 30 baris, pesan galat Daftar lebih jelas. ZIP HTML
  memakai SDK salinan lokal selama paket npm belum terbit (tanpa galat 404 CDN). Docs: status npm, sumber IP klien yang
  aman, pratinjau tautan, logo baru.
