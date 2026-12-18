# Berkontribusi

Terima kasih ingin membantu. Repo ini dipakai mitra toko AI di produksi, jadi perubahan harus kecil, teruji, dan
tidak mematahkan API `/toko/v1` maupun template mitra yang sudah berjalan.

## Persiapan

- Node.js ≥ 22.12, pnpm 9 (`corepack enable`).
- `pnpm install`

## Alur

1. Buat cabang dari `main`.
2. Kerjakan perubahan + uji:
   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   pnpm --filter toko-next build
   node scripts/cek-html.mjs && node scripts/sinkron-gaya.mjs --cek
   pnpm --filter mitra-kit-e2e test   # bila menyentuh starter
   ```
3. Tambahkan changeset untuk perubahan yang dirilis: `pnpm changeset` (keempat paket memakai satu nomor versi).
4. Buka Pull Request dengan ringkasan, tangkapan layar (HP 390 px + PC 1440 px) bila menyentuh tampilan.

## Aturan

- **Kontrak:** `openapi.yaml` adalah sumber kebenaran. Hanya penambahan. Jalankan `pnpm gen:types` dan `pnpm lint:openapi`.
- **SDK:** 0 dependensi runtime, IIFE ≤ 14 KB gzip (`pnpm size`).
- **Template:** logika di `inti/`, tampilan di `tema/`. Perubahan `inti/` harus tetap cocok dengan `tema/` lama milik
  mitra (tambah opsi, jangan hapus kelas/teks yang sudah dipakai).
- **Gaya:** sumber satu-satunya `starters/html/tema/gaya.css`; salin ke Next dengan `node scripts/sinkron-gaya.mjs`.
- **UI:** bahasa Indonesia, tanpa emoji, ikon SVG, warna merek solid, aksesibel (label, fokus terlihat, kontras AA).
- **White-label:** halaman pelanggan tidak menyebut BangunWeb.
- Kode dan komentar boleh bahasa Indonesia; nama metode SDK dan field API bahasa Inggris.

## Celah keamanan

Jangan membuka issue publik. Lihat [SECURITY.md](./SECURITY.md).
