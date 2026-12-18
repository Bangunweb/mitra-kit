# Quick start (English)

**BangunWeb Mitra Kit** lets BangunWeb AI-store partners run their own storefront website on any hosting while pricing,
customer balances, QRIS payments, the AI gateway, and partner margins stay handled by their partner account.

## Start

<!-- STATUS-NPM: remove once the packages are on npm. -->
::: warning npm status: not published yet
`@bangunweb/toko` and `create-bangunweb-toko` are **not on npm yet**, so `npx create-bangunweb-toko@latest`,
`npm install @bangunweb/toko`, and the jsDelivr CDN URL return **404** for now. What works today: the one-click deploy
buttons below, the GitHub templates ([toko-next](https://github.com/Bangunweb/toko-next) /
[toko-html](https://github.com/Bangunweb/toko-html)), the ready-made HTML ZIP from the partner panel,
`npm install https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.0/bangunweb-toko-1.0.0.tgz`, and
`npx https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.0/create-bangunweb-toko-1.0.0.tgz my-store --template html`.
:::

```bash
npx create-bangunweb-toko@latest my-store      # pick Next.js or plain HTML, sign in with a device code
cd my-store && npm run dev
```

Or deploy the Next.js template in one click:
[Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY) ·
[Netlify](https://app.netlify.com/start/deploy?repository=https://github.com/Bangunweb/toko-next).
Then add your site's origin in the partner panel (**Saluran → Website sendiri → Alamat website yang diizinkan**).

Store on its own domain (e.g. `yourstore.com`)? That domain stays the store's API address (`/toko/v1`), AI gateway (`/v1`),
QRIS payment page, and Google sign-in. Do **not** point its DNS (or `www.`) to your new hosting: host the site on another
address (`*.vercel.app`, another domain, or a subdomain such as `web.yourstore.com`). Details:
[Toko dengan domain sendiri](/pemula/domain-sendiri).

Without keys everything runs in **demo mode** (sample data, verification code `123456`, sample QR paid after 15 s).

## SDK

```ts
import { createToko } from '@bangunweb/toko';

const toko = createToko({ apiUrl: 'https://yourstore.bangunweb.com', publishableKey: 'pk_live_…' });
const store = await toko.store.get();
const { packages } = await toko.store.packages();          // final prices from the server
await toko.auth.login({ email, password });               // or auth.loginWithGoogle() + auth.handleRedirect()
const order = await toko.orders.create({ package: packages[0].slug });
// <img src={order.payment.qris_png_url}>
const done = await toko.orders.waitForPayment(order.id);
const key = await toko.keys.create({ name: 'My app' });   // OpenAI-compatible key for store.ai_base_url
for await (const chunk of toko.ai.chatStream({ apiKey: key.secret, model: 'deepseek-v4-flash', messages })) print(chunk);
```

Zero dependencies, ESM/CJS/IIFE, Node ≥ 20, Deno, Bun, edge. Sessions (60-min access token + rotating refresh token) are
refreshed automatically and synced across tabs. Errors are `TokoError` with Indonesian, customer-safe messages.

- `pk_live_…` publishable key: browser, registered origins only (`localhost` always allowed).
- `sk_live_…` secret key: server only, with `X-Client-IP`. Rejected when an `Origin` header is present.
- Webhooks: `BW-Signature: t=<unix>,v1=<hex HMAC-SHA256(whsec, "<t>.<raw body>")>`, reject if older than 5 minutes,
  deduplicate by event `id`. Examples (Node/PHP/Python): [Webhook](/profesional/webhook).

API reference: [OpenAPI (Redoc)](https://bangunweb.github.io/mitra-kit/api/) · Full docs are in Indonesian:
[Profesional](/profesional/mulai-cepat).
