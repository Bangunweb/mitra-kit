# Catatan rilis

Semua paket (`@bangunweb/toko`, `create-bangunweb-toko`, `toko-next`, `toko-html`) memakai satu nomor versi.
Rincian per paket ada di `CHANGELOG.md` masing-masing (dibuat changesets).

## 1.6.0 — Lagu, video & suara

- **Halaman baru Dasbor → Lagu, video & suara** di kedua template: pelanggan membuat lagu, suara (TTS), dan video AI langsung
  dari website Anda. Model dan harga dari toko Anda, perkiraan biaya tampil sebelum membuat, hasil tersimpan di perangkat
  dan bisa diunduh, video boleh ditinggal. Detail model musik/suara/video kini punya tombol **Buat … sekarang**.
  [Panduan](https://bangunweb.github.io/mitra-kit/profesional/media)
- **SDK**: `toko.ai.gateway({ apiKey, path, body })` untuk `/music/generations`, `/audio/speech`, `/videos/*`. Mode contoh ikut
  menjawab (nada contoh, video contoh ±6 detik).
- Tidak mau menampilkannya: `fitur: { media: false }`. Keluar akun juga menghapus hasil media dari perangkat.

**Memperbarui**: HTML cukup menggabungkan PR pembaruan `inti/` lalu menyalin folder `dasbor/media/` dari template (atau unduh
ZIP baru di panel). Next.js: salin `src/app/dasbor/media`, `src/tema/halaman/dasbor/Media.tsx`, dan menu di `src/tema/KerangkaDasbor.tsx`.

## 1.5.1 — perbaikan

- `tambah-aplikasi` kini mengisi ID aplikasi otomatis pada website yang berasal dari ZIP panel.

## 1.5.0 — aplikasi Android & desktop, semua pengaturan, hadiah

- **Aplikasi sendiri**: folder `aplikasi/` membuat APK + AAB Android dan pemasang Windows, macOS, Linux dengan nama, ikon, dan warna
  Anda. Di komputer sendiri, atau lewat GitHub Actions tanpa memasang apa pun. Website yang sudah ada:
  `npx create-bangunweb-toko@latest tambah-aplikasi`. [Panduan](https://bangunweb.github.io/mitra-kit/pemula/aplikasi)
- **Semua pengaturan di satu berkas** (`tema/tema.js`, `src/tema/tema.ts`): merek, terang/gelap, menu, susunan beranda, spanduk gambar
  terjadwal, fitur, pengumuman, kontak dan media sosial, tombol WhatsApp, nominal cepat, model dan arahan Chat AI, GA4/GTM/Meta/TikTok.
  [Daftar lengkap](https://bangunweb.github.io/mitra-kit/profesional/pengaturan)
- **Hadiah**: halaman Hadiah (event, check-in harian, tukar kode) dan `toko.events`. Banner, popup bergambar, bonus akun baru, dan bonus isi
  saldo dari panel mitra kini ikut tampil. Tidak mau? `fitur: { promosi_panel: false }`.
- **Storefront API 1.4** (hanya tambahan): `/me/events`, `store.promotions`, dan masuk Google dari aplikasi.
- Next.js: `next.config.mjs` menjadi `next.config.ts` (CSP mengikuti analitik yang diisi).

**Memperbarui website lama**: HTML cukup menggabungkan PR pembaruan `inti/`, lalu menambah pengaturan yang diinginkan ke `tema/tema.js`.
Next.js: tampilan baru ada di `src/tema` dan `src/app`, jadi salin dari template bila ingin memakainya.

## API server, 24 Des 2026 (tanpa versi paket baru)

- **Video AI** lewat API: `type: "video_ai"` di `/me/studio/videos` dan `/me/studio/video-ai/enhance` untuk melihat rancangan dulu.
- **Webhook** `studio.video.completed` dan `studio.video.failed`. Centang di panel → Saluran → Website sendiri → Webhook.

## 1.4.0 — AI Studio lewat API

- **Storefront API 1.3** (hanya tambahan): `/me/studio/*`. Perkiraan biaya, buat video, pantau status, unduh, revisi, versi, naskah, dan
  tautan bagikan, langsung dari website atau aplikasi Anda. Harga dan alamat video memakai toko Anda.
- **SDK**: `toko.request(method, '/me/…', { body, idempotencyKey })` untuk endpoint yang belum punya metode sendiri.
- **Dokumentasi baru**: [AI Studio lewat API](https://bangunweb.github.io/mitra-kit/profesional/studio) berisi daftar endpoint dan contoh.

Template tidak berubah; memperbarui hanya perlu bila Anda ingin memakai `toko.request()`.

## 1.3.1 — perbaikan

- **Tidak ada tagihan ganda**: kunci pesanan dipertahankan saat server sibuk atau jaringan putus, dan diganti bila pilihan berubah.
- **Pilihan tamu tidak hilang** saat harus mendaftar dulu: sesudah verifikasi (atau lewat Google) kembali ke paket yang dipilih.
- **QR kedaluwarsa** diambil ulang sampai berganti; tombol Kembali di HP tidak lagi menampilkan tagihan beku.
- Chat yang dihapus saat jawaban masih mengalir tidak muncul lagi. Templat GPU selalu cocok dengan kartu yang dipilih.
- Alamat API tanpa `https://` diterima; isian yang salah tidak lagi menggagalkan build Next.js (alasannya ada di log deploy).
- **SDK**: `waitForPayment` berhenti pada jawaban 4xx apa pun. **CLI**: gangguan server sesaat tidak membatalkan login.
- **Keamanan contoh webhook PHP**: `WEBHOOK_SECRET` yang belum diatur kini ditolak. Bila Anda menyalin contoh lama, tambahkan pemeriksaan itu.

Cara memperbarui dari v1.3.0:

- **HTML**: ganti folder `inti/`.
- **Next.js**: gabungkan PR pembaruan, lalu salin dari template: `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `src/tema/DialogLayanan.tsx`,
  `src/tema/halaman/Daftar.tsx`, `Verifikasi.tsx`, `Layanan.tsx`, `dasbor/Chat.tsx`, `dasbor/Tagihan.tsx`.

## 1.3.0 — jual layanan di website sendiri

- **Halaman Layanan** (VPS, domain, hosting, GPU, AI Studio) dan **Dasbor → Layanan saya** di kedua template. Pelanggan memilih, membayar
  QRIS, melihat status, memperpanjang, mengatur sandi, dan menyalakan/mematikan VPS tanpa keluar dari website Anda. Hanya tampil bila toko menjualnya.
- **Storefront API 1.2** (hanya tambahan): `GET /services`, `GET /services/domains`, `GET /me/services`, `GET /me/services/{type}/{id}`,
  `POST /me/services/{type}/{id}/actions`, `POST /me/services/link`. `POST /me/orders` menerima `type` layanan; pesanan membawa `type`, `title`, `service`.
- **SDK**: `toko.services.*`, `orders.create({ type, … })`, `orders.list({ type: 'all' })`, opsi `clientUserAgent`.
- **Webhook** `service.active`: layanan baru siap dipakai.
- **Dokumentasi baru**: Jual layanan, Tanpa SDK (cURL, PHP, Python), API & MCP pemilik toko.

Cara memperbarui dari v1.2:

- **HTML**: ganti folder `inti/`, salin folder `layanan/` dan `dasbor/layanan/`, lalu tambahkan `layanan: true,` di `tema/tema.js`
  (di dalam `window.TOKO_TEMA`). Tanpa langkah terakhir, menu Layanan tetap membuka alamat toko seperti sebelumnya.
- **Next.js**: gabungkan PR pembaruan, lalu salin dari template: `src/app/layanan/`, `src/app/dasbor/layanan/`,
  `src/tema/DialogLayanan.tsx`, `src/tema/halaman/Layanan.tsx`, `src/tema/halaman/dasbor/LayananSaya.tsx`, `Riwayat.tsx`, `DaftarTagihan.tsx`,
  `Tagihan.tsx`, `src/tema/Etalase.tsx`, `Kepala.tsx`, `Kaki.tsx`, `KerangkaDasbor.tsx`.

## 1.2.0 — menu Layanan

- **Menu Layanan otomatis**: toko yang menjual VPS, domain, hosting, atau AI Studio (panel → Layanan & Studio) kini punya menu
  "Layanan" di menu atas, menu HP, dan kaki halaman. Toko yang tidak menjual tidak melihat perubahan apa pun.
- **API**: `GET /toko/v1/store` membawa `services_url` dan `services` (hanya tambahan).
- Perbaikan di server: pelanggan website sendiri kini bisa menyelesaikan pesanan layanan (dulu dialihkan kembali ke website
  sebelum sempat masuk). Berlaku untuk semua versi template.

Cara memperbarui: **HTML** ganti folder `inti/` saja (kode Layanan yang pernah Anda pasang di `tema/tema.js` boleh dibiarkan, tidak
akan dobel). **Next.js** gabungkan PR pembaruan, lalu salin `src/tema/Kepala.tsx` dan `src/tema/Kaki.tsx` dari template.

## 1.1.0 — tampilan baru "Etalase"

Tampilan kedua template dirombak: pembeli langsung melihat model apa saja yang ada dan berapa harganya, lengkap dengan
logo pembuat model. Tetap sederhana: kartu putih, satu warna merek toko, tanpa gradasi, huruf di-host sendiri.

### Apa yang baru
- **Beranda**: kolom cari model + chip jenis (Teks, Gambar, Video, Musik, Suara), kartu "Harga mulai" per jenis,
  kisi penyedia berlogo (OpenAI, Claude, Google, Qwen, …), etalase model per jenis, contoh kode untuk chat, gambar,
  musik, video, dan suara (cURL/Python/JavaScript), tabel paket dengan bonus saldo, nominal bebas, cek kupon,
  kalkulator biaya, tiga langkah, FAQ.
- **Model**: tab jenis dengan jumlah, saring penyedia berlogo / rentang harga / model khusus pelanggan berbayar, cari,
  urut termurah/termahal/nama, 20 model per halaman, salin ID sekali klik.
- **Detail model** (baru): spesifikasi (durasi, rasio, resolusi, suara, batas karakter), cara kerja, tabel parameter,
  contoh kode, jumlah video/lagu per paket, model mirip. HTML: `model/?id=<id>`; Next.js: `/model/<id>`.
- **Panduan mulai cepat** (baru): base URL, kunci, contoh kode semua jenis, streaming, kode galat umum.
- **Dasbor**: sidebar bergrup (Ringkasan, Playground, API, Saldo, Akun), saldo di bilah atas, grafik pemakaian harian
  7/30/90 hari dalam Rupiah, model terbanyak, pesanan terakhir, "Sambungkan aplikasi". Kunci API: kunci lengkap tampil
  sekali di atas daftar + tombol salin, kolom terpakai/batas/terakhir dipakai. Halaman Tagihan berisi daftar tagihan.
  Di HP: navigasi bawah 5 tab + menu laci.
- **API** (`/toko/v1`, sudah hidup, hanya tambahan): model membawa `provider`, `provider_name`, `logo`, `logo_mono`,
  `description`, `media`; model gambar punya harga per gambar; `/me/usage` membawa `rupiah` per hari dan per model.
  Nama model yang memuat merek platform tampil tanpa merek itu ("Hemat V2"); ID tidak berubah.
- **SDK** `@bangunweb/toko`: tipe ikut field baru; mode contoh 13 model berlogo. Anggaran ukuran IIFE naik ke 15 KB gzip
  (data contoh lebih lengkap, kode SDK tidak membesar).
- Huruf Plus Jakarta Sans + JetBrains Mono di-host sendiri (SIL OFL), tidak lagi memuat Google Fonts.

### Cara memperbarui
**HTML** — PR pembaruan otomatis (ganti `inti/**`) sudah cukup untuk tampilan baru: gaya dasar kini di `inti/dasar.css`
dan dipasang sendiri oleh `inti/muat.js`; `tema/gaya.css` lama (gaya penuh v1.0) **dimatikan otomatis** karena markupnya
berubah (tetap pakai dengan `<html data-gaya-lama="pakai">`). Detail model memakai halaman `model/` yang sudah ada;
Panduan tampil lewat `404.html` di GitHub Pages/Netlify/Vercel. Agar rapi sepenuhnya, salin dari template v1.1.0:
- folder `panduan/` (wajib untuk hosting cPanel/tanpa 404.html),
- semua `*/index.html` + `404.html` (memuat `inti/dasar.css`, tanpa Google Fonts),
- `tema/gaya.css` baru (hanya token; pindahkan ubahan warna/huruf lama Anda ke blok `:root`),
- opsional `tema/teks.js` dan `tema/ikon.js` (teks/ikon baru sudah punya bawaan di inti).

**Next.js** — PR otomatis mengganti `src/inti/**` saja, jadi situs Next lama **tetap tampilan v1.0** (tidak rusak).
Untuk tampilan baru salin dari template v1.1.0 seluruh `src/app/**` dan `src/tema/**` (rute baru: `model/[id]`, `panduan`,
`dasbor/tagihan/page.tsx`, `dasbor/not-found.tsx`, `dasbor/[...lain]`; tema baru: `Etalase.tsx`, `Kerangka.tsx`,
`KerangkaDasbor.tsx`, `halaman/DetailModel.tsx`, `halaman/Panduan.tsx`, `halaman/dasbor/DaftarTagihan.tsx`), lalu hapus
`src/tema/tokens.css`. Pindahkan ubahan warna ke `src/tema/gaya.css`.

Rincian: [Tampilan v1.1](https://bangunweb.github.io/mitra-kit/profesional/tampilan-v1-1).

## 1.0.4 — model musik, suara, dan video

- Halaman Model AI (Next.js dan HTML): tab **Musik**, **Suara**, dan **Video** terpisah. Model media menampilkan harga
  per satuan, mis. `Rp6.703 per video`, `Rp6.224 per permintaan`, `Rp2.235 per 1.000 karakter` (sebelumnya "- -"
  di kolom per 1 juta token, dan musik berlabel "Suara"). Jalur gerbang AI-nya tampil kecil di bawah nama model.
- Subjudul halaman tidak lagi menulis "per 1 juta token" untuk semua model bila toko menjual musik, suara, atau video
  (teks baru `model.sub_media`).
- API `GET /toko/v1/models` (sudah hidup): field baru `category` (`music` | `speech` | `video`), `price`, `unit`,
  `unit_label`, `endpoint` untuk model media. Hanya tambahan; website lama tetap jalan.
- SDK: tipe `Model` ikut field baru + tipe `ModelCategory`; mode contoh punya contoh musik, suara, dan video.

Website lama: kunci teks baru (`model.sub_media`, `model.jenis.music`, `model.kol_harga`) memakai teks bawaan bila belum
ada di `tema/teks`. Starter Next: halaman `src/tema/halaman/Model.tsx` milik Anda; salin versi baru bila ingin tampilan ini.

## 1.0.3 — pesan alamat belum terdaftar lebih jelas

- Template Next.js dan HTML: pita merah saat alamat website belum didaftarkan kini menulis
  "Website ini belum tersambung ke toko" beserta alamat persis dan letaknya di panel (sebelumnya "Toko sedang disiapkan",
  petunjuk hanya tampil di localhost atau dengan `?debug`).
- Panel: alamat yang ditolak tampil di halaman Website sendiri dengan tombol **Izinkan**; tombol Deploy ke Vercel menulis
  nilai dua isian milik toko Anda di keterangan Vercel.
- Panduan Deploy ke Vercel: cara memperbaiki isian yang salah, arti tiap pesan, dan DEPLOYMENT_NOT_FOUND.

## 1.0.2 — paket terbit di npm

- `@bangunweb/toko` dan `create-bangunweb-toko` kini ada di npm: `npx create-bangunweb-toko@latest` dan
  `npm install @bangunweb/toko` jalan langsung.
- Starter HTML (ZIP panel, repo template, demo) kembali memuat SDK dari jsDelivr dengan versi persis + SRI;
  bila CDN gagal atau lambat, salinan lokal `inti/vendor/toko.global.js` tetap dipakai.
- Template `toko-next` bergantung ke `@bangunweb/toko` dari npm (bukan lagi tarball GitHub Release).
- Dokumentasi: kotak "Status npm" dan jalur tarball sementara dihapus; lencana npm kembali.

## 1.0.1 — perbaikan sesudah rilis pertama

### SDK `@bangunweb/toko`
- GET diulang sekali saat timeout/jaringan putus (tetap dalam `timeoutMs`); POST/PATCH/DELETE tidak pernah diulang.
- `apiUrl` berakhiran `/v1` dinormalkan. Node 18 ditolak dengan galat jelas `not_supported` (butuh Node.js 20+).

### Template `toko-next` dan `toko-html`
- Daftar akun diulang otomatis sekali bila jawaban server hilang (aman, tidak membuat akun ganda).
- HP: bilah Bayar lengket di bawah halaman Isi saldo. Merek toko tetap tampil saat server lambat + tombol "Coba lagi".
- Tagihan menampilkan tanggal bila berlaku sampai besok; daftar model dipotong 30 baris + "Tampilkan semua";
  pesan galat Daftar lebih jelas; kode verifikasi yang sudah ditolak tidak dikirim ulang.
- Selama paket npm belum terbit: ZIP HTML memakai salinan SDK lokal (tanpa 404 CDN), `toko-next` memakai SDK dari aset GitHub Release.

### Dokumentasi
- Kotak "Status npm" jujur, sumber IP klien yang aman untuk `X-Client-IP`, pratinjau tautan (og), logo baru.

## 1.0.0 — rilis pertama

### SDK `@bangunweb/toko`
- `createToko()` dengan data toko, daftar/masuk, Google (PKCE S256), lupa/atur sandi, verifikasi email, profil,
  pemakaian, kunci API, pesanan QRIS + `waitForPayment`, chat AI streaming.
- Sesi otomatis: refresh proaktif, single-flight, Web Locks antartab, `session_rotated`, sinkron event `storage`.
- Mode contoh lengkap tanpa server. Galat bertipe `TokoError` berpesan Indonesia. Header `X-Mitra-Kit-Version`.
- 0 dependensi, ESM/CJS/IIFE, ±13 KB gzip.

### CLI `create-bangunweb-toko`
- Login kode perangkat, pilih toko, buat kunci publik, tulis `.env.local` / `config.js`. Opsi `--no-login`, `--template`,
  `--store`, `--yes`, `--no-open`.

### Template `toko-next` dan `toko-html`
- Beranda, harga (kupon, nominal bebas), model AI, masuk/daftar (Google, undangan, sumber), lupa/atur sandi, verifikasi,
  dasbor (ringkasan, isi saldo, tagihan QRIS langsung, riwayat, kunci API, pemakaian, chat AI, akun), 404.
- Pemisahan `inti` (logika, diperbarui otomatis) dan `tema` (tampilan milik mitra); workflow PR pembaruan mingguan.
- Responsif HP–desktop, mode gelap, aksesibel, white-label, tanpa emoji.
- Next.js 16 dengan SSR data toko (ISR 60 detik) dan header keamanan dasar; HTML tanpa build dengan satu `config.js`,
  SDK dari jsDelivr dengan cadangan salinan lokal.
