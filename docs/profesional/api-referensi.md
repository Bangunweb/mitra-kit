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
| GET | `/services` | pk/sk | layanan + harga (VPS, domain, hosting, GPU, Studio) |
| GET | `/services/domains?q=` | pk/sk | cek nama domain |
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
| GET/POST | `/me/orders` · GET/DELETE `/me/orders/{id}` | pk + ct | pesanan QRIS (saldo dan layanan) |
| GET | `/me/services` · `/me/services/{type}/{id}` | pk + ct | layanan milik pelanggan |
| POST | `/me/services/{type}/{id}/actions` · `/me/services/link` | pk + ct | daya VPS, atur sandi · tautan portal |
| GET | `/me/studio/options` · `/styles` · `/voices` | pk + ct | pilihan [AI Studio](./studio) |
| POST | `/me/studio/estimate` | pk + ct | perkiraan biaya video |
| POST | `/me/studio/video-ai/enhance` · GET `…/enhance/{id}` | pk + ct | rancangan Video AI |
| GET/POST | `/me/studio/videos` · GET `/me/studio/videos/{id}` | pk + ct | daftar, buat, status video |
| POST | `/me/studio/videos/{id}/revise` · `/cancel` · `/retry` · `/restore` · `/share` | pk + ct | ubah, hentikan, ulang, versi lama, bagikan |
| GET | `/me/studio/videos/{id}/versions` | pk + ct | riwayat versi |
| GET/PATCH | `/me/studio/videos/{id}/script` · POST `…/script/rewrite` · `…/approve` | pk + ct | naskah sebelum render |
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
- Sejak API v1.1 (21 Des 2026) model **gambar** juga mengirim `price` + `unit: "gambar"` + `unit_label: "per gambar"`.

## Penyedia, logo, dan info media (v1.1)

Tambahan aditif di setiap model `GET /models` (klien lama aman mengabaikannya):

| Field | Tipe | Isi |
|---|---|---|
| `provider` | string · null | Kunci merek pembuat untuk pengelompokan & logo: `openai`, `claude`, `google`, `qwen`, `deepseek`, `grok`, `kimi`, `glm`, `minimax`, `doubao`, `bytedance`, `mistral`, `suno`, `elevenlabs`, `kling`, `vidu`, … `null` = model racikan toko atau pembuat tak tercatat |
| `provider_name` | string · null | Nama merek siap tampil (`OpenAI`, `xAI Grok`, …) |
| `logo` | string · null | URL **https** logo SVG (lobe-icons, MIT) di domain toko. `null` → tampilkan kotak huruf |
| `logo_mono` | boolean | Logo hitam satu warna; balik warnanya di tema gelap |
| `description` | string · null | Deskripsi singkat bila tersedia |
| `media` | object · null | Hanya model video/musik/suara; kunci muncul bila datanya ada |

Isi `media`: `duration_seconds`, `durations` (`[{seconds, price}]`), `aspect_ratios`, `resolutions`, `image_input`
(`tidak` · `opsional` · `wajib`), `songs_per_request`, `formats`, `voices_count`, `voices` (`[{id, name}]`, maks 40, `id`
dipakai di field `voice`), `max_characters`, `language`.

```json
{ "id": "veo-3.1", "name": "Veo 3.1", "kind": "video", "category": "video", "price": 28600, "unit": "video",
  "unit_label": "per video", "endpoint": "/v1/videos/generations", "provider": "google", "provider_name": "Google",
  "logo": "https://toko-anda.com/toko/bersama/logo-ai/google.svg", "logo_mono": false, "description": null,
  "media": { "duration_seconds": 8, "aspect_ratios": ["16:9", "9:16"], "resolutions": ["720p"], "image_input": "opsional" } }
```

::: warning Keamanan tampilan
Pasang `logo` hanya bila diawali `https://` (atau alamat relatif), dan tampilkan semua teks sebagai teks biasa (bukan HTML).
Starter v1.1 sudah melakukannya (`Katalog.logo` di HTML, `src/inti/katalog.ts` di Next).
:::

Nama model yang memuat merek platform (mis. "BW Hemat V2") dikirim tanpa merek itu ("Hemat V2"); `id` tidak berubah.

## Pemakaian dalam Rupiah (v1.1)

`GET /me/usage` menambah `rupiah` (total), dan di tiap baris `by_day[]` / `by_model[]`: `rupiah` + `display` (sesuai
satuan toko). `by_model[].name` = nama tampil model. Server lama tanpa field ini: tampilkan `tokens` seperti sebelumnya.
