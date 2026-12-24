---
layout: home
title: Mitra Kit
hero:
  name: Website toko AI Anda sendiri
  text: Tampilan bebas, sistem tetap jalan.
  tagline: Buat website toko di hosting mana pun. Harga, saldo pelanggan, pembayaran QRIS, gerbang AI, dan untung mitra tetap diproses otomatis oleh akun mitra BangunWeb Anda.
  image:
    src: /gambar/hero.png
    alt: Contoh website toko dari starter Mitra Kit di komputer dan HP
  actions:
    - theme: brand
      text: Pemula (tanpa koding)
      link: /pemula/
    - theme: alt
      text: Profesional (SDK & API)
      link: /profesional/mulai-cepat
    - theme: alt
      text: Lihat demo
      link: https://bangunweb.github.io/mitra-kit/demo/
features:
  - title: Pemula — 10 menit, tanpa koding
    details: Unduh ZIP siap pakai dari panel (kunci toko sudah terisi) lalu unggah ke hosting, atau klik Deploy ke Vercel dan tempel dua nilai dari panel.
    link: /pemula/cara-tercepat-zip
    linkText: Mulai dari ZIP
  - title: Profesional — SDK TypeScript
    details: "@bangunweb/toko tanpa dependensi: data toko, daftar/masuk, Google, QRIS, kunci API, chat AI streaming, webhook bertanda tangan."
    link: /profesional/sdk
    linkText: Baca SDK
  - title: Jual VPS, domain, hosting, GPU, Studio
    details: Bukan cuma saldo AI. Pelanggan memilih, membayar QRIS, dan mengelola layanannya di website Anda. Untung per produk Anda yang atur.
    link: /profesional/layanan
    linkText: Cara kerjanya
  - title: Aplikasi Android & desktop
    details: Website yang sama menjadi APK, Windows, macOS, dan Linux dengan nama dan ikon Anda. Bisa dibuat lewat GitHub tanpa memasang apa pun.
    link: /pemula/aplikasi
    linkText: Cara membuat
  - title: Bahasa apa pun
    details: Storefront API berupa JSON biasa. Contoh siap salin untuk cURL, PHP, dan Python, plus openapi.yaml untuk Postman.
    link: /profesional/tanpa-sdk
    linkText: Tanpa SDK
  - title: Ramah agen AI
    details: AGENTS.md, llms.txt, openapi.yaml, dan mode contoh membuat Claude Code, Cursor, atau Lovable bisa mengubah tampilan tanpa merusak logika.
    link: /pemula/pakai-ai
    linkText: Prompt siap pakai
  - title: Aman sejak awal
    details: Harga selalu dihitung server, kunci publik terikat alamat website, token pelanggan pendek dan diputar, kunci rahasia tidak pernah di browser.
    link: /profesional/sesi-dan-keamanan
    linkText: Model keamanan
---

## Yang Anda dapat

| | Next.js (`toko-next`) | HTML polos (`toko-html`) |
|---|---|---|
| Cocok untuk | Vercel, Netlify, VPS, pengembang | cPanel, Netlify Drop, GitHub Pages, Cloudflare Pages, pemula |
| Build | `npm run build` | tidak perlu |
| Kunci toko | variabel `NEXT_PUBLIC_TOKO_*` | satu berkas `config.js` |
| Halaman | beranda, harga, model AI, layanan, masuk/daftar (termasuk Google), lupa & atur sandi, verifikasi email, dasbor, isi saldo, tagihan QRIS, riwayat, layanan saya, kunci API, pemakaian, chat AI, akun | sama |
| SEO | data toko dirender di server | dirender di browser |

<div class="berdampingan">

![Dasbor pelanggan](/gambar/contoh-dasbor-pc.png)

![Tagihan QRIS](/gambar/contoh-tagihan-pc.png)

</div>
