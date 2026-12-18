# Versi & kompatibilitas

- **Satu nomor versi** untuk `@bangunweb/toko`, `create-bangunweb-toko`, `toko-next`, dan `toko-html` (SemVer, mulai 1.0.0).
- **API `/toko/v1` tidak pernah dipatahkan**: hanya field/endpoint/kode galat baru yang ditambahkan. Perubahan yang mematahkan
  memakai `/toko/v2` dengan masa transisi.
- Klien wajib mengabaikan field dan nilai `code` yang tidak dikenal.
- SDK mengirim `X-Mitra-Kit-Version: @bangunweb/toko/<versi> <appVersion>`; panel menampilkan versi website Anda
  (tidak dicatat saat masih di `localhost`) dan versi terbaru.
- Rilis buruk tidak pernah di-unpublish: ditandai `npm deprecate` lalu diganti patch.

| Lingkungan | Dukungan |
|---|---|
| Browser | Chrome/Edge/Firefox/Safari 2 versi terakhir (butuh `fetch`, `crypto.subtle`) |
| Node.js | ≥ 20 (SDK), ≥ 20.9 (template Next.js), ≥ 20.12 (CLI `create-bangunweb-toko`) |
| Next.js | 16 (App Router, React 19) |
| Deno / Bun / edge | ya (SDK) |

Kunci versi CDN untuk produksi (dengan SRI; alamat jsDelivr aktif sesudah paket terbit di npm, sebelum itu
salin berkasnya ke website Anda seperti starter HTML):

```html
<script src="https://cdn.jsdelivr.net/npm/@bangunweb/toko@1.0.0/dist/toko.global.js"
        integrity="sha384-…" crossorigin="anonymous"></script>
```

Hitung `integrity` dengan `curl -s <url> | openssl dgst -sha384 -binary | openssl base64 -A`, atau salin berkasnya ke
`inti/vendor/` dan tambahkan `data-sdk="lokal"` pada tag `<html>` di starter HTML (tanpa CDN pihak ketiga).
