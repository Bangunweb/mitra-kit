# BangunWeb Mitra Kit

**Your own AI-store website on any hosting, while pricing, balances, QRIS payments, and the AI gateway stay handled by your
BangunWeb partner account.**

[Live demo](https://bangunweb.github.io/mitra-kit/demo/) · [Docs (Indonesian)](https://bangunweb.github.io/mitra-kit/) ·
[English quick start](https://bangunweb.github.io/mitra-kit/en/) · [API reference](https://bangunweb.github.io/mitra-kit/api/)

## Start

> **npm status:** `@bangunweb/toko` and `create-bangunweb-toko` are awaiting publication on npm. Until then the Deploy buttons and
> the HTML ZIP work fully (the Next template installs the SDK from the GitHub Release asset), but `npx` does not yet
> (use `npx https://github.com/Bangunweb/mitra-kit/releases/download/v1.0.0/create-bangunweb-toko-1.0.0.tgz my-store --template html` meanwhile).

```bash
npx create-bangunweb-toko@latest my-store
```

Choose **Next.js** or **plain HTML**, sign in with a device code, pick your store, and the CLI writes `.env.local` /
`config.js` for you. Or use the **Deploy to Vercel / Netlify** buttons in the main README, or download the ready-made HTML
ZIP from the partner panel (Saluran → Website sendiri).
The “Website sendiri” menu is being rolled out gradually; if your panel does not show it yet, ask in the partner group.

## SDK

```ts
import { createToko } from '@bangunweb/toko';
const toko = createToko({ apiUrl: 'https://yourstore.bangunweb.com', publishableKey: 'pk_live_…' });
const { packages } = await toko.store.packages();
await toko.auth.login({ email, password });
const order = await toko.orders.create({ package: packages[0].slug });
await toko.orders.waitForPayment(order.id);
```

Zero dependencies, ESM/CJS/IIFE, browser + Node ≥ 18 + Deno + Bun + edge. Demo mode works without any key.

## Repository

`packages/toko` (SDK) · `packages/create-bangunweb-toko` (CLI) · `starters/next` · `starters/html` · `docs` (VitePress) ·
`openapi.yaml` (Storefront API `/toko/v1`) · `AGENTS.md` / `llms.txt` for AI coding agents.

MIT © 2026 BangunWeb
