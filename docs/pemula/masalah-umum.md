# Masalah umum

## Pita merah "Website ini belum tersambung ke toko" atau "Toko sedang disiapkan"

Kode galat: `origin_not_allowed`. Kunci dan alamat API **sudah benar** (nama toko dan daftar model biasanya sudah
tampil), tetapi alamat website belum ada di daftar **Alamat website yang diizinkan**.

- Cara tercepat: buka panel → **Saluran → Website sendiri**. Di atas halaman muncul alamat yang barusan ditolak; tekan
  **Izinkan**.
- Template versi 1.0.3 ke atas menulis alamat persis yang harus didaftarkan di pita merah itu. Template lama hanya menulis
  "Toko sedang disiapkan"; buka alamat website dengan `?debug` di belakangnya (contoh
  `https://toko-ai-anda.vercel.app/?debug`) untuk melihat alamatnya.

- Salin alamat dari bilah alamat browser (perhatikan `www.`). Panel otomatis menambah `https://` dan membuang
  `/halaman` di belakangnya, lalu menampilkan alamat yang disimpan, mis. `https://nama.github.io`.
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

## Pesan "Endpoint /v1/toko/v1/... tidak ada" / API 404

`apiUrl` (HTML: `config.js`) atau `NEXT_PUBLIC_TOKO_API_URL` (Next.js) berisi **alamat gerbang AI** yang diakhiri `/v1`.
Isi dengan **Alamat API** dari kartu **Kunci & alamat API** di menu **Website sendiri**, tanpa `/v1`, contoh
`https://namatoko.bangunweb.com`. Alamat yang berakhiran `/v1` di menu **Saluran** adalah alamat gerbang AI (base URL)
untuk aplikasi seperti Cursor atau SDK OpenAI, bukan untuk website.

SDK versi terbaru otomatis membuang `/v1` di akhir alamat; template yang diunduh sebelumnya perlu diperbaiki manual.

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
