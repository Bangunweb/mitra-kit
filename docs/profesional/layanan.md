# Jual layanan: VPS, domain, hosting, GPU, Studio

Sejak v1.3 pelanggan bisa memesan layanan selain saldo AI **tanpa keluar dari website Anda**: pilih, bayar QRIS, lalu kelola
di dasbor. Harga, untung Anda, penyiapan server, dan pengembalian dana tetap diurus server.

**Syarat:** nyalakan produknya di panel mitra → **Layanan & Studio** dan atur untungnya. `store.features.service_orders` bernilai
`true` bila sudah ada yang dijual. Template Next.js dan HTML v1.3 menampilkan halaman **Layanan** dan **Layanan saya** otomatis.

## Alur

1. `GET /services`: katalog + harga. Cukup `X-Toko-Key`.
2. `POST /me/orders` dengan `type`: tagihan QRIS (pelanggan harus sudah masuk).
3. Lunas → layanan disiapkan otomatis. Bila gagal disiapkan, dana kembali ke saldo pelanggan dan pesanan menjadi `refunded`.
4. `GET /me/services`: status, alamat IP, masa aktif.

## Katalog

```ts
const k = await toko.services.catalog();        // atau catalog({ type: 'vps' })
k.types;                                        // ['vps', 'domain', 'hosting', 'gpu', 'studio'] yang dijual toko
for (const lokasi of k.vps?.locations ?? []) {
  for (const p of lokasi.plans) console.log(lokasi.name, p.plan, p.ram, p.prices.monthly.total);
}
```

Tiap harga berbentuk `{ price, fee, total }`: harga toko, biaya QRIS, dan yang dibayar pelanggan. Tampilkan apa adanya.

| Jenis | Kode paket | Lama sewa |
|---|---|---|
| `vps` | `plan` | `period`: `monthly`, `quarterly`, `yearly` |
| `hosting` | `plan` | `months`: 1, 3, 6, 12 |
| `domain` | nama lengkap di `domain` | `years` |
| `gpu` | `gpu` + `count` | `hours`: kunci di `prices` |
| `studio` | tidak dipesan | dipotong dari saldo; buka lewat `portalLink` atau [API Studio](./studio) |

## Memesan

```ts
await toko.orders.create({ type: 'vps', plan: 'jkt-2c2g-40', period: 'monthly', name: 'server-toko' });
await toko.orders.create({ type: 'hosting', plan: 'hosting-web', months: 12, name: 'tokoanda' });
await toko.orders.create({ type: 'gpu', gpu: 'rtx-4090', hours: 4, template: 'kosong' });
```

Hasilnya pesanan biasa: tampilkan QR lalu `orders.waitForPayment(id)`, lihat [Pembayaran QRIS](./pembayaran-qris). Pesanan layanan
membawa `type`, `title` (nama siap tampil), dan `service: { type, action, id }`. `service.id` terisi sesudah layanan dibuat.

`orders.list()` tetap hanya berisi pesanan saldo supaya situs lama tidak berubah. Pakai `orders.list({ type: 'all' })` untuk semuanya.

### Domain

```ts
const { results } = await toko.services.searchDomains('tokoanda');   // saat tombol Cari ditekan
await toko.orders.create({
  type: 'domain',
  domain: 'tokoanda.com',
  registrant: { first_name: 'Budi', last_name: 'Santoso', email: 'budi@contoh.com', phone: '081234567890',
    address: 'Jl. Mawar 1', city: 'Bandung', state: 'Jawa Barat', postal_code: '40111', country: 'ID' },
});
```

Data pemilik wajib dan dicatat di registri, jadi minta data asli pelanggan. Pencarian dibatasi 8 kali per menit per pengunjung.

## Layanan milik pelanggan

```ts
const daftar = await toko.services.list();
const s = await toko.services.get('vps', 645);        // + renewal_options
if (s.actions.includes('reboot')) await toko.services.action('vps', 645, 'reboot');
await toko.services.action('vps', 645, 'set_password', { password: 'Contoh123!Kuat' });
await toko.orders.create({ type: 'vps', service_id: 645, period: s.renewal_options[0].period });   // perpanjang
location.assign(await toko.services.portalLink({ type: 'vps', id: 645 }));                         // kelola lengkap
```

- `status`: `pending`, `provisioning`, `active`, `stopped`, `suspended`, `expired`, `ended`, `failed`.
- VPS baru: pengguna `ubuntu`. Bila `vps.password_set` = `false`, minta pelanggan mengatur sandi dulu.
- GPU: data login ada di `get()` selama mesin berjalan (`gpu.access`).
- `portalLink` membuka portal berlogo toko Anda (DNS, berkas, konsol, Studio) tanpa masuk ulang. Berlaku 60 detik, sekali pakai, dan
  terikat peramban yang meminta. Dari server, teruskan `clientIp` dan `clientUserAgent` pengunjung ke `createToko()`.

## Webhook

`service.active` dikirim sekali saat layanan baru siap dipakai, `order.paid` saat lunas. Lihat [Webhook](./webhook).
