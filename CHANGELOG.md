# Catatan rilis

Semua paket (`@bangunweb/toko`, `create-bangunweb-toko`, `toko-next`, `toko-html`) memakai satu nomor versi.
Rincian per paket ada di `CHANGELOG.md` masing-masing (dibuat changesets).

## 1.0.0 — rilis pertama

### SDK `@bangunweb/toko`
- `createToko()` dengan data toko, daftar/masuk, Google (PKCE S256), lupa/atur sandi, verifikasi email, profil,
  pemakaian, kunci API, pesanan QRIS + `waitForPayment`, chat AI streaming.
- Sesi otomatis: refresh proaktif, single-flight, Web Locks antartab, `session_rotated`, sinkron event `storage`.
- Mode contoh lengkap tanpa server. Galat bertipe `TokoError` berpesan Indonesia. Header `X-Mitra-Kit-Version`.
- 0 dependensi, ESM/CJS/IIFE, ±13 KB gzip.

### CLI `create-bangunweb-toko`
- Login kode perangkat, pilih toko, buat kunci publik, tulis `.env.local` / `config.js`. Opsi `--no-login`, `--template`,
  `--store`, `--yes`, `--no-open`.

### Template `toko-next` dan `toko-html`
- Beranda, harga (kupon, nominal bebas), model AI, masuk/daftar (Google, undangan, sumber), lupa/atur sandi, verifikasi,
  dasbor (ringkasan, isi saldo, tagihan QRIS langsung, riwayat, kunci API, pemakaian, chat AI, akun), 404.
- Pemisahan `inti` (logika, diperbarui otomatis) dan `tema` (tampilan milik mitra); workflow PR pembaruan mingguan.
- Responsif HP–desktop, mode gelap, aksesibel, white-label, tanpa emoji.
- Next.js 16 dengan SSR data toko (ISR 60 detik) dan header keamanan dasar; HTML tanpa build dengan satu `config.js`,
  SDK dari jsDelivr dengan cadangan salinan lokal.
