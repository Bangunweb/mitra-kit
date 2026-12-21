# Mode contoh

Tanpa `publishableKey`, SDK melayani semua metode dari **backend contoh di browser** (tanpa request ke server).
Template menampilkan banner kuning "Mode contoh: data bukan sungguhan."

| Hal | Perilaku di mode contoh |
|---|---|
| Toko | "Toko Contoh", warna `#1f4fd8`, 4 paket, 13 model berlogo (8 teks, gambar, musik, suara, video, embedding; v1.1 dengan `provider`, `logo`, `media`). Logo contoh dimuat dari jsDelivr |
| Daftar / masuk | email apa pun, sandi minimal 8 karakter |
| Kode verifikasi | `123456` |
| Kupon | `HEMAT10` (potongan 10%) |
| Tagihan | QR bertuliskan **CONTOH** (bukan QRIS), otomatis **lunas 15 detik** kemudian, saldo bertambah |
| Kunci API | dibuat/dicabut seperti sungguhan |
| Chat | jawaban contoh dialirkan kata per kata; butuh saldo (isi saldo dulu) |
| Masuk Google | langsung masuk sebagai "Pengguna Contoh" |
| Penyimpanan | `localStorage` kunci `bwtoko-demo:*` (hapus untuk mengulang) |

Mode contoh cocok untuk mendesain, menguji E2E di CI, dan dipakai agen AI.

```ts
const toko = createToko({ demo: true }); // paksa mode contoh walau ada kunci
toko.isDemo; // true
```
