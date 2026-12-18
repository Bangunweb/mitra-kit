# @bangunweb/toko

SDK resmi untuk website toko AI mitra BangunWeb. Satu baris kode untuk data toko, daftar/masuk pelanggan
(termasuk Google), saldo, pembayaran QRIS, kunci API, dan chat AI streaming. TypeScript, tanpa dependensi,
jalan di browser, Node 20+, Deno, Bun, dan edge runtime.

```bash
npm install @bangunweb/toko
```

```ts
import { createToko, TokoError } from '@bangunweb/toko';

const toko = createToko({
  apiUrl: 'https://namatoko.bangunweb.com', // alamat toko dari panel mitra
  publishableKey: 'pk_live_…',              // kunci publik (aman di browser)
});

const info = await toko.store.get();          // nama, warna, logo, fitur
const { packages } = await toko.store.packages();

try {
  await toko.auth.login({ email, password });
} catch (e) {
  if (e instanceof TokoError) tampilkan(e.message); // pesan Indonesia, aman untuk pelanggan
}

const tagihan = await toko.orders.create({ package: packages[0].slug });
// tampilkan <img src={tagihan.payment.qris_png_url}>, lalu:
const lunas = await toko.orders.waitForPayment(tagihan.id);
```

Tanpa build (HTML polos):

```html
<script src="https://cdn.jsdelivr.net/npm/@bangunweb/toko@1/dist/toko.global.js"></script>
<script>
  const toko = BangunWebToko.createToko({ apiUrl: 'https://namatoko.bangunweb.com', publishableKey: 'pk_live_…' });
</script>
```

## Mode contoh

Tanpa `publishableKey`, SDK berjalan dalam **mode contoh**: toko "Toko Contoh" dengan paket, model, login
(sandi apa pun minimal 8 karakter), kode verifikasi `123456`, QR contoh yang otomatis lunas 15 detik kemudian,
dan chat AI contoh. Tidak ada request ke server. Cocok untuk mencoba tampilan dan untuk tes.

## Yang diurus SDK

- Sesi pelanggan di `localStorage` (bisa diganti: `storage: 'session' | 'memory' | adapter`), token diperbarui
  otomatis sebelum kedaluwarsa, aman dipakai di banyak tab (Web Locks + sinkron antartab).
- Masuk Google dengan PKCE + `state` (`auth.loginWithGoogle()` lalu `auth.handleRedirect()` di halaman kembali).
- Galat bertipe `TokoError` (`code`, `status`, `fields`, `retryAfter`, `requestId`).
- Header `X-Mitra-Kit-Version` agar panel mitra bisa menampilkan versi website Anda.
- Kunci rahasia `sk_live_…` hanya untuk server (`secretKey` + `clientIp`); di browser SDK menolak.

Dokumentasi lengkap: https://bangunweb.github.io/mitra-kit/ · API: `openapi.yaml` di repo
[Bangunweb/mitra-kit](https://github.com/Bangunweb/mitra-kit). Lisensi MIT.
