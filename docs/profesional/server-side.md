# Server-side (`sk_live_…`)

Kebanyakan website cukup memakai kunci publik dari browser. Kunci rahasia dibutuhkan bila **server Anda** memanggil API
atas nama pengunjung, misalnya backend sendiri, aplikasi tanpa browser, atau login yang diproses server.

```ts
// HANYA di server (Node, edge function, API route). Jangan pernah di browser.
import { createToko } from '@bangunweb/toko';

export async function POST(req: Request) {
  const toko = createToko({
    apiUrl: process.env.TOKO_API_URL,
    secretKey: process.env.TOKO_SECRET_KEY,                  // sk_live_…
    clientIp: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim(), // IP pengunjung asli
    storage: 'memory',
  });
  const { email, password } = await req.json();
  const pelanggan = await toko.auth.login({ email, password });
  return Response.json({ nama: pelanggan.name });
}
```

Aturan:

- Header `X-Toko-Key: sk_live_…` + `X-Client-IP` (wajib untuk endpoint auth; dipakai pembatas laju).
- Request ber-`Origin` dengan `sk_` ditolak `403 secret_key_in_browser`.
- Buat/ganti/hapus kunci rahasia di panel (**Kunci & alamat API**). Kunci tampil **sekali**.

## SSR tanpa kunci rahasia

`GET /store`, `/packages`, `/models` boleh dipanggil dari server dengan **kunci publik** tanpa `Origin`. Template Next.js
memakai ini di `src/inti/server.ts` untuk SEO dengan `revalidate: 60`:

```ts
const toko = createToko({
  apiUrl, publishableKey, storage: 'memory',
  fetch: (url, init) => fetch(url, { ...init, next: { revalidate: 60 } }),
});
```
