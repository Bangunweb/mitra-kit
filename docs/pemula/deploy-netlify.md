# Deploy ke Netlify

Netlify juga bisa menjalankan template **Next.js** secara gratis.

## 1. Klik tombol Deploy

[![Deploy ke Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Bangunweb/toko-next)

## 2. Hubungkan GitHub dan isi nilai

Netlify menyalin template ke akun GitHub Anda, lalu menanyakan dua isian (diambil dari kartu **Kunci & alamat API** di panel):

- `NEXT_PUBLIC_TOKO_API_URL` → **Alamat API** toko Anda.
- `NEXT_PUBLIC_TOKO_KEY` → **Kunci publik** `pk_live_…`.

![Kartu Kunci & alamat API](/gambar/panel-kunci.png)

Klik **Save & Deploy**. Sesudah selesai, Netlify memberi alamat `https://nama-situs.netlify.app`.

## 3. Daftarkan alamatnya

Lanjut ke **[Daftarkan alamat website](./daftarkan-alamat)**.

::: warning Toko berdomain sendiri
Bila toko Anda memakai domain sendiri (misalnya `tokoanda.com`), jangan menambahkan domain itu atau `www.`-nya di
**Domain management** Netlify: domain toko adalah alamat API. Pakai alamat `*.netlify.app` atau domain/subdomain lain.
Baca **[Toko dengan domain sendiri](./domain-sendiri)**.
:::

::: info Template HTML tanpa build
Untuk template HTML, Anda tidak perlu tombol ini: masuk ke akun Netlify dulu, lalu seret folder hasil ekstrak ZIP ke
[Netlify Drop](https://app.netlify.com/drop) (lihat [Cara tercepat](./cara-tercepat-zip)). Tanpa masuk akun, Netlify
mengunci situs dengan kata sandi sementara sampai Anda mengklaimnya.
:::

::: details Cloudflare Pages
Tombol deploy otomatis untuk Cloudflare Pages belum tersedia. Cara manual: **Workers & Pages → Create → Pages → Upload assets**
lalu unggah folder `toko-html`. Untuk template Next.js gunakan Vercel atau Netlify.
:::
