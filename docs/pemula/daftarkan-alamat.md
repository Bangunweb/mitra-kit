# Daftarkan alamat website

Kunci publik toko Anda **hanya bekerja dari alamat yang terdaftar**. Ini mencegah orang lain membuat website palsu
memakai kunci toko Anda.

## Langkah

1. Panel mitra → **Saluran → Website sendiri** → kartu **Alamat website yang diizinkan**.
2. Ketik alamat website Anda, misalnya `https://tokosaya.com` atau `https://toko-ai-anda.vercel.app`.
3. Klik **Tambah**.

![Kartu Alamat website yang diizinkan](/gambar/panel-origin.png)

## Aturan alamat

- Harus `https://`. Tanpa awalan pun boleh (`tokosaya.netlify.app`): `https://` ditambahkan otomatis. Alamat `http://` ditolak
  (kecuali localhost).
- Cukup alamat utama **tanpa** `/halaman` di belakangnya. Untuk GitHub Pages `https://namaanda.github.io/toko/`,
  daftarkan `https://namaanda.github.io`.
- `www.tokosaya.com` dan `tokosaya.com` dianggap berbeda: daftarkan keduanya bila website bisa dibuka dari keduanya.
- Maksimal 10 alamat.
- `http://localhost` dan `http://127.0.0.1` (port berapa pun) **selalu boleh**, untuk mencoba di komputer.

## Sudah benar?

Buka website Anda. Bila nama dan logo toko tampil tanpa pesan merah di atas halaman, berarti sudah tersambung.

Masih muncul pita merah **"Website ini belum tersambung ke toko"** (template lama: **"Toko sedang disiapkan"**), atau
halaman Harga menulis "Alamat website ini belum didaftarkan pemilik toko"? Berarti alamatnya belum cocok.

- Buka panel **Website sendiri**: alamat yang barusan ditolak tampil di atas halaman dengan tombol **Izinkan**.
- Atau salin alamat yang ditulis di pita merah itu (template lama: buka website dengan `?debug` di belakangnya, contoh
  `https://tokosaya.com/?debug`), lalu tambahkan di kartu di atas.

Tunggu sekitar 1 menit, lalu muat ulang. Lihat juga [Masalah umum](./masalah-umum).

Kartu **Tampilan toko** di panel juga menunjukkan pil **Tersambung** sesudah ada kunjungan.
