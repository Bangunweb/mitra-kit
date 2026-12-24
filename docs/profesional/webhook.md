# Webhook

Server Anda dikabari saat ada kejadian di toko. Atur di panel: **Saluran → Website sendiri → Webhook**
(URL tujuan, kejadian, rahasia tanda tangan `whsec_…`, tombol **Kirim uji**, log 20 pengiriman terakhir).

![Kartu Webhook di panel](/gambar/panel-webhook.png)

## Kejadian

| `type` | Kapan |
|---|---|
| `order.paid` | Pesanan lunas (saldo atau layanan; bedakan dengan `data.order.type`) |
| `order.expired` | Tagihan kedaluwarsa tanpa dibayar |
| `order.cancelled` | Tagihan dibatalkan pelanggan |
| `service.active` | Layanan baru (VPS, domain, hosting, GPU) siap dipakai; `data.service` = keadaan layanannya |
| `studio.video.completed` | Video Studio jadi; `data.video` sama dengan `GET /me/studio/videos/{id}`. Terkirim lagi sesudah revisi selesai |
| `studio.video.failed` | Video Studio gagal dibuat |
| `customer.created` | Pelanggan baru (website sendiri, tema bawaan, Google, atau bot) |
| `balance.low` | Saldo < 10% dari paket terakhir (maks sekali per 24 jam per pelanggan) |
| `webhook.test` | Tombol **Kirim uji** di panel |

```json
{
  "id": "evt_9f2c1a7b3d4e5f60718293a4",
  "type": "order.paid",
  "created_at": "2026-12-18T09:30:00+00:00",
  "store": { "id": 6, "name": "SumberAI" },
  "data": { "order": { "id": 5701, "status": "paid", "total": 50349, "…": "…" },
            "customer": { "id": 42, "name": "Budi", "email": "budi@contoh.id", "balance": { "display": "Rp55.000" } } }
}
```

## Header

```text
BW-Signature: t=1797600000,v1=5f8c…(hex)
BW-Event: order.paid
BW-Delivery: evt_9f2c1a7b3d4e5f60718293a4
```

`v1 = hex(HMAC-SHA256(whsec, "<t>.<body mentah>"))`. **Tolak bila selisih waktu > 5 menit.**

## Pengiriman ulang & idempoten

Jawab **2xx dalam 10 detik**. Selain itu dikirim ulang pada +1 mnt, +5 mnt, +15 mnt, +1 jam, +3 jam, +6 jam, +12 jam
(total 8 percobaan). Event bisa datang **lebih dari sekali** dan **tidak berurutan**: simpan `id` yang sudah diproses dan
abaikan duplikat. Webhook yang gagal terus dimatikan otomatis (simpan lagi di panel untuk menyalakan).

## Verifikasi tanda tangan

Selalu pakai **body mentah** (sebelum di-parse JSON) dan perbandingan waktu-konstan.

::: code-group

```js [Node.js (Express)]
import crypto from 'node:crypto';
import express from 'express';

const RAHASIA = process.env.WEBHOOK_SECRET; // whsec_…
const app = express();

function sahkan(bodyMentah, header, rahasia, toleransiDetik = 300) {
  const bagian = Object.fromEntries(
    String(header || '').split(',').map((x) => x.trim().split('=')),
  );
  const t = Number(bagian.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleransiDetik) return false;
  const harap = crypto.createHmac('sha256', rahasia).update(`${t}.${bodyMentah}`).digest('hex');
  const a = Buffer.from(harap, 'hex');
  const b = Buffer.from(String(bagian.v1 || ''), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const sudah = new Set(); // ganti dengan tabel/Redis di produksi
app.post('/webhook/toko', express.raw({ type: 'application/json' }), (req, res) => {
  const mentah = req.body.toString('utf8');
  if (!sahkan(mentah, req.get('BW-Signature'), RAHASIA)) return res.status(400).send('tanda tangan salah');
  const ev = JSON.parse(mentah);
  if (sudah.has(ev.id)) return res.sendStatus(200); // duplikat
  sudah.add(ev.id);
  if (ev.type === 'order.paid') {
    // kirim WhatsApp, catat ke spreadsheet, dst. (kerjakan di latar agar jawab < 10 detik)
  }
  res.sendStatus(200);
});
app.listen(8787);
```

```php [PHP]
<?php
$rahasia = getenv('WEBHOOK_SECRET') ?: ''; // whsec_…
if ($rahasia === '') { // tanpa rahasia, siapa pun bisa memalsukan tanda tangan
    http_response_code(500);
    exit('WEBHOOK_SECRET belum diatur');
}
$mentah = file_get_contents('php://input');
$header = $_SERVER['HTTP_BW_SIGNATURE'] ?? '';

$bagian = [];
foreach (explode(',', $header) as $x) {
    [$k, $v] = array_pad(explode('=', trim($x), 2), 2, '');
    $bagian[$k] = $v;
}
$t = (int) ($bagian['t'] ?? 0);
$harap = hash_hmac('sha256', $t . '.' . $mentah, $rahasia);
if (!$t || abs(time() - $t) > 300 || !hash_equals($harap, $bagian['v1'] ?? '')) {
    http_response_code(400);
    exit('tanda tangan salah');
}
$ev = json_decode($mentah, true);
// Cek duplikat: simpan $ev['id'] di database, abaikan bila sudah ada.
if ($ev['type'] === 'order.paid') {
    // ...
}
http_response_code(200);
```

```python [Python (Flask)]
import hashlib, hmac, json, os, time
from flask import Flask, request, abort

RAHASIA = os.environ["WEBHOOK_SECRET"].encode()  # whsec_…
app = Flask(__name__)

def sahkan(mentah: bytes, header: str, toleransi: int = 300) -> bool:
    bagian = dict(x.strip().split("=", 1) for x in (header or "").split(",") if "=" in x)
    try:
        t = int(bagian.get("t", "0"))
    except ValueError:
        return False
    if not t or abs(time.time() - t) > toleransi:
        return False
    harap = hmac.new(RAHASIA, f"{t}.".encode() + mentah, hashlib.sha256).hexdigest()
    return hmac.compare_digest(harap, bagian.get("v1", ""))

@app.post("/webhook/toko")
def webhook():
    mentah = request.get_data()  # body mentah
    if not sahkan(mentah, request.headers.get("BW-Signature", "")):
        abort(400)
    ev = json.loads(mentah)
    # Cek duplikat dengan ev["id"].
    if ev["type"] == "order.paid":
        pass
    return "", 200
```

:::

Kejadian Studio mencakup semua video pelanggan toko, termasuk yang dibuat di portal Studio. Dikirim sekitar 1 menit sesudah video selesai;
`data.video.video.url` berlaku 24 jam. Webhook yang sudah aktif perlu **dicentang ulang** di panel untuk menerima kejadian baru ini.

Uji dari panel dengan **Kirim uji** (`webhook.test`). URL tujuan harus `https://` publik (alamat internal/IP privat ditolak).
