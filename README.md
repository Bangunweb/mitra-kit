<div align="center">

# BangunWeb Mitra Kit

**Website toko AI Anda sendiri, di hosting mana pun — harga, saldo, QRIS, dan gerbang AI tetap diurus akun mitra BangunWeb.**

[Coba demo](https://bangunweb.github.io/mitra-kit/demo/) ·
[Dokumentasi](https://bangunweb.github.io/mitra-kit/) ·
[Referensi API](https://bangunweb.github.io/mitra-kit/api/) ·
[English](./README.en.md)

[![Deploy ke Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY&envDescription=Alamat%20API%20dan%20kunci%20publik%20dari%20panel%20mitra&envLink=https%3A%2F%2Fbangunweb.github.io%2Fmitra-kit%2Fpemula%2Fdeploy-vercel&project-name=toko-ai&repository-name=toko-ai)
[![Deploy ke Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Bangunweb/toko-next)
[![npm](https://img.shields.io/npm/v/@bangunweb/toko?label=npm&color=3f3ce0)](https://www.npmjs.com/package/@bangunweb/toko)
[![Rilis](https://img.shields.io/github/v/release/Bangunweb/mitra-kit?label=rilis&color=3f3ce0)](https://github.com/Bangunweb/mitra-kit/releases/latest)
[![CI](https://github.com/Bangunweb/mitra-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/Bangunweb/mitra-kit/actions/workflows/ci.yml)
[![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-0e1726)](./LICENSE)

<a href="https://bangunweb.github.io/mitra-kit/demo/"><img src="docs/public/gambar/hero.png" alt="Starter Mitra Kit dengan data toko SumberAI di komputer dan HP" width="820"></a>

</div>

## Tiga jalur, pilih yang paling nyaman

| | Untuk siapa | Caranya |
|---|---|---|
| **1. Unduh ZIP** | pemula, tanpa koding | Panel mitra → Saluran → Website sendiri → **Unduh ZIP siap pakai** → unggah ke cPanel / Netlify Drop / GitHub Pages. Kunci toko sudah terisi. [Panduan](https://bangunweb.github.io/mitra-kit/pemula/cara-tercepat-zip) |
| **2. Deploy 1 klik** | pemula–menengah | Tombol **Deploy ke Vercel / Netlify** di atas → isi alamat API + kunci publik dari panel. [Panduan](https://bangunweb.github.io/mitra-kit/pemula/deploy-vercel) |
| **3. CLI** | pengembang, agen AI | `npx create-bangunweb-toko@latest` → login kode perangkat → pilih toko → `.env.local` terisi otomatis. Butuh Node.js 20.12+ ([nodejs.org](https://nodejs.org), versi LTS). [Mulai cepat](https://bangunweb.github.io/mitra-kit/profesional/mulai-cepat) |

> **Tersedia untuk semua mitra:** menu **Saluran → Website sendiri** di panel mitra.
> Video tutorial 1,5 menit: [bangunweb.com/video/mitra-website-sendiri](https://bangunweb.com/video/mitra-website-sendiri?dari=github-readme).

Sesudah online: daftarkan alamat website di panel, lalu (opsional) alihkan alamat toko ke website baru Anda.
Toko memakai domain sendiri? Domain itu tetap alamat API toko: jangan ubah DNS-nya, pasang website di alamat lain
([Toko dengan domain sendiri](https://bangunweb.github.io/mitra-kit/pemula/domain-sendiri)).

## SDK dalam 10 baris

```ts
import { createToko } from '@bangunweb/toko';

const toko = createToko({ apiUrl: 'https://namatoko.bangunweb.com', publishableKey: 'pk_live_…' });

const { packages } = await toko.store.packages();              // harga final dari server
await toko.auth.login({ email, password });                    // atau auth.loginWithGoogle()
const tagihan = await toko.orders.create({ package: packages[0].slug });
tampilkanQr(tagihan.payment.qris_png_url);
await toko.orders.waitForPayment(tagihan.id);                  // lunas → saldo masuk
const kunci = await toko.keys.create({ name: 'Aplikasi saya' }); // kunci API OpenAI-compatible
for await (const teks of toko.ai.chatStream({ apiKey: kunci.secret, model, messages })) tulis(teks);
```

Tanpa kunci, semuanya berjalan dalam **mode contoh** (kode verifikasi `123456`, QR contoh lunas 15 detik): ideal untuk
mendesain dan untuk agen AI.

## Yang ada di dalamnya

| Bagian | Isi |
|---|---|
| [`packages/toko`](./packages/toko) | SDK `@bangunweb/toko`: TypeScript, 0 dependensi, ESM/CJS/IIFE, sesi otomatis antartab, PKCE Google, QRIS, chat streaming |
| [`packages/create-bangunweb-toko`](./packages/create-bangunweb-toko) | CLI pembuat proyek + login kode perangkat |
| [`starters/next`](./starters/next) | Template Next.js 16 (App Router, React 19, SSR untuk SEO) → repo [`Bangunweb/toko-next`](https://github.com/Bangunweb/toko-next) |
| [`starters/html`](./starters/html) | Template HTML tanpa build, satu `config.js` → repo [`Bangunweb/toko-html`](https://github.com/Bangunweb/toko-html) |
| [`docs`](./docs) | Dokumentasi VitePress: jalur **Pemula** dan **Profesional** |
| [`openapi.yaml`](./openapi.yaml) | Kontrak Storefront API `/toko/v1` (OpenAPI 3.1) |
| [`AGENTS.md`](./AGENTS.md) · [`llms.txt`](./llms.txt) | Panduan untuk Claude Code, Cursor, Lovable, dan agen lain |

## Halaman di kedua template

Beranda · Harga (kupon, nominal bebas) · Model AI · **Layanan (VPS, domain, hosting, GPU, AI Studio)** · Masuk (email + Google) · Daftar (undangan `?ref=`, sumber `?dari=`) ·
Lupa & atur sandi · Verifikasi email · **Dasbor**: ringkasan saldo, isi saldo, tagihan QRIS langsung, riwayat, layanan saya, kunci API,
pemakaian, Chat AI streaming, akun. Responsif HP ke desktop, mode gelap mengikuti sistem, tanpa nama platform di
halaman pelanggan (white-label).

<table>
<tr>
<td><img src="docs/public/gambar/contoh-dasbor-pc.png" alt="Dasbor pelanggan"></td>
<td><img src="docs/public/gambar/contoh-tagihan-pc.png" alt="Tagihan QRIS"></td>
</tr>
<tr>
<td><img src="docs/public/gambar/contoh-chat-pc.png" alt="Chat AI streaming"></td>
<td><img src="docs/public/gambar/nyata-harga-pc.png" alt="Halaman harga"></td>
</tr>
</table>

## Jual lebih dari saldo AI

```ts
const { vps } = await toko.services.catalog();                                   // harga toko Anda, sudah termasuk untung
await toko.orders.create({ type: 'vps', plan: vps.locations[0].plans[0].plan });  // tagihan QRIS
await toko.services.list();                                                      // status, IP, masa aktif
```

VPS, domain, hosting, GPU, dan AI Studio memakai alur bayar yang sama. [Panduan layanan](https://bangunweb.github.io/mitra-kit/profesional/layanan) ·
Bukan JavaScript? [cURL, PHP, Python](https://bangunweb.github.io/mitra-kit/profesional/tanpa-sdk) ·
Laporan penjualan lewat [API & MCP pemilik toko](https://bangunweb.github.io/mitra-kit/profesional/api-pemilik-toko)

## Keamanan singkat

Harga selalu dihitung server · kunci publik `pk_live_` hanya dari alamat terdaftar · kunci rahasia `sk_live_` hanya server ·
token pelanggan 60 menit + refresh berotasi · webhook bertanda tangan HMAC. Detail:
[Sesi & keamanan](https://bangunweb.github.io/mitra-kit/profesional/sesi-dan-keamanan) · Laporkan celah lewat [SECURITY.md](./SECURITY.md).

## Mengembangkan repo ini

```bash
pnpm install
pnpm build && pnpm test          # SDK + CLI
pnpm --filter toko-next dev      # starter Next.js (mode contoh)
pnpm --filter toko-html dev      # starter HTML
pnpm --filter mitra-kit-docs dev # dokumentasi
```

Lihat [CONTRIBUTING.md](./CONTRIBUTING.md). Lisensi [MIT](./LICENSE) © 2026 BangunWeb.
