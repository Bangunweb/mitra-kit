# AGENTS.md — panduan untuk agen AI (Claude Code, Cursor, Codex, Lovable, dll.)

Repo ini adalah monorepo **BangunWeb Mitra Kit**: SDK `@bangunweb/toko`, CLI `create-bangunweb-toko`, dua template website
toko AI (`starters/next`, `starters/html`), dokumentasi (`docs`), dan kontrak API (`openapi.yaml`).

## Aturan wajib

1. **Website pelanggan hanya tampilan.** Harga, saldo, pembayaran, dan AI diproses server toko lewat Storefront API
   `/toko/v1`. **Jangan pernah menghitung atau mengirim harga dari klien.** Tampilkan `price`, `fee`, `total`,
   `display_value` apa adanya dari API. Harga perpanjang layanan ada di `renewal_options`, bukan di katalog.
2. **Pakai SDK, bukan `fetch` manual.** `createToko()` dari `@bangunweb/toko` sudah mengurus kunci, sesi, refresh antartab,
   PKCE Google, galat, dan mode contoh. Di starter HTML SDK tersedia sebagai global `BangunWebToko`.
3. **Jangan edit `src/inti/**` (Next) atau `inti/**` (HTML).** Folder itu diganti otomatis oleh PR pembaruan template.
   Ubah tampilan di `src/tema/**` / `tema/**` dan rute tipis di `src/app/**` / `*/index.html`.
   Merek, menu, susunan beranda, fitur, kontak, pengumuman, dan analitik diatur di `src/tema/tema.ts` / `tema/tema.js` (tanpa mengubah kode).
4. **Semua teks pelanggan** ada di `src/tema/teks.ts` / `tema/teks.js` (bahasa Indonesia). Tambah kunci baru di sana.
5. **Kunci rahasia `sk_live_…` tidak boleh di browser** atau di variabel `NEXT_PUBLIC_*`. Browser hanya `pk_live_…`.
6. **White-label:** halaman untuk pelanggan toko tidak menyebut "BangunWeb". Nama, logo, dan warna diambil dari `store`.
7. **Tanpa emoji di UI.** Ikon = SVG garis di `tema/ikon`. Hindari gradasi ungu/glow; pakai warna merek solid `--warna-merek`.
8. **Keamanan tampilan:** jangan memasukkan data server ke `innerHTML`/`dangerouslySetInnerHTML` kecuali lewat
   `inti/markdown` (meng-escape dulu). Tautan luar hanya `http(s)`.
9. Jangan menambah dependensi runtime ke SDK (`packages/toko`): anggaran IIFE ≤ 20 KB gzip.
10. API `/toko/v1` tidak boleh dipatahkan: hanya tambahan. Klien wajib toleran field/kode galat baru.

## Uji dengan mode contoh

Tanpa kunci, SDK memakai data contoh (tanpa server): login email apa pun + sandi ≥ 8, kode verifikasi `123456`,
kupon `HEMAT10`, QR contoh lunas otomatis 15 detik, chat contoh (isi saldo dulu).

## Perintah

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build   # SDK + CLI
pnpm test:prism                                           # SDK vs mock openapi.yaml
pnpm --filter toko-next dev        # http://localhost:3000 (mode contoh bila .env.local kosong)
pnpm --filter toko-next build
pnpm --filter toko-html dev        # http://localhost:4173
pnpm --filter mitra-kit-e2e test   # Playwright, butuh kedua starter berjalan (lihat e2e/README.md)
node scripts/sinkron-gaya.mjs      # salin gaya HTML → Next (sumber: starters/html/tema/gaya.css)
node scripts/cek-html.mjs          # cek tautan & berkas starter HTML
```

Selesai mengubah? Pastikan: `pnpm lint` bersih, `tsc` bersih, uji E2E mode contoh lulus di HP 390 px & PC 1440 px tanpa
geser horizontal dan tanpa galat konsol. Tambahkan changeset (`pnpm changeset`) untuk perubahan paket/template.

## Peta cepat

| Butuh | Lihat |
|---|---|
| Daftar metode SDK | `packages/toko/src/client.ts`, docs `profesional/sdk.md` |
| Halaman Layanan | docs `profesional/layanan.md`; Next `src/tema/halaman/Layanan.tsx` + `DialogLayanan.tsx`, HTML `inti/layanan.js` + `inti/halaman/layanan.js` |
| Bentuk data API | `openapi.yaml` (`components.schemas`) |
| Pengaturan mitra | docs `profesional/pengaturan.md`; logika `inti/konfigurasi.js` (Next dibangkitkan `scripts/sinkron-konfigurasi.mjs`) |
| Aplikasi Android/desktop | `aplikasi/` (Capacitor + Tauri), docs `pemula/aplikasi.md` |
| Kode galat | docs `profesional/galat.md` |
| Halaman Next | `starters/next/src/tema/halaman/**` |
| Halaman HTML | `starters/html/inti/halaman/*.js` (logika+markup), gaya `starters/html/tema/gaya.css` |
