# Deploy ke Vercel

Vercel menjalankan template **Next.js** secara gratis untuk toko kecil-menengah. Anda butuh akun GitHub (gratis).

## 1. Klik tombol Deploy

[![Deploy ke Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FBangunweb%2Ftoko-next&env=NEXT_PUBLIC_TOKO_API_URL,NEXT_PUBLIC_TOKO_KEY&envDescription=Alamat%20API%20dan%20kunci%20publik%20dari%20panel%20mitra&envLink=https%3A%2F%2Fbangunweb.github.io%2Fmitra-kit%2Fpemula%2Fdeploy-vercel&project-name=toko-ai&repository-name=toko-ai)

Tombol yang sama ada di panel: **Saluran → Website sendiri → Deploy ke Vercel**.

## 2. Masuk dan beri nama repositori

Vercel meminta masuk dengan GitHub lalu membuat salinan template ke akun Anda (nama bawaan `toko-ai`). Biarkan **Private** atau
**Public**, keduanya boleh.

## 3. Isi dua nilai dari panel

Vercel menanyakan dua isian. Bila Anda menekan **Deploy ke Vercel** dari panel, nilai milik toko Anda sudah ditulis di
keterangan di atas isian itu: tinggal salin. Nilai yang sama ada di kartu **Kunci & alamat API** di panel:

![Kartu Kunci & alamat API](/gambar/panel-kunci.png)

| Isian di Vercel | Isi dengan |
|---|---|
| `NEXT_PUBLIC_TOKO_API_URL` | **Alamat API**, misalnya `https://namatoko.bangunweb.com` (toko berdomain sendiri: `https://tokoanda.com`) |
| `NEXT_PUBLIC_TOKO_KEY` | **Kunci publik** `pk_live_…` (tekan **Buat kunci publik** bila belum ada) |

Isian paling atas (**Repository Name** / nama proyek) hanya nama penyimpanan di GitHub dan Vercel: biarkan bawaan atau isi bebas, tidak berpengaruh ke toko. Yang menentukan toko tersambung hanya dua isian di atas.

Klik **Deploy** dan tunggu sekitar 1–2 menit.

## 4. Daftarkan alamatnya

Vercel memberi alamat seperti `https://toko-ai-anda.vercel.app`. Daftarkan alamat itu di panel:
**[Daftarkan alamat website](./daftarkan-alamat)**. Sebelum didaftarkan, website menampilkan pita merah
"Website ini belum tersambung ke toko" (template lama: "Toko sedang disiapkan"). Panel juga menampilkan alamat yang
mencoba tersambung beserta tombol **Izinkan**: tekan tombol itu, tunggu sekitar 1 menit, lalu muat ulang website.

::: warning Memasang domain di Vercel
Boleh memakai domain atau subdomain **lain**: Vercel → **Settings → Domains → Add**, ikuti petunjuk DNS, lalu daftarkan
juga alamat itu di panel.

Bila toko Anda sudah memakai domain sendiri (misalnya `tokoanda.com`), **jangan** menambahkan `tokoanda.com` atau
`www.tokoanda.com` ke Vercel. Domain itu adalah alamat API toko: bila dipindah, pembayaran QRIS, login Google, dan kunci API
semua pelanggan berhenti bekerja. Baca **[Toko dengan domain sendiri](./domain-sendiri)**.
:::

## Salah isi atau ingin mengganti kunci

Tidak perlu membuat proyek baru:

1. Vercel → buka proyek → **Settings → Environment Variables**.
2. Ubah nilai `NEXT_PUBLIC_TOKO_API_URL` atau `NEXT_PUBLIC_TOKO_KEY`, lalu **Save**.
3. Tab **Deployments** → titik tiga di deploy paling atas → **Redeploy**.

Nilai `NEXT_PUBLIC_*` ditanam saat build, jadi wajib deploy ulang. Cara mengenali isian yang salah:

| Yang terlihat di website | Artinya |
|---|---|
| "Alamat API (apiUrl) tidak valid" di log deploy, isi toko kosong | Alamat API salah ketik. Contoh yang benar: `https://namatoko.bangunweb.com` |
| Pita "Mode contoh: data bukan sungguhan" | Dua isian kosong atau belum ter-deploy ulang |
| "Kunci toko tidak valid" | Kunci salah salin, atau alamat API bukan milik toko pemilik kunci |
| "Website ini belum tersambung ke toko" / "Toko sedang disiapkan" | Isian **sudah benar**, alamat website belum didaftarkan di panel |

::: tip Domain sendiri di Vercel tampil "DEPLOYMENT_NOT_FOUND"
Domain sudah diarahkan ke Vercel tetapi belum dipasang di proyek (atau proyek lama sudah dihapus). Buka proyek →
**Settings → Domains → Add**, masukkan domain itu, lalu pastikan alamatnya juga terdaftar di panel.
:::
