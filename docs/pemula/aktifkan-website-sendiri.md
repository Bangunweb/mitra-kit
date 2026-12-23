# Aktifkan Website sendiri

Sesudah website online dan alamatnya terdaftar, Anda bisa membuat **semua pengunjung alamat toko** (misalnya
`namatoko.bangunweb.com` atau domain toko) otomatis diarahkan ke website baru Anda.

## Langkah

1. Panel → **Saluran → Website sendiri** → kartu **Tampilan toko**.
2. Pilih **Website sendiri**, isi **Alamat website Anda**. Boleh ditempel apa adanya dari dasbor Netlify/Vercel (misalnya `tokosaya.netlify.app`):
   `https://` ditambahkan otomatis dan panel menampilkan alamat yang disimpan. Alamat `http://` ditolak.
3. Klik **Simpan tampilan**. Server kami mencoba membuka alamat itu dulu; bila tidak bisa dibuka, perubahan ditolak dengan pesan jelas.

![Kartu Tampilan toko](/gambar/panel-tampilan.png)

## Yang terjadi sesudahnya

- Halaman yang juga ada di template (beranda, harga, daftar model, masuk, daftar, lupa sandi, syarat, privasi, dasbor
  pelanggan) dialihkan ke halaman yang sama di website Anda.
  Contoh: `namatoko.bangunweb.com/harga` → `tokosaya.com/harga`. Tautan undangan `/undang/KODE` menjadi `/daftar?ref=KODE`.
- Halaman yang **tidak ada** di template **tetap tampil di alamat toko** dengan tampilan bawaan, supaya tidak hilang dari
  Google: artikel (`/artikel/…`), halaman tiap model (`/model/nama-model`), perbandingan (`/banding/…`), kabar, panduan,
  status, tentang, kontak, refund, dan halaman yang Anda buat sendiri di Editor Tampilan. Sitemap toko hanya memuat
  halaman-halaman ini; halaman yang dialihkan didaftarkan oleh sitemap website Anda sendiri.
- Yang **tidak** dialihkan juga: pembayaran (`/bayar`), login Google, alamat API (`/toko/v1`) dan gerbang AI (`/v1`).
  Jadi kunci API pelanggan dan aplikasi yang sudah memakai alamat AI toko tetap berjalan.
- Email verifikasi dan atur sandi untuk pelanggan memakai halaman di website Anda (`/verifikasi` dan `/atur-sandi`).
  Bisa diubah di kartu **Halaman di website Anda** (Lanjutan).
- Perubahan bisa butuh sampai 3 menit sebelum terlihat semua pengunjung.
- Toko berdomain sendiri: domain toko **tetap** di server kami dan mengalihkan pengunjung. Jangan mengubah DNS-nya;
  website Anda memakai alamat lain. Lihat [Toko dengan domain sendiri](./domain-sendiri).

## Menjual VPS, domain, hosting, dan AI Studio

1. Nyalakan di panel → **Layanan & Studio**, atur untung tiap produk, lalu simpan.
2. Template v1.3 ke atas menampilkan menu **Layanan** otomatis. Pelanggan memilih, membayar QRIS, dan melihat layanannya di
   **Dasbor → Layanan saya**, semua di website Anda.
3. Untuk urusan lanjutan (DNS, berkas website, konsol, AI Studio) tombol **Kelola** membuka portal berlogo toko Anda, tanpa masuk ulang.

Template v1.2: menu Layanan masih membuka halaman di alamat toko. Perbarui untuk mendapat halaman di website sendiri, lihat
[Pembaruan template](/profesional/pembaruan-template) dan [Catatan rilis](/profesional/changelog). Membuat tampilan sendiri? Baca
[Jual layanan](/profesional/layanan).

## Tema di panel dan website sendiri

Yang ikut ke website sendiri dari panel hanya **nama, logo, warna utama, tagline, dan deskripsi**. Pilihan tema, susunan
beranda, dan banner di menu **Tampilan** hanya berlaku untuk tema bawaan. Untuk gaya website, lihat
[Ganti warna, logo, dan teks](./ganti-tampilan).

## Bila website Anda mati

Server kami memeriksa website Anda setiap 5 menit. Bila **tidak bisa dibuka lebih dari 10 menit**, pengunjung sementara
melihat tampilan bawaan dan Anda dikabari. Setelah website pulih, pengunjung kembali diarahkan otomatis.

## Kembali ke tema bawaan

Pilih **Tema bawaan** → **Simpan tampilan**. Selesai, tanpa ada data yang hilang.

## Matikan sementara

Kartu **Matikan sementara** menghentikan akses website Anda ke data toko (misalnya saat ada masalah). Pengunjung
melihat tampilan bawaan.
