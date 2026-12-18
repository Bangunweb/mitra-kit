# Ubah tampilan pakai AI

Template sudah dilengkapi **AGENTS.md** (aturan untuk agen AI) dan **mode contoh** (website jalan tanpa kunci), jadi alat
seperti **Claude Code**, **Cursor**, atau **Lovable** bisa mengubah tampilan tanpa merusak pembayaran atau login.

![Kartu Bikin pakai AI di panel](/gambar/panel-ai.png)

## Cara

1. Buka folder template di alat AI Anda (untuk Lovable/Bolt: impor repositori GitHub hasil deploy).
2. Tempel salah satu prompt di bawah, ubah bagian gayanya sesuai selera.
3. Jalankan website (`npm run dev` untuk Next.js, atau buka lewat `npx serve` untuk HTML) dan periksa hasilnya.
   Perintah `npm`/`npx` butuh **Node.js 20.12 atau lebih baru** di komputer (unduh versi LTS di [nodejs.org](https://nodejs.org)).
   Alat AI di browser (Lovable, Bolt) tidak butuh Node.js di komputer Anda.

## Prompt siap salin

```text
Baca AGENTS.md dulu. Ubah tampilan toko ini jadi gaya minimalis hitam-putih untuk pelajar.
Hanya ubah folder tema (src/tema untuk Next.js, tema/ untuk HTML). Jangan ubah folder inti.
Pakai SDK @bangunweb/toko untuk data. Jangan menghitung harga di website.
Uji di mode contoh dan pastikan tampilan HP 390px tidak bergeser ke samping.
```

```text
Baca AGENTS.md. Tambahkan bagian "Testimoni" di beranda (3 kartu, teks dari tema/teks).
Jangan ubah folder inti. Ikuti gaya kartu yang sudah ada di gaya.css.
```

```text
Baca AGENTS.md. Terjemahkan semua teks pelanggan di tema/teks ke bahasa Inggris,
tanpa mengubah kunci (nama properti). Jangan ubah folder inti.
```

## Hal yang AI tidak boleh lakukan

AGENTS.md sudah melarangnya, tetapi periksa juga:

- mengedit folder `inti` (perubahan akan hilang saat pembaruan otomatis),
- menulis harga sendiri di kode (harga selalu dari server),
- menaruh kunci rahasia `sk_live_…` di website,
- memanggil API dengan `fetch` manual padahal SDK sudah menyediakan fungsinya.
