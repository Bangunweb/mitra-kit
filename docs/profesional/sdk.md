# SDK `@bangunweb/toko`

TypeScript, **0 dependensi**, ESM + CJS + IIFE (global `BangunWebToko`, ±13 KB gzip). Berjalan di browser modern,
Node ≥ 20, Deno, Bun, dan edge runtime.

```ts
import { createToko } from '@bangunweb/toko';
const toko = createToko({ apiUrl, publishableKey });
```

## Opsi `createToko`

| Opsi | Tipe | Keterangan |
|---|---|---|
| `apiUrl` | `string` | Alamat toko dari panel, mis. `https://sumberai.web.id` (boleh dengan `/toko/v1` atau `/v1`, dinormalkan) |
| `publishableKey` | `string` | `pk_live_…`. Tanpa ini (dan tanpa `secretKey`) → **mode contoh** |
| `secretKey` | `string` | `sk_live_…` **khusus server**. Di browser SDK melempar `secret_key_in_browser` |
| `clientIp` | `string` | IP pengunjung asli (dipakai bersama `secretKey`, header `X-Client-IP`) |
| `demo` | `boolean` | Paksa mode contoh |
| `storage` | `'local' \| 'session' \| 'memory' \| StorageAdapter` | Tempat sesi. Bawaan `local` (browser), `memory` (server) |
| `storageKey` | `string` | Awalan kunci storage |
| `fetch` | `typeof fetch` | Ganti `fetch` (mis. Next.js `next: { revalidate }`) |
| `timeoutMs` | `number` | Batas waktu tiap panggilan, termasuk ulangan GET. Bawaan 15000 |
| `retries` | `number` | Ulangan GET bila gagal jaringan/habis waktu (jeda acak 200–500 ms, tetap dalam `timeoutMs`). Bawaan 1, `0` = tanpa ulang. POST/PATCH/DELETE tidak pernah diulang |
| `appVersion` | `string` | Mis. `toko-next/1.0.0`, ikut di header `X-Mitra-Kit-Version` |
| `onSessionChange` | `(s) => void` | Dipanggil saat masuk/keluar/refresh |

## `toko.store` — data publik (memo 60 detik)

```ts
const store = await toko.store.get();          // nama, logo, warna, kontak, fitur, ai_base_url, balance_unit
const { packages, custom_amount, coupons_enabled } = await toko.store.packages();
const models = await toko.store.models({ kind: 'text' }); // 'text' | 'image' | 'audio' | 'video' | 'embedding'
const kupon = await toko.store.checkCoupon('HEMAT10', 'hemat-50'); // { valid, total, … }
```

Harga di `Package` sudah final (`price`, `fee` biaya QRIS, `total`). **Jangan pernah menghitung harga sendiri.**

Model teks memakai `input_per_million`/`output_per_million`. Model musik, suara, dan video memakai `price` + `unit_label`
(mis. `Rp6.703 per video`) dan punya `category` (`music` | `speech` | `video`); lihat
[Harga model](./api-referensi#harga-model-per-token-dan-per-satuan).

## `toko.auth`

```ts
await toko.auth.register({ name, email, password, referral: '?ref', source: '?dari' });
await toko.auth.login({ email, password });
await toko.auth.verifyEmail('123456');
await toko.auth.resendVerification();
await toko.auth.forgotPassword(email);                 // selalu sukses (tidak membocorkan email terdaftar)
await toko.auth.resetPassword({ token, password });    // langsung masuk
await toko.auth.loginWithGoogle({ returnTo, referral, source }); // navigasi ke Google (referral/source opsional)
await toko.auth.handleRedirect();                      // di halaman kembali → Customer | null
await toko.auth.logout({ all: true });                 // selalu hapus sesi lokal

toko.auth.session();      // { customer, expiresAt } | null  (sinkron)
toko.auth.isLoggedIn();
const lepas = toko.auth.onChange((s) => render(s)); // termasuk perubahan dari tab lain
await toko.auth.ready();  // tunggu storage async dimuat
```

`register` aman diulang: bila jawabannya hilang (`timeout` / `network_error`) padahal akun sudah dibuat, panggil
`register` lagi dengan email + sandi yang sama. Dalam 30 menit server menjawab sesi baru (bukan `email_taken`) dan
tidak memakai kuota daftar. SDK sendiri tidak mengulang POST otomatis.

## `toko.me`

```ts
const saya = await toko.me.get();                // saldo: saya.balance.display, days_left
await toko.me.update({ name: 'Budi' });
const pakai = await toko.me.usage({ days: 30 }); // by_day, by_model
```

## `toko.keys` — kunci API pelanggan (gerbang AI)

```ts
const daftar = await toko.keys.list();            // masked
const baru = await toko.keys.create({ name: 'Laptop', tokenLimit: null });
baru.secret;                                       // tampil SEKALI
await toko.keys.revoke(baru.id);
```

## `toko.orders` — pembelian saldo

```ts
const o = await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10' });
// atau nominal bebas: { amount: 25000 }
o.payment.qris_png_url;  // <img src> bertanda tangan
const akhir = await toko.orders.waitForPayment(o.id, { onUpdate, signal, timeoutMs });
await toko.orders.cancel(o.id);
const { orders, hasMore } = await toko.orders.list({ limit: 20, before: lastId });   // type: 'all' = termasuk layanan
```

Lihat [Pembayaran QRIS](./pembayaran-qris).

## `toko.events` — hadiah token

```ts
const { events, history } = await toko.events.list();       // hadiah & check-in harian yang bisa diambil
await toko.events.claim(events[0].id);                      // { title, tokens, display_value, balance }
await toko.events.redeem('NATAL2026');                      // tukar kode
```

Banner, popup, dan bonus yang sedang tayang ada di `store.promotions`. Lihat [Hadiah token & promosi](./hadiah).

## `toko.services` — VPS, domain, hosting, GPU, Studio

```ts
await toko.services.catalog({ type: 'vps' });               // harga; tanpa type = semua yang dijual
await toko.services.searchDomains('tokoanda');              // { name, results }
await toko.services.list({ type: 'vps' });                  // milik pelanggan
await toko.services.get('vps', id);                         // + renewal_options
await toko.services.action('vps', id, 'reboot');            // yang ada di service.actions
await toko.services.portalLink({ type: 'studio' });         // tautan masuk sekali pakai (60 detik)
await toko.orders.create({ type: 'vps', plan, period });    // pesan; service_id = perpanjang
```

Penjelasan lengkap: [Jual layanan](./layanan).

## `toko.request` — endpoint `/me/*` lain

```ts
const v = await toko.request('GET', '/me/studio/videos/202612241549-31189d');
await toko.request('POST', '/me/studio/videos', { body: { prompt: 'Iklan kopi' }, idempotencyKey: crypto.randomUUID() });
```

Untuk endpoint yang belum punya metode sendiri, misalnya [AI Studio](./studio). Token pelanggan dan galat ditangani seperti metode lain.

## `toko.ai`

```ts
const base = await toko.ai.baseUrl(); // = store.ai_base_url (OpenAI-compatible)
for await (const potongan of toko.ai.chatStream({ apiKey, model, messages, signal })) tulis(potongan);
// v1.6: musik, suara, video
const r = await toko.ai.gateway({ apiKey, path: '/audio/speech', body: { model: 'eleven-v4', input: 'Halo' } });
const audio = await r.blob();
```

Lihat [Chat AI streaming](./chat-ai-streaming) dan [Lagu, video & suara](./media).

## Galat

Semua galat adalah `TokoError` dengan `code`, `status`, `message` (bahasa Indonesia, aman ditampilkan), `fields` (per isian),
`retryAfter` (detik), `requestId`.

```ts
import { isTokoError } from '@bangunweb/toko';
try { … } catch (e) {
  if (isTokoError(e) && e.code === 'email_unverified') arahkanKeVerifikasi();
  else tampilkan(e.message);
}
```

Daftar lengkap: [Kode galat](./galat). Klien wajib menerima kode baru yang belum dikenal (perlakukan seperti `internal`).

## Ekspor lain

`VERSION`, `isTokoError`, `headerVersi`, `normalizeApiUrl`, `pkceChallenge`, `memoryStorage`, dan semua tipe
(`Store`, `Package`, `PackageList`, `Model`, `Customer`, `Balance`, `Usage`, `ApiKey`, `ApiKeyCreated`, `Order`,
`OrderStatus`, `CouponResult`, `ChatMessage`, `SessionInfo`, `WebhookEvent`, …).
