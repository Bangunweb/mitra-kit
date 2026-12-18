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
