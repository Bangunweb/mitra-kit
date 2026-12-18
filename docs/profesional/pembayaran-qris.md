# Pembayaran QRIS

```ts
const o = await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10' });
// nominal bebas (bila store.features.custom_amount): { amount: 25000 }
```

- Jawaban **201** = pesanan baru, **200** = pesanan menunggu yang sama (Idempotency-Key sama atau tagihan aktif yang identik).
  SDK mengirim `Idempotency-Key` acak per panggilan; berikan `idempotencyKey` sendiri bila ingin aman dari klik ganda lintas muat ulang.
- `403 email_unverified`: pelanggan wajib verifikasi email dulu.
- `503 payment_unavailable`: gerbang pembayaran sedang gangguan.

## Menampilkan tagihan

```ts
const p = o.payment; // hanya ada saat status 'pending'
p.qris_png_url;      // URL gambar bertanda tangan (pakai langsung di <img>)
p.qris_svg;          // cadangan: SVG (tampilkan lewat <img src="data:image/svg+xml,…">, jangan innerHTML)
p.qris_string;       // isi QR mentah, bila ingin menggambar sendiri
p.fallback_url;      // halaman bayar cadangan, selalu ada
p.merchant_name; p.nmid;
p.qris_expires_at;   // QR diperbarui sesudah ini → ambil ulang pesanan
o.expires_at;        // batas bayar
```

## Menunggu lunas

```ts
const akhir = await toko.orders.waitForPayment(o.id, {
  intervalMs: 4000,            // min 1000, bawaan 5000
  timeoutMs: 30 * 60_000,      // lempar TokoError('timeout') bila lewat
  signal: abort.signal,
  onUpdate: (x) => render(x),
});
if (akhir.status === 'paid') {
  const saya = await toko.me.get(); // saldo terbaru
}
```

`waitForPayment` tidak berhenti karena gangguan sementara (jaringan/429/5xx) dan **jeda otomatis saat tab tersembunyi**.
Pesanan hanya menjadi `paid` lewat callback gateway kami — website tidak bisa menandai lunas.

Status: `pending` → `paid` | `expired` | `cancelled` | `refunded`. Pembayaran terlambat (≤ 180 menit) bisa membuat
pesanan `expired` berubah `paid`: andalkan webhook `order.paid` di server.

## Membatalkan

```ts
await toko.orders.cancel(o.id); // 204; lagi → 409 conflict
```
