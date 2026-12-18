# create-bangunweb-toko

Buat website toko AI mitra BangunWeb dalam satu perintah.

```bash
npx create-bangunweb-toko@latest
```

Langkahnya: pilih nama folder dan jenis website (Next.js atau HTML polos), masuk ke akun BangunWeb lewat
browser (kode perangkat), pilih toko, selesai. Alamat toko dan kunci publik langsung ditulis ke `.env.local`
(Next.js) atau `config.js` (HTML). Alamat `localhost` otomatis diizinkan untuk pengembangan.

```text
npx create-bangunweb-toko@latest [folder] [opsi]

  -t, --template <next|html>  Next.js (Vercel/Netlify/VPS) atau HTML polos (tanpa build)
  -s, --store <id>            Nomor toko yang disambungkan
      --no-login              Lewati login: proyek berjalan dalam mode contoh
  -y, --yes                   Pakai jawaban bawaan
      --no-open               Jangan buka browser otomatis
```

Token login hanya disimpan di memori selama perintah berjalan dan hanya bisa membaca daftar toko serta membuat
kunci publik. Kunci rahasia, alamat website, dan webhook diatur di panel mitra.

Dokumentasi: https://bangunweb.github.io/mitra-kit/ · Lisensi MIT.
