# Server-side (`sk_live_…`)

Kebanyakan website cukup memakai kunci publik dari browser. Kunci rahasia dibutuhkan bila **server Anda** memanggil API
atas nama pengunjung, misalnya backend sendiri, aplikasi tanpa browser, atau login yang diproses server.

```ts
// HANYA di server (Node, edge function, API route). Jangan pernah di browser.
import { createToko } from '@bangunweb/toko';

// IP pengunjung dari header yang DITULIS platform hosting (lihat tabel di bawah). Contoh ini untuk Vercel.
// JANGAN pakai bagian pertama X-Forwarded-For: nilai itu bisa diisi pengunjung sendiri.
const ipPengunjung = (req: Request) => req.headers.get('x-real-ip') ?? undefined;

export async function POST(req: Request) {
  const toko = createToko({
    apiUrl: process.env.TOKO_API_URL,
    secretKey: process.env.TOKO_SECRET_KEY,                  // sk_live_…
    clientIp: ipPengunjung(req),                             // IP pengunjung asli
    storage: 'memory',
  });
  const { email, password } = await req.json();
  const pelanggan = await toko.auth.login({ email, password });
  return Response.json({ nama: pelanggan.name });
}
```

Aturan:

- Header `X-Toko-Key: sk_live_…` + `X-Client-IP` (wajib untuk endpoint auth; dipakai pembatas laju).
- `X-Client-IP` harus IP yang **ditetapkan hosting Anda**, bukan nilai yang bisa dikarang pengunjung. Bila IP-nya bisa
  dipalsukan, pembatas laju per IP (tebak sandi, daftar massal, lupa sandi) tidak berlaku untuk toko Anda.

### Mengambil IP pengunjung dengan benar

| Hosting / server | Sumber IP yang aman |
| --- | --- |
| Vercel | header `x-real-ip` (ditulis Vercel) |
| Netlify | header `x-nf-client-connection-ip` |
| Di belakang Cloudflare (proxy oranye, server asal hanya menerima IP Cloudflare) | header `CF-Connecting-IP` |
| nginx sebagai proxy | `proxy_set_header X-Real-IP $remote_addr;` lalu baca `x-real-ip` di aplikasi |
| Express / Node di belakang proxy | `app.set('trust proxy', 1)` (jumlah proxy Anda) lalu `req.ip` |

::: danger Jangan ambil bagian pertama X-Forwarded-For
`req.headers['x-forwarded-for'].split(',')[0]` adalah nilai dari **pengunjung**: siapa pun bisa mengirim
`X-Forwarded-For: 1.2.3.4` yang berbeda di tiap request. Bila terpaksa memakai `X-Forwarded-For`, ambil nilai
**paling kanan** yang ditambahkan proxy tepercaya Anda sendiri (lewati sebanyak jumlah proxy Anda).
:::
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

::: tip Server di hosting yang berbagi blok IPv6
Pembatas laju (300 request/menit per toko) menghitung IPv6 per blok **/64**. Beberapa penyedia VPS memberi tiap server
satu alamat dari /64 yang dipakai bersama banyak pelanggan, jadi panggilan **kunci publik** dari server Anda bisa berbagi
kuota dengan server orang lain. Dengan `revalidate: 60` ini jarang terasa. Bila server Anda sering memanggil API
(misalnya tanpa cache), pakai **kunci rahasia**: panggilan `sk_live_…` tanpa `X-Client-IP` dihitung per alamat server
Anda sendiri.
:::
