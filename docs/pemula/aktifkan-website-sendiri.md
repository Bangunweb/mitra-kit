# Aktifkan Website sendiri

Sesudah website online dan alamatnya terdaftar, Anda bisa membuat **semua pengunjung alamat toko** (misalnya
`namatoko.bangunweb.com` atau domain toko) otomatis diarahkan ke website baru Anda.

## Langkah

1. Panel → **Saluran → Website sendiri** → kartu **Tampilan toko**.
2. Pilih **Website sendiri**, isi **Alamat website Anda** (harus `https://`).
3. Klik **Simpan tampilan**. Server kami mencoba membuka alamat itu dulu; bila tidak bisa dibuka, perubahan ditolak dengan pesan jelas.

![Kartu Tampilan toko](/gambar/panel-tampilan.png)

## Yang terjadi sesudahnya

- Halaman toko lama (beranda, harga, masuk, dasbor, …) dialihkan ke halaman yang sama di website Anda.
  Contoh: `namatoko.bangunweb.com/harga` → `tokosaya.com/harga`. Tautan undangan `/undang/KODE` menjadi `/daftar?ref=KODE`.
- Yang **tidak** dialihkan: pembayaran (`/bayar`), login Google, alamat API (`/toko/v1`) dan gerbang AI (`/v1`).
  Jadi kunci API pelanggan dan aplikasi yang sudah memakai alamat AI toko tetap berjalan.
- Email verifikasi dan atur sandi untuk pelanggan memakai halaman di website Anda (`/verifikasi` dan `/atur-sandi`).
  Bisa diubah di kartu **Halaman di website Anda** (Lanjutan).
- Perubahan bisa butuh sampai 3 menit sebelum terlihat semua pengunjung.
- Toko berdomain sendiri: domain toko **tetap** di server kami dan mengalihkan pengunjung. Jangan mengubah DNS-nya;
  website Anda memakai alamat lain. Lihat [Toko dengan domain sendiri](./domain-sendiri).

## Bila website Anda mati

Server kami memeriksa website Anda setiap 5 menit. Bila **tidak bisa dibuka lebih dari 10 menit**, pengunjung sementara
melihat tampilan bawaan dan Anda dikabari. Setelah website pulih, pengunjung kembali diarahkan otomatis.

## Kembali ke tema bawaan

Pilih **Tema bawaan** → **Simpan tampilan**. Selesai, tanpa ada data yang hilang.

## Matikan sementara

Kartu **Matikan sementara** menghentikan akses website Anda ke data toko (misalnya saat ada masalah). Pengunjung
melihat tampilan bawaan.
