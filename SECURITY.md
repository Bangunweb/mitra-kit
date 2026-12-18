# Kebijakan keamanan

## Melaporkan celah

**Jangan membuka issue publik.** Laporkan secara privat lewat GitHub:
**Security → Report a vulnerability** di repo [Bangunweb/mitra-kit](https://github.com/Bangunweb/mitra-kit/security/advisories/new).

Sertakan: langkah memicu, dampak, versi paket/template, dan `requestId` (header `X-Request-Id`) bila ada.
Kami membalas paling lambat 3 hari kerja dan mengabari perkembangannya sampai perbaikan dirilis.

Jangan menguji dengan cara yang merugikan mitra atau pelanggan (membayar/menarik saldo orang lain, spam pendaftaran,
membanjiri server). Gunakan **mode contoh** atau toko milik Anda sendiri.

## Cakupan

- SDK `@bangunweb/toko`, CLI `create-bangunweb-toko`, template `toko-next` / `toko-html`.
- Storefront API `/toko/v1` dan endpoint Mitra CLI `/api/mitra-kit/v1` (otorisasi, CORS/origin, sesi, Google OAuth/PKCE,
  pembayaran, webhook, SSRF).

Di luar cakupan: laporan otomatis tanpa bukti dampak, header keamanan opsional pada website milik mitra, serangan yang
memerlukan perangkat korban yang sudah diambil alih.

## Versi yang didukung

Hanya versi minor terbaru dari rilis mayor yang aktif (`1.x`). Perbaikan keamanan dirilis sebagai patch; template mitra
menerima PR pembaruan otomatis.
