# AI Studio lewat API

Sejak v1.4 (Storefront API 1.3) pelanggan bisa membuat video AI **langsung dari website atau aplikasi Anda**, tanpa membuka portal Studio.
Biaya dipotong dari saldo pelanggan dengan harga toko Anda.

**Syarat:** Studio dinyalakan di panel mitra → **Layanan & Studio** (kalau belum: `403 service_not_sold`), dan pelanggan sudah pernah
membeli saldo (`402 purchase_required`).

Semua endpoint di bawah `https://<host-toko>/toko/v1` dan memakai dua header yang sama dengan `/me/*` lainnya:

```
X-Toko-Key: pk_live_…  (browser, dari alamat terdaftar)  atau  sk_live_…  (server)
Authorization: Bearer ct_…   (token pelanggan dari /auth/login)
```

## Daftar endpoint

| Metode | Jalur | Fungsi |
|---|---|---|
| GET | `/me/studio/options` | semua pilihan dan nilai bawaan |
| GET | `/me/studio/styles` | gaya visual + gambar contoh |
| GET | `/me/studio/voices` | suara narator |
| POST | `/me/studio/estimate` | perkiraan biaya dan waktu; isi sama dengan membuat video, tidak ada yang dibuat |
| POST | `/me/studio/videos` | buat video |
| POST | `/me/studio/video-ai/enhance` | rancang Video AI dulu: adegan, dialog, teks |
| GET | `/me/studio/video-ai/enhance/{id}` | hasil rancangan |
| GET | `/me/studio/videos?limit=20&before=<id>` | daftar video pelanggan |
| GET | `/me/studio/videos/{id}` | status, biaya, dan tautan unduh |
| POST | `/me/studio/videos/{id}/revise` | ubah video jadi, satu perubahan per panggilan |
| POST | `/me/studio/videos/{id}/cancel` | hentikan yang sedang diproses |
| POST | `/me/studio/videos/{id}/retry` | lanjutkan video yang gagal |
| POST | `/me/studio/videos/{id}/share` | tautan bagikan publik di alamat Studio toko |
| GET | `/me/studio/videos/{id}/versions` | riwayat versi + tautan unduh |
| POST | `/me/studio/videos/{id}/restore` | kembali ke versi lama: `{ "version": 1 }` |
| GET | `/me/studio/videos/{id}/script` | baca naskah |
| PATCH | `/me/studio/videos/{id}/script` | ubah naskah: `{ "scenes": [{ "narration": "…" }] }`, 2 sampai 10 adegan |
| POST | `/me/studio/videos/{id}/script/rewrite` | tulis ulang naskah: `{ "instruction": "…" }` |
| POST | `/me/studio/videos/{id}/approve` | setujui naskah, mulai render |

## Alur

1. `POST /me/studio/estimate` lalu tampilkan `idr` ke pelanggan.
2. `POST /me/studio/videos` dengan `Idempotency-Key`. Jawaban `202` berisi `id`.
3. `GET /me/studio/videos/{id}` tiap 10 detik sampai `status` = `completed`, `failed`, atau `cancelled`. Lamanya beberapa menit
   (`estimate.seconds`).
4. Putar atau unduh `video.url`. Tautan berlaku 24 jam; panggil GET lagi untuk tautan baru.

```bash
API=https://namatoko.bangunweb.com/toko/v1; KEY=sk_live_xxx; CT=ct_xxx
H=(-H "X-Toko-Key: $KEY" -H "Authorization: Bearer $CT" -H "Content-Type: application/json")

curl -s "${H[@]}" $API/me/studio/estimate -d '{"prompt":"Tiga tips merawat sepatu kulit","type":"motion_2d","duration":15,"quality":"economy"}'

curl -s "${H[@]}" -H "Idempotency-Key: video-0001" $API/me/studio/videos \
  -d '{"prompt":"Tiga tips merawat sepatu kulit","type":"motion_2d","duration":15,"quality":"economy"}'

curl -s "${H[@]}" $API/me/studio/videos/202612241549-31189d
```

Dengan SDK, pakai `toko.request()`; token pelanggan diurus otomatis:

```ts
const isi = { prompt: 'Tiga tips merawat sepatu kulit', type: 'motion_2d', duration: 15, quality: 'economy' };
const kira = await toko.request('POST', '/me/studio/estimate', { body: isi });            // kira.idr
let v = await toko.request('POST', '/me/studio/videos', { body: isi, idempotencyKey: crypto.randomUUID(), timeoutMs: 60_000 });
while (!['completed', 'failed', 'cancelled'].includes(v.status)) {
  await new Promise((r) => setTimeout(r, 10_000));
  v = await toko.request('GET', `/me/studio/videos/${v.id}`);
}
```

## Isi permintaan

Hanya `prompt` yang wajib. Berlaku untuk `/estimate` dan `/videos`.

| Isian | Nilai | Bawaan |
|---|---|---|
| `prompt` | 3 sampai 5000 karakter; tulis harga, nomor telepon, dan nama tokoh di sini | wajib |
| `type` | `story`, `explainer`, `ad`, `motion_2d`, `animation_3d`, `illustration`, [`video_ai`](#video-ai) | `motion_2d` |
| `duration` | 10 sampai 90 detik, atau `"auto"` | `30` |
| `aspect_ratio` | `9:16`, `1:1`, `16:9` | `9:16` |
| `language` | `id`, `en` | `id` |
| `quality` | `economy`, `standard`, `max` | `standard` |
| `budget_idr` · `budget_tokens` | batas biaya; hanya `story`, `explainer`, `ad`. Mengalahkan `quality` | |
| `style` · `style_text` · `style_image` | id dari `/styles`, `auto`, `random` · teks bebas · gambar acuan | `auto` |
| `voice` · `voice_style` | `male`, `female`, `none`, atau id dari `/voices` · `calm`, `energetic`, `storytelling` | `male` |
| `music` | `bank`, `none`, `generate` (+`music_prompt`), `upload` (+`music_url`) | `bank` |
| `sound_effects` · `live_clips` | `true` / `false` | `true` |
| `subtitles` | `{ enabled, style, position }` | aktif, bawah |
| `images` | maksimal 6, URL https atau data URI, 8 MB per gambar | |
| `clips` | maksimal 4 URL video https, 60 MB per klip | |
| `brand` | `{ name, colors, font, logo }` | |
| `continue_from` | id video `story` sebelumnya untuk episode berikutnya | |
| `review_script` | `true` = berhenti di `script_ready` sampai `/approve` | `false` |
| `metadata` | objek bebas maksimal 1 KB, dikembalikan apa adanya | |

`revise` menerima salah satu dari `instruction` (+`scene`), `aspect_ratio`, `subtitles`, `duration`, atau `voice`.

## Video AI

`type: "video_ai"` membuat video nyata bersuara dari satu ide. Isiannya berbeda dari jenis lain:

| Isian | Nilai |
|---|---|
| `prompt` | ide, 3 sampai 5000 karakter |
| `duration` | 10, 20, 30, 40, 50, atau 60 detik (bawaan 10) |
| `aspect_ratio` · `language` | `9:16`, `16:9`, `1:1`, `4:5` · `id`, `en` |
| `images` · `images_role` | maksimal 6 foto · `reference` atau `logo` per foto |
| `images_consent` | wajib `true` bila ada `images`: pelanggan menyatakan punya izin memakai fotonya. Tampilkan sebagai kotak centang |
| `subtitles` | `true` / `false` |
| `raw_prompt` | `true` = prompt dipakai apa adanya, tanpa perancang AI |
| `enhance_id` · `design` | pakai rancangan dari `/video-ai/enhance` · rancangan yang sudah diubah |

```bash
curl -s "${H[@]}" $API/me/studio/videos -d '{"type":"video_ai","prompt":"Kopi panas di dekat jendela saat hujan","duration":10}'
```

Harga per durasi ada di `video_ai.prices` pada `GET /me/studio/options`. Bila `video_ai` tidak ada di `values.type`, jenis ini sedang ditutup.
Video AI bisa dihentikan hanya sebelum dirender, dan tidak punya `revise`, `retry`, `versions`, atau naskah.

**Lihat rancangan dulu:** `POST /me/studio/video-ai/enhance` (isi sama, boleh `reference_url` TikTok, YouTube, Instagram, atau Facebook sebagai
contoh gaya) → `GET …/enhance/{id}` sampai `completed` → `POST /me/studio/videos` dengan `enhance_id`.

## Jawaban

```json
{ "id": "202612241549-31189d", "object": "video", "status": "completed", "stage": null, "progress": 100, "eta_seconds": 0,
  "title": "Tiga Tips Merawat Sepatu Kulit", "type": "motion_2d", "aspect_ratio": "9:16",
  "video": { "url": "https://studio.tokoanda.com/u/…", "expires_at": "2026-12-25T08:54:10+00:00",
    "duration": 15, "resolution": "1080x1920", "size_mb": 4.97 },
  "cost": { "tokens": 694101, "idr": 382, "final": true }, "error": null }
```

- `status`: `queued`, `processing`, `script_ready`, `revising`, `completed`, `failed`, `cancelled`.
- `progress` 0 sampai 100 dan `stage` untuk bilah kemajuan. `cost.final` = `true` bila biaya sudah pasti.

## Batas dan galat

- Kapasitas render dibagi per toko. Saat penuh: `429 studio_busy` dengan `Retry-After`; pesannya aman ditampilkan.
- `Idempotency-Key` berlaku 24 jam. Kunci dan isi sama = video yang sama; isi berbeda = `422`.
- `402 insufficient_balance`: saldo kurang dari perkiraan. Arahkan ke halaman isi saldo.
- Nilai yang salah: `422` dengan kode `invalid_<isian>`; rinciannya di `fields`.
- Tidak ingin memantau terus? Aktifkan [webhook](./webhook) `studio.video.completed` dan `studio.video.failed` di panel. `webhook_url` per video
  ditolak.
- Mau tanpa membangun UI? [`portalLink({ type: 'studio' })`](./layanan) tetap membuka Studio berlogo toko Anda.
