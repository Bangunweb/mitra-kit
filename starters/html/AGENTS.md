# AGENTS.md — website toko (HTML tanpa build)

Website ini adalah tampilan toko AI yang tersambung ke server toko lewat SDK `@bangunweb/toko` (global `BangunWebToko`).

## Aturan

1. **Jangan edit `inti/**`** (diganti otomatis oleh PR "Perbarui template"). Ubah `tema/**` (gaya.css, teks.js, ikon.js, tema.js).
2. `config.js` hanya berisi `apiUrl` dan `publishableKey`. Kosong = mode contoh.
3. **Jangan menghitung harga** dan **jangan `fetch` manual** ke API: pakai `Situs.ctx.toko` (klien SDK).
4. **Teks pelanggan** hanya di `tema/teks.js`.
5. **Tanpa emoji**, ikon SVG dari `tema/ikon.js`, warna merek solid `var(--warna-merek)`.
6. Tambahan tampilan per halaman lewat `tema/tema.js` → `sesudahRender(halaman, ctx)`; buat elemen dengan `ctx.h()`
   (aman: teks selalu `textContent`). Jangan memasukkan data server ke `innerHTML`.
7. **Jangan menaruh `sk_live_…`** di berkas mana pun.
8. Tidak menyebut nama platform di halaman pelanggan (white-label).

## Menjalankan

```bash
npx serve -l 4173 .     # buka http://localhost:4173 (jangan buka index.html langsung dari disk)
```

Mode contoh: kode verifikasi `123456`, kupon `HEMAT10`, QR contoh lunas 15 detik.
Periksa di lebar 390 px dan 1440 px: tanpa geser horizontal, tanpa galat konsol.
Dokumentasi: https://bangunweb.github.io/mitra-kit/
