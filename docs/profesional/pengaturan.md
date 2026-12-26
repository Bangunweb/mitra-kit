# Semua pengaturan

Satu berkas untuk mengatur website tanpa menyentuh kode: `tema/tema.js` (HTML) atau `src/tema/tema.ts` (Next.js). Berkas ini
milik Anda dan tidak pernah ditimpa pembaruan. Semua boleh dikosongkan; yang kosong mengikuti panel mitra. Isian yang salah
diabaikan dan alasannya ditulis di konsol browser.

::: tip Website dari versi sebelum 1.5
**HTML**: sesudah pembaruan `inti/` digabung, cukup tambahkan bagian yang Anda perlukan ke `tema/tema.js` yang lama. Halaman
Hadiah butuh folder `dasbor/hadiah/` dari template baru dan `hadiah: true`. **Next.js**: salin `src/tema/` yang belum Anda ubah
beserta `src/app/dasbor/hadiah/` dan `next.config.ts` dari template baru.
:::

## Merek dan tampilan

```js
merek: { nama: '', tagline: '', deskripsi: '', logo: 'logo.png', warna: '#0f766e' },
tampilan: { mode: 'gelap', sudut: 6, huruf: 'Inter', lebar: 1280 },
```

- `logo`: berkas di folder website (Next.js: folder `public`) atau alamat `https://`.
- `mode`: `otomatis` (ikut perangkat), `terang`, atau `gelap`. `sudut`: 0 sampai 32. `lebar`: 800 sampai 1800.
- `huruf`: nama huruf yang ada di perangkat pengunjung atau yang Anda pasang sendiri di `tema/gaya.css`.

## Menu dan beranda

```js
menu: { sembunyikan: ['kalkulator', 'faq'], tambah: [{ teks: 'Blog', alamat: 'https://blog.tokosaya.com' }] },
beranda: {
  spanduk: [{ gambar: 'promo.jpg', alamat: 'harga/', keterangan: 'Diskon akhir tahun', mulai: '2026-12-25', sampai: '2026-12-31' }],
  urutan: ['paket', 'etalase', 'faq'],
},
```

- `sembunyikan`: `model`, `harga`, `layanan`, `panduan`, `kalkulator`, `faq`.
- `spanduk`: maksimal 6 gambar 3:1 (misalnya 1500×500), digeser ke samping. Hanya tampil di antara `mulai` dan `sampai`.
- `urutan`: `penyedia`, `etalase`, `developer`, `paket`, `kalkulator`, `faq`. Yang tidak ditulis disembunyikan.
- Alamat halaman sendiri: `'harga/'` di HTML, `'/harga'` di Next.js.

## Fitur

```js
fitur: { masuk_google: true, chat: true, media: true, layanan: true, nominal_bebas: true, undangan: true, promosi_panel: true },
hadiah: true,
```

`false` menyembunyikan. `media` = halaman [Lagu, video & suara](./media) (v1.6). Fitur yang dimatikan di panel tidak bisa dinyalakan dari sini. `promosi_panel` = banner, popup, dan
bonus yang Anda atur di panel mitra. Menyembunyikan di sini hanya mengubah tampilan; untuk benar-benar mematikannya, atur di panel.

## Pengumuman dan kontak

```js
pengumuman: { teks: 'Diskon 20%', tombol: 'Lihat harga', alamat: 'harga/', mulai: '', sampai: '2026-12-31', bisa_ditutup: true },
kontak: { email: '', whatsapp: '0812…', telegram: 'tokosaya', instagram: 'tokosaya', tiktok: '', facebook: '', youtube: '', x: '', threads: '', discord: '' },
tombol_whatsapp: { nyala: true, pesan: 'Halo, saya mau tanya.' },
kaki: { catatan: 'Dikelola CV Contoh' },
```

Bila `pengumuman.teks` kosong, banner dari panel mitra (menu Tampilan) yang tampil.

## Isi saldo dan Chat AI

```js
isi_saldo: { nominal_cepat: [10000, 25000, 50000] },
chat: { model: 'gemini-3.8-flash', arahan: 'Jawab singkat dalam bahasa Indonesia.' },
```

Nominal di luar batas toko tidak ditampilkan. `arahan` ikut dikirim di setiap pesan, jadi ikut dihitung sebagai token pelanggan.

## Analitik dan iklan

```js
analitik: { ga4: 'G-XXXXXXX', gtm: '', meta_pixel: '1234567890', tiktok_pixel: '' },
```

Kunjungan, pendaftaran, dan pembelian yang **sudah lunas** (nilai Rupiah dan nomor tagihan) dilaporkan otomatis. Nama dan email
pelanggan tidak pernah dikirim. Di Next.js, header CSP dibuka hanya untuk layanan yang Anda isi. Sebutkan pemakaian analitik di
halaman Kebijakan Privasi Anda.

## Aplikasi

```js
aplikasi: { android: 'https://…apk', windows: '', mac: '', linux: '' },
```

Tautan unduh di kaki website. Lihat [Aplikasi Android & desktop](/pemula/aplikasi).

## Untuk pengembang

HTML punya kait `sesudahRender(halaman, ctx)`: `ctx.store` data toko, `ctx.toko` SDK, `ctx.h` pembuat elemen aman. Di dalam
aplikasi Android/desktop tersedia `window.TOKO_APLIKASI` (`{ jenis: 'android' | 'desktop', versi }`) dan kelas `di-aplikasi` pada `<html>`.
