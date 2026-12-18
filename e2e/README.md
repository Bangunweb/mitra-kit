# Uji E2E (Playwright)

```bash
pnpm --filter @bangunweb/toko build      # SDK (dipakai kedua starter)
pnpm --filter toko-next build            # starter Next mode contoh (tanpa .env.local)
pnpm --filter mitra-kit-e2e exec playwright install chromium
pnpm --filter mitra-kit-e2e test         # menyalakan serve :4173 dan next start :3000 otomatis
```

- `tests/contoh.spec.mjs` — **mode contoh**: semua halaman publik, alur daftar → verifikasi `123456` → isi saldo + kupon →
  QR → lunas otomatis → riwayat → kunci API → chat → pemakaian → akun → batal tagihan → keluar; Google contoh; `?ke=` aman;
  SDK cadangan lokal bila CDN gagal. Setiap halaman dicek: tanpa galat konsol, tanpa geser horizontal, tanpa kata
  "bangunweb". Proyek: `html-hp`, `html-pc`, `next-hp`, `next-pc` (390 × 844 dan 1440 × 900).
- `tests/nyata.spec.mjs` — **toko sungguhan** (dilewati tanpa env). Lihat komentar di berkas. Tagihan uji selalu dibatalkan,
  kunci uji selalu dicabut. Untuk starter Next, build dulu dengan `NEXT_PUBLIC_TOKO_*` toko itu.
- `foto.mjs` — membuat gambar README/dokumentasi ke `docs/public/gambar/`.

Starter HTML memuat SDK dari jsDelivr. Sampai `@bangunweb/toko` terbit di npm, uji mencegat alamat CDN dan melayani build
lokal (`packages/toko/dist`), sedangkan uji "SDK cadangan lokal" membuktikan cadangan `inti/vendor/` bekerja saat CDN 404.
