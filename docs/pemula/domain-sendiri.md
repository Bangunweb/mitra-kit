# Toko dengan domain sendiri

Bila toko Anda memakai domain sendiri (misalnya `tokoanda.com`, bukan `namatoko.bangunweb.com`), **domain itu tetap
menjadi alamat toko di server kami**, juga sesudah Anda memakai Website sendiri. Di domain itulah berjalan:

- **Alamat API** website Anda (`https://tokoanda.com/toko/v1`). Nilai ini yang tertulis di kartu **Kunci & alamat API**.
- **Gerbang AI** (`https://tokoanda.com/v1`) yang dipakai kunci API **semua pelanggan** Anda.
- **Halaman pembayaran QRIS** (`/bayar`) dan **login Google**.

::: danger Jangan pindahkan domain toko ke hosting lain
Jangan mengarahkan `tokoanda.com` maupun `www.tokoanda.com` ke Vercel, Netlify, cPanel, atau hosting lain, dan jangan
menambahkannya di menu **Domains** hosting. Bila domain toko pindah, website baru Anda, pembayaran QRIS, login Google,
dan kunci API semua pelanggan langsung berhenti bekerja.
:::

## Website Anda memakai alamat lain

Website sendiri harus berada di alamat yang **berbeda** dari domain toko. Panel menolak `tokoanda.com` dan
`www.tokoanda.com` dengan pesan "Alamat website harus berbeda dengan alamat toko ini." Pilih salah satu:

| Pilihan | Contoh alamat website | Cara |
|---|---|---|
| Alamat gratis dari hosting | `https://tokoanda.vercel.app`, `https://tokoanda.netlify.app` | Paling mudah, tanpa mengatur DNS. Langsung didapat sesudah deploy. |
| Domain lain milik Anda | `https://tokoanda.id` | Tambahkan di menu **Domains** hosting, lalu atur DNS di tempat Anda membeli domain **itu** (bukan domain toko). |
| Subdomain dari domain toko | `https://web.tokoanda.com` | DNS domain toko dikelola BangunWeb, jadi tidak bisa Anda ubah sendiri. Tanyakan di grup mitra; sebutkan subdomain yang diinginkan dan tujuan DNS yang diminta hosting. |

## Contoh lengkap

Toko memakai domain `tokoanda.com`, website dibuat di Vercel:

1. Deploy template, misalnya lewat [Deploy ke Vercel](./deploy-vercel). Isi `NEXT_PUBLIC_TOKO_API_URL` dengan
   `https://tokoanda.com` (alamat API, **tetap** domain toko) dan `NEXT_PUBLIC_TOKO_KEY` dengan kunci publik.
2. Vercel memberi alamat `https://tokoanda.vercel.app`. Daftarkan alamat itu di
   **[Alamat website yang diizinkan](./daftarkan-alamat)**.
3. **[Aktifkan Website sendiri](./aktifkan-website-sendiri)** dengan alamat website `https://tokoanda.vercel.app`.

Hasilnya:

| Pengunjung membuka | Yang terjadi |
|---|---|
| `tokoanda.com/harga` | dialihkan ke `tokoanda.vercel.app/harga` |
| `tokoanda.com/artikel/…`, `tokoanda.com/model/nama-model`, panduan, kontak, halaman buatan Anda | tetap di `tokoanda.com` (tampilan bawaan, supaya tidak hilang dari Google) |
| `tokoanda.com/bayar/…`, login Google | tetap di `tokoanda.com` |
| `tokoanda.com/toko/v1/…`, `tokoanda.com/v1/…` | tetap di `tokoanda.com` (API website dan gerbang AI) |

Domain toko tetap bisa Anda pakai di kartu nama dan iklan: pengunjungnya otomatis sampai ke website baru Anda.
