# Referensi API

Kontrak resmi ada di [`openapi.yaml`](https://github.com/Bangunweb/mitra-kit/blob/main/openapi.yaml) (OpenAPI 3.1).

- **[Buka referensi interaktif](https://bangunweb.github.io/mitra-kit/api/)** (Redoc)
- **[Unduh openapi.yaml](https://bangunweb.github.io/mitra-kit/openapi.yaml)**

## Ringkas

Alamat dasar: `https://<host-toko>/toko/v1` (host toko = `https://<domain>` atau `https://<nama>.bangunweb.com`).

| Metode | Jalur | Kunci | Fungsi |
|---|---|---|---|
| GET | `/store` | pk/sk | info toko |
| GET | `/packages` | pk/sk | paket + nominal bebas |
| GET | `/models` | pk/sk | model + harga (teks per 1 jt token; musik, suara, video per satuan) |
| POST | `/coupons/check` | pk/sk (+ct) | cek kupon |
| POST | `/auth/register` · `/auth/login` | pk/sk | daftar · masuk → sesi |
| GET | `/auth/google` | — | mulai OAuth (PKCE S256) |
| POST | `/auth/exchange` · `/auth/refresh` | pk/sk | tukar kode Google · perbarui sesi |
| POST | `/auth/logout` | pk + ct | keluar (`{all}`) |
| POST | `/auth/password/forgot` · `/auth/password/reset` | pk/sk | lupa · atur sandi |
| POST | `/auth/email/verify` · `/auth/email/resend` | pk + ct | verifikasi email |
| GET/PATCH | `/me` | pk + ct | profil (hanya `name`) |
| GET | `/me/usage` | pk + ct | pemakaian |
| GET/POST | `/me/keys` · DELETE `/me/keys/{id}` | pk + ct | kunci API |
| GET/POST | `/me/orders` · GET/DELETE `/me/orders/{id}` | pk + ct | pesanan QRIS |
| GET | `/qris/{id}.png?exp&sig` | — | gambar QR bertanda tangan |

Semua galat: `{ "error": { "code", "message", "fields?" } }`. Lihat [Kode galat](./galat).

## Harga model: per token dan per satuan

`GET /models` mengirim dua bentuk harga. Tampilkan apa adanya, jangan menghitung sendiri.

| Jenis | Ciri | Harga |
|---|---|---|
| Teks, gambar, embedding | `category` tidak ada | `input_per_million`, `output_per_million` (Rupiah per 1 juta token) |
| Musik | `kind: "audio"`, `category: "music"` | `price` (Rupiah) per `unit`, mis. `permintaan` |
| Suara (TTS) | `kind: "audio"`, `category: "speech"` | `price` per `seribu_karakter` |
| Video | `kind: "video"`, `category: "video"` | `price` per `video` |

```json
{ "id": "minimax-h3", "name": "MiniMax H3", "family": "MiniMax", "kind": "video", "category": "video",
  "input_per_million": null, "output_per_million": null, "context": null,
  "price": 6703, "unit": "video", "unit_label": "per video", "endpoint": "/v1/videos/generations",
  "requires_purchase": false }
```

- `unit_label` sudah siap tampil (bahasa Indonesia), jadi tulis `Rp6.703 per video` tanpa menerjemahkan `unit` sendiri.
  Satuan baru bisa muncul kelak; klien wajib toleran.
- `endpoint` = jalur gerbang AI untuk model media (mis. `/v1/music/generations`, `/v1/audio/speech`).
- Musik dan suara sama-sama `kind: "audio"`, jadi `?kind=audio` mengembalikan keduanya. Bedakan dengan `category`.
  Server lama tanpa `category`: anggap semua `audio` sebagai suara.
- Starter Next dan HTML sejak v1.0.4 menampilkan tab Musik, Suara, dan Video dengan harga per satuan.
