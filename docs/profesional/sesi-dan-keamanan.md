# Sesi & keamanan

## Kunci

| Kunci | Tempat | Untuk |
|---|---|---|
| `pk_live_…` publik | browser | semua endpoint, **hanya dari origin terdaftar** (`http://localhost:*` dan `http://127.0.0.1:*` selalu boleh). Tanpa header `Origin` hanya `GET /store`, `/packages`, `/models` (SSR). |
| `sk_live_…` rahasia | **hanya server** | semua endpoint tanpa cek origin, wajib `X-Client-IP`. Ditolak bila request membawa `Origin` (tanda bocor ke browser). |
| `whsec_…` | server penerima webhook | memeriksa `BW-Signature` |

Keduanya dikirim di header `X-Toko-Key`. Token pelanggan dikirim di `Authorization: Bearer ct_…`.

## Token pelanggan

- **Akses** `ct_…` berlaku 60 menit.
- **Refresh** `rt_…` berlaku 30 hari, **sekali pakai, dirotasi** setiap refresh.
- Refresh token lama dipakai lagi dalam 30 detik → `401 session_rotated` (tab lain sudah memperbarui). Lebih dari 30 detik →
  dianggap dicuri: **seluruh keluarga sesi dicabut**.
- Server hanya menyimpan **hash** token.

SDK mengurus semuanya: refresh proaktif 60 detik sebelum habis, satu refresh walau banyak request paralel, kunci antartab
lewat Web Locks, membaca ulang storage saat `session_rotated`, dan sinkron antartab lewat event `storage`.

## Yang dijaga server

- **Harga** selalu dihitung server dari skema harga toko. Klien tidak pernah mengirim harga.
- Akun pelanggan **terikat ke toko**: sandi yang bocor di satu toko tidak membuka toko lain.
- Ganti sandi lewat tautan email; ganti kunci publik di panel mencabut semua sesi pelanggan website.
- Pembatas laju per IP + per toko (429 + `Retry-After`), rem anomali (daftar/login massal) per toko.
- Semua jawaban `Cache-Control: no-store`.

::: warning Origin bukan pagar keamanan
Header `Origin` hanya menahan **browser** memakai `pk_live_…` dari website yang belum didaftarkan. Skrip di server bisa
mengirim `Origin` apa pun, jadi `pk_live_…` tetap dianggap kunci publik. Yang benar-benar menahan penyalahgunaan adalah pembatas
laju per IP (IPv6 per blok /64), rem daftar/login massal per toko, dan batas kirim email kode verifikasi per toko.
Khusus panggilan `sk_live_…` yang memakai IP server Anda sendiri (tanpa `X-Client-IP`), laju dihitung per alamat utuh,
bukan per /64, supaya VPS tetangga di blok IPv6 yang sama tidak ikut menghabiskan kuota toko Anda.
:::

### `X-Client-IP` (kunci rahasia)

- Isi dengan IP pengunjung asli dari sumber yang **ditetapkan hosting Anda** (Vercel `x-real-ip`, Netlify
  `x-nf-client-connection-ip`, Cloudflare `CF-Connecting-IP`, Express `req.ip` dengan `trust proxy`). Tabel lengkap di
  [Server-side](./server-side#mengambil-ip-pengunjung-dengan-benar).
- **Jangan** memakai bagian pertama `X-Forwarded-For` mentah: nilai itu dikirim pengunjung dan bisa diganti tiap request,
  sehingga pembatas laju per IP (tebak sandi, daftar massal) tidak pernah penuh untuk toko Anda.
- IP privat/loopback (`127.0.0.1`, `::1`, `10.x`, `192.168.x`) tidak dipakai; server memakai IP server Anda sebagai gantinya
  (berguna saat `npm run dev`).
- Pembatas laju yang berlaku **lintas toko** (daftar/masuk dari jaringan yang sama) dihitung **terpisah per toko** untuk
  panggilan `sk_live_…`, jadi IP palsu di header ini hanya berdampak pada toko Anda sendiri.

## Yang menjadi tanggung jawab website Anda

- Jangan menaruh `sk_live_…` di kode browser atau variabel `NEXT_PUBLIC_*`.
- Jangan menulis token ke URL, log, atau analitik.
- Tampilkan HTML dari jawaban AI hanya lewat renderer yang meng-escape (template memakai `inti/markdown`).
- Content-Security-Policy: template Next.js memasang CSP dasar di `next.config.mjs`
  (`connect-src` hanya alamat API toko, `frame-ancestors 'none'`). Perketat bila Anda tidak memakai gaya/skrip inline.
- `localStorage` menyimpan sesi (default). Bila website Anda memuat skrip pihak ketiga yang tidak tepercaya, pertimbangkan
  `storage: 'session'` atau adapter sendiri.
- Saat pelanggan keluar, template mencabut kunci "Chat website" di server (`toko.keys.revoke`) lalu menghapus kunci,
  riwayat, dan pilihan model chat dari `localStorage` (`hapusJejakChat` / `Chat.hapusJejak`). Jejak chat juga dihapus
  setiap kali halaman dibuka tanpa sesi (keluar di tab lain, sesi kedaluwarsa). Bila Anda membuat halaman chat
  sendiri, lakukan hal yang sama supaya kunci tidak tertinggal di komputer bersama.

## CORS

Preflight `OPTIONS` mengizinkan header SDK. Origin tak terdaftar mendapat `403 origin_not_allowed` (dengan
`Access-Control-Allow-Origin` origin itu sendiri agar pesan galat terbaca di browser).
