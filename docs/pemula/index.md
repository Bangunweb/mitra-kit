# Apa itu Website sendiri?

Selama ini toko AI Anda tampil memakai **tema bawaan** di alamat toko (misalnya `namatoko.bangunweb.com` atau domain Anda).
Dengan **Website sendiri**, Anda boleh memakai tampilan apa pun yang Anda buat atau pilih, disimpan di hosting mana pun,
dan tetap tersambung penuh ke akun mitra Anda.

![Menu Website sendiri di panel mitra](/gambar/panel-utuh.png)

## Apa yang tetap diurus BangunWeb

Anda hanya mengurus tampilan. Semua yang menyangkut uang dan AI tetap berjalan dari akun mitra:

- **Harga** dari menu Produk & harga (tidak bisa di bawah harga dasar). Website tidak pernah mengirim harga; server yang menghitung.
- **Pembayaran QRIS**, saldo pelanggan, dan untung Anda di menu Keuangan.
- **Gerbang AI**, kunci API pelanggan, dan catatan pemakaian.
- **Email** verifikasi dan atur ulang sandi, dikirim atas nama toko Anda.

## Tema bawaan atau Website sendiri?

| | Tema bawaan | Website sendiri |
|---|---|---|
| Perlu hosting | tidak | ya (bisa gratis: GitHub Pages, Netlify, Vercel) |
| Ubah tampilan | dari menu Tampilan | bebas, sampai ke setiap piksel |
| Pakai domain | domain toko | alamat website **lain** (domain toko tetap alamat API dan mengalihkan pengunjung ke sana, [baca dulu](./domain-sendiri)) |
| Kembali ke cara lama | — | satu klik di panel |

Mitra lama **tidak berubah apa pun** sampai Anda sendiri memilih Website sendiri.

## Tiga cara memulai

1. **[Unduh ZIP siap pakai](./cara-tercepat-zip)** — paling cepat. ZIP sudah berisi kunci toko Anda; cukup unggah ke hosting.
2. **[Deploy ke Vercel](./deploy-vercel)** atau **[Netlify](./deploy-netlify)** — satu klik, isi dua nilai, website online.
3. **Perintah komputer** `npx create-bangunweb-toko@latest` — untuk Anda yang memakai editor kode (lihat [jalur Profesional](/profesional/mulai-cepat)).
   <!-- STATUS-NPM --> **Belum bisa dipakai:** paketnya masih menunggu terbit di npm. Sementara pakai cara 1 atau 2.

Sesudah website online: **[daftarkan alamatnya](./daftarkan-alamat)**, lalu **[aktifkan Website sendiri](./aktifkan-website-sendiri)**.

::: warning Toko Anda memakai domain sendiri?
Baca **[Toko dengan domain sendiri](./domain-sendiri)** sebelum mengatur hosting. Domain toko tetap menjadi alamat API
(pembayaran, login Google, gerbang AI), jadi website Anda harus memakai alamat lain dan DNS domain toko tidak boleh diubah.
:::

::: tip Belum punya toko AI?
Buat dulu di [bangunweb.com/akun/mitra](https://bangunweb.com/akun/mitra). Fitur Website sendiri dibuka bertahap; bila menu
belum muncul di toko Anda, tanyakan di grup mitra.
:::
