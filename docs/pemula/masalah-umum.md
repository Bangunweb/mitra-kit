# Masalah umum

## Pesan merah "Alamat website ini belum didaftarkan di panel toko"

Kode galat: `origin_not_allowed`. Alamat website belum ada di daftar **Alamat website yang diizinkan**.

Petunjuk lengkap ini hanya tampil di komputer Anda (localhost) atau bila alamat diberi `?debug`
(contoh `https://toko-ai-anda.vercel.app/?debug`). Pengunjung biasa hanya melihat
"Toko sedang disiapkan. Silakan coba lagi beberapa saat lagi."

- Tambahkan alamat **persis** seperti di bilah alamat browser (perhatikan `www.` dan `https://`).
- Tunggu sekitar 30 detik, lalu muat ulang halaman.

## "Website ini dibuka langsung dari komputer" (index.html diklik dua kali)

Alamat di browser diawali `file://`. Website toko harus dibuka lewat alamat web: browser tidak mengizinkan halaman dari
disk tersambung ke toko, dan tautan antarhalaman tidak berjalan.

- Unggah isi folder `toko-html` ke hosting dulu (lihat [Cara tercepat: unduh ZIP](./cara-tercepat-zip#_2-unggah-ke-hosting)), lalu buka alamat websitenya.
- Mau mencoba di komputer? Buka terminal di folder `toko-html`, jalankan `npx serve -l 4173 .` (butuh
  [Node.js](https://nodejs.org)), lalu buka `http://localhost:4173`.

## Muncul "Mode contoh: data bukan sungguhan"

Kunci toko belum terisi.

- HTML: periksa `config.js` berisi `apiUrl` dan `publishableKey`.
- Next.js: periksa `NEXT_PUBLIC_TOKO_API_URL` dan `NEXT_PUBLIC_TOKO_KEY`, lalu **deploy ulang** (nilai ditanam saat build).

## "Kunci toko tidak valid" / `invalid_key`

- Kunci publik salah salin (harus diawali `pk_live_`), atau sudah diganti lewat **Ganti kunci publik** di panel.
- `apiUrl` harus alamat toko yang **sama** dengan pemilik kunci. Salin keduanya dari kartu yang sama di panel.

## Email verifikasi atau atur sandi tidak masuk

- Minta pelanggan memeriksa folder **Spam/Promosi**.
- Tombol **Kirim ulang kode** baru aktif lagi sesudah 60 detik.
- Bila memakai Website sendiri, pastikan halaman `/verifikasi` dan `/atur-sandi` ada di website Anda (sudah ada di template),
  atau atur alamat lain di kartu **Halaman di website Anda**.

## QR pembayaran tidak tampil

- Tekan **Buka halaman pembayaran** di bawah kotak QR: halaman cadangan selalu tersedia.
- Bila memasang Content-Security-Policy sendiri, izinkan gambar dari alamat toko (`img-src https:`).
- Status "Pembayaran belum tersedia" (`payment_unavailable`) berarti pembayaran toko sedang gangguan: coba beberapa menit lagi.

## Halaman 404 saat membuka /harga di hosting

- HTML: pastikan semua folder ikut terunggah (`harga/index.html`, `dasbor/…`).
- Next.js di hosting statis biasa tidak didukung: gunakan Vercel, Netlify, atau VPS (`npm run build && npm start`).

## Masih bermasalah?

Kirim pertanyaan di grup mitra beserta alamat website dan tangkapan layar. Jangan pernah membagikan kunci rahasia.
