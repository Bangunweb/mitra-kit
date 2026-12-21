# Catatan rilis

Semua paket (`@bangunweb/toko`, `create-bangunweb-toko`, `toko-next`, `toko-html`) memakai satu nomor versi.
Rincian per paket ada di `CHANGELOG.md` masing-masing (dibuat changesets).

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
