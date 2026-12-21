# Pembaruan template

Template memisahkan **logika** (`src/inti/**` di Next.js, `inti/**` di HTML) dari **tampilan** (`src/tema/**`, `tema/**`,
halaman `src/app/**` / `*.html`). Pembaruan hanya menyentuh logika.

## Otomatis lewat Pull Request

Repo hasil template membawa `.github/workflows/perbarui-template.yml`:

- Jalan setiap **Senin 02.23 UTC** dan bisa dijalankan manual (**Actions → Perbarui template → Run workflow**).
- Membandingkan `.mitra-kit-version` dengan rilis terbaru `Bangunweb/toko-next` / `Bangunweb/toko-html`.
- Bila ada versi baru: mengganti **hanya** `src/inti/**` (HTML: `inti/**`), versi `@bangunweb/toko` di `package.json`,
  dan `.mitra-kit-version`, lalu membuka PR `perbarui/mitra-kit-vX.Y.Z` berisi catatan rilis.
- Bila Actions tidak diizinkan membuat PR, workflow membuat **issue** berisi langkah manual.

Aktifkan sekali: **Settings → Actions → General → Workflow permissions → Read and write** dan centang
**Allow GitHub Actions to create and approve pull requests**.

## Teks dan halaman baru

- **Teks**: `tema/teks` milik Anda tidak ikut diperbarui. Karena itu `inti` membawa salinan teks bawaan
  (`src/inti/teks-bawaan.ts` / `inti/teks-bawaan.js`, dibuat `scripts/sinkron-teks.mjs`). `t()` memakai teks Anda dulu,
  lalu teks bawaan, jadi kunci baru dari rilis berikut langsung tampil wajar (bukan `chat.xxx`). Ubah teks hanya di
  `tema/teks`; salin kunci baru ke sana bila ingin mengubah bunyinya.
- **Halaman/komponen baru** di `src/tema`/`src/app` (Next.js) atau folder halaman `*.html` (HTML) tidak ikut PR
  otomatis. Catatan rilis menyebutkannya; salin dari repo template bila Anda menginginkannya.
- **Kompatibilitas**: fungsi `inti` yang dipakai `tema` (`t`, `useSesi`, `jalurAman`, `Situs.*`, `Komponen.*`, dll.)
  tidak berubah tanda tangannya dalam satu versi mayor. Perubahan yang memutus hanya terjadi di versi mayor baru dan
  ditulis di catatan rilis beserta cara pindah.

## Pembaruan ke v1.1 (tampilan Etalase)

v1.1 mengganti tampilan. Starter HTML langsung tampil baru lewat PR `inti/**` (gaya lama `tema/gaya.css` dimatikan
otomatis); starter Next tetap tampilan lama sampai berkas `src/app` + `src/tema` baru disalin. Rincian dan daftar berkas:
[Tampilan v1.1](./tampilan-v1-1#memperbarui-situs-lama-v1-0-x).

## Manual

```bash
# Next.js
npx degit Bangunweb/toko-next#v1.2.0 /tmp/toko-baru
rm -rf src/inti && cp -r /tmp/toko-baru/src/inti src/inti
npm install @bangunweb/toko@1.2.0
echo 1.2.0 > .mitra-kit-version
```

Untuk HTML ganti folder `inti/` dengan cara yang sama.

## Bila Anda terlanjur mengubah `inti`

PR akan menimpa perubahan itu. Pindahkan perubahan ke `tema` (komponen/halaman milik Anda) atau ke `tema/tema.js`
(kait `sesudahRender` di HTML) sebelum menggabungkan PR.
