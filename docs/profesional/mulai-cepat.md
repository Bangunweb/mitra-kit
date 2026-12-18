# Mulai cepat

<!-- STATUS-NPM: hapus kotak ini (cari "STATUS-NPM" di seluruh repo) sesudah paket terbit di npm. -->
::: warning Status npm: paket belum terbit
`@bangunweb/toko` dan `create-bangunweb-toko` **belum terbit di npm**. Sampai terbit, `npx create-bangunweb-toko@latest`,
`npm install @bangunweb/toko`, dan alamat CDN jsDelivr menjawab **404**. Yang sudah jalan sekarang:

- **Template GitHub** ([Opsi B](#opsi-b)), [ZIP siap pakai](../pemula/cara-tercepat-zip), atau
  [Deploy 1 klik](../pemula/deploy-vercel): template Next.js memasang SDK dari aset GitHub Release, starter HTML memakai
  salinan SDK lokal `inti/vendor/toko.global.js`.
- SDK di proyek sendiri: `npm install https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.1/bangunweb-toko-1.0.1.tgz`
- CLI dari aset Release: `npx https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.1/create-bangunweb-toko-1.0.1.tgz toko-saya --template html`.
  Untuk template Next.js dari CLI, jalankan `npm install https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.1/bangunweb-toko-1.0.1.tgz` di folder proyek (bukan `npm install` polos).
- Tanpa bundler: salin `inti/vendor/toko.global.js` dari [Bangunweb/toko-html](https://github.com/Bangunweb/toko-html)
  ke proyek Anda dan muat dari alamat Anda sendiri.
:::

## Opsi A — CLI

::: tip Butuh Node.js
CLI dan template Next.js butuh **Node.js 20.12 atau lebih baru** (unduh versi LTS di [nodejs.org](https://nodejs.org)).
Cek dengan `node -v`. Bila muncul `npx: command not found`, Node.js belum terpasang. Tanpa Node.js? Pakai
[ZIP siap pakai](../pemula/cara-tercepat-zip) atau [Deploy 1 klik](../pemula/deploy-vercel).
:::

```bash
npx create-bangunweb-toko@latest toko-saya
```

CLI menanyakan template (**Next.js** atau **HTML polos**), lalu menawarkan login dengan akun BangunWeb lewat **kode perangkat**:
browser terbuka, Anda menyetujui, CLI memilih toko Anda, membuat kunci publik bila belum ada, dan menulis
`.env.local` (Next.js) atau `config.js` (HTML). Alamat `localhost` otomatis diizinkan.

```bash
cd toko-saya
npm run dev            # Next.js → http://localhost:3000
npx serve -l 4173 .    # HTML    → http://localhost:4173
```

Opsi CLI: `--template next|html`, `--store <id>`, `--no-login` (mode contoh), `--yes`, `--no-open`.

::: tip Batas CLI
Token CLI hanya bisa **membaca daftar toko dan membuat kunci publik**. Kunci rahasia, alamat website (origin), webhook,
dan mode tampilan hanya bisa diatur di panel. Ini mencegah penyalahgunaan kode perangkat.
:::

## Opsi B — Template di GitHub {#opsi-b}

Jalur ini sudah jalan penuh sekarang (tanpa npm).


- Next.js: [Bangunweb/toko-next](https://github.com/Bangunweb/toko-next) → **Use this template**.
- HTML: [Bangunweb/toko-html](https://github.com/Bangunweb/toko-html) → **Use this template**.

Isi `.env.local` (salin dari `.env.example`) atau `config.js` dengan nilai dari panel (**Saluran → Website sendiri → Kunci & alamat API**).

## Opsi C — Pakai SDK di proyek Anda sendiri

```bash
npm install @bangunweb/toko
# selama belum terbit di npm:
npm install https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.1/bangunweb-toko-1.0.1.tgz
```

```ts
import { createToko, TokoError } from '@bangunweb/toko';

const toko = createToko({
  apiUrl: 'https://namatoko.bangunweb.com', // Alamat API dari panel
  publishableKey: 'pk_live_…',              // kunci publik
  appVersion: 'situs-saya/1.0.0',           // opsional: tampil di panel
});

const info = await toko.store.get();
const { packages } = await toko.store.packages();
await toko.auth.login({ email, password });
const tagihan = await toko.orders.create({ package: packages[0].slug });
const akhir = await toko.orders.waitForPayment(tagihan.id);
```

Tanpa bundler (alamat jsDelivr baru aktif sesudah paket terbit di npm; sebelum itu salin `inti/vendor/toko.global.js`
dari [Bangunweb/toko-html](https://github.com/Bangunweb/toko-html) dan muat dari website Anda):

```html
<script src="https://cdn.jsdelivr.net/npm/@bangunweb/toko@1/dist/toko.global.js"></script>
<script>
  const toko = BangunWebToko.createToko({ apiUrl: 'https://namatoko.bangunweb.com', publishableKey: 'pk_live_…' });
</script>
```

## Struktur template

```text
toko-next/                          toko-html/
  src/inti/     logika (jangan diedit)   inti/        logika (jangan diedit)
  src/tema/     tampilan + teks (milik)  tema/        gaya.css, teks.js, ikon.js, tema.js
  src/app/      rute tipis               */index.html halaman (cangkang tipis)
  .env.example                           config.js    SATU-SATUNYA yang wajib diisi
  .mitra-kit-version                     .mitra-kit-version
  .github/workflows/perbarui-template.yml
```

## Alur pengembangan

1. Kerjakan tampilan dalam **[mode contoh](./mode-contoh)** (tanpa kunci): semua alur termasuk QR dan chat bisa dicoba.
2. Isi kunci → uji di `http://localhost` (selalu diizinkan).
3. Deploy → [daftarkan alamat](/pemula/daftarkan-alamat) → [aktifkan Website sendiri](/pemula/aktifkan-website-sendiri).
