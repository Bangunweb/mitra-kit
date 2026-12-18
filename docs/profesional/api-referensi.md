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
| GET | `/models` | pk/sk | model + harga per 1 jt token |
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
