---
title: Aplikasi agen AI sendiri
description: Kode sumber aplikasi agen AI untuk Android, Windows, macOS, dan Linux dengan merek dan saldo toko Anda.
---

# Aplikasi agen AI sendiri

Pelanggan menulis ide, AI membuatkan website, aplikasi, atau berkasnya langsung di HP dan komputer. Nama, ikon, warna, akun,
model, dan saldonya milik toko Anda. Kode sumbernya terbuka: silakan diubah, dikembangkan, dan dibuat sendiri.

**[Ambil kodenya di GitHub: Bangunweb/agen-toko](https://github.com/Bangunweb/agen-toko)**

## Membuat APK pertama

1. Di halaman itu tekan **Use this template → Create a new repository**, pilih **Public**.
2. Isi `merek.json`: nama, `id`, alamat toko, dan warna.
3. Buat kunci di [Pembuat kunci Android](./kunci-android) lalu pasang sebagai secret `KUNCI_ANDROID`.
4. Buka **Actions → Aplikasi → Run workflow**. APK jadi dalam sekitar 10–20 menit, desktop sekitar 30–60 menit.

Sesudah diuji di HP sendiri, jalankan lagi dengan **Terbitkan** dicentang. Tautan unduhnya ada di halaman **Releases**.

Punya komputer yang siap? `cd android && ./gradlew :app:assembleFdroidRelease` (Java 17 dan Android SDK 35).

## Bedanya dengan "Aplikasi Android & desktop"

| | Isinya | Cocok untuk |
|---|---|---|
| [Aplikasi Android & desktop](./aplikasi) | Website toko Anda di dalam aplikasi | Isi saldo, lihat pemakaian, chat |
| **Aplikasi agen AI** (halaman ini) | Agen yang menulis kode dan menjalankannya di perangkat pelanggan | Pelanggan yang ingin membuat sesuatu |

## Cara aplikasi terhubung ke toko

Tidak perlu server tambahan. Aplikasi membuka `https://toko-anda/dasbor/sambung`, pelanggan masuk lalu menekan **Izinkan**,
dan aplikasi menerima kuncinya sendiri. Kunci itu tampil di menu **Kunci API** pelanggan dan bisa dicabut kapan saja.

Untuk aplikasi buatan Anda sendiri, alurnya dua permintaan:

```bash
curl -X POST https://toko-anda/toko/v1/device/start -H 'Content-Type: application/json' -d '{"client":"Android"}'
# → device_code, user_code, verification_url, interval, expires_in
curl -X POST https://toko-anda/toko/v1/device/poll -H 'Content-Type: application/json' -d '{"device_code":"…"}'
# → {"status":"pending"} lalu {"status":"ok","api_key":"…","base_url":"…","model":"…"}
```
