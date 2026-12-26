# Lagu, video & suara

Sejak v1.6 kedua template punya halaman **Dasbor → Lagu, video & suara** (`dasbor/media/`). Pelanggan memilih model musik,
suara (TTS), atau video, melihat perkiraan biaya, lalu membuat langsung dari browser. Saldo terpotong saat hasil jadi.
Harga dan model diambil dari toko Anda (`/toko/v1/models`, kolom `price` + `unit_label`), sama dengan tabel Model.

- Tab hanya muncul untuk jenis yang dijual toko Anda.
- Hasil disimpan **di perangkat pelanggan** (IndexedDB, 7 hari, maks 30) dan bisa diunduh. Saat keluar, hasil ikut dihapus.
- Video diproses di server. Halaman boleh ditutup; saat dibuka lagi (≤ 24 jam) pemantauan dilanjutkan.
- Halaman detail model media punya tombol **Buat … sekarang** yang membuka halaman ini dengan model terpilih (`?model=<id>`).
- Tidak mau menampilkannya? `fitur: { media: false }` di `tema/tema.js` / `src/tema/tema.ts`.

Halaman ini memakai kunci **"Chat website"** yang sama dengan [Chat AI](./chat-ai-streaming).

## Lewat SDK: `toko.ai.gateway`

```ts
const r = await toko.ai.gateway({
  apiKey,                       // kunci API pelanggan (toko.keys.create)
  path: '/music/generations',   // relatif ke store.ai_base_url
  body: { model: 'suno-v5', prompt: 'pop akustik ceria', lyrics: '[Verse]\n…' },
  timeoutMs: 900_000,           // musik bisa 1–3 menit
});
const { data, usage } = await r.json(); // data[i].b64_json, format, title, duration
```

Ada `body` = POST, tanpa `body` = GET. Hasilnya `Response` mentah (JSON atau berkas). Status bukan 2xx dilempar sebagai
`TokoError` (mis. `402 insufficient_balance`, `404 model_not_found`); status asli ada di `e.status`.

| Jenis | Permintaan | Jawaban |
|---|---|---|
| Musik | `POST /music/generations` `{ model, prompt, lyrics?, instrumental? }` | JSON `data[]`: `b64_json`, `format` (`mp3`/`wav`/`m4a`), `title`, `duration` |
| Suara | `POST /audio/speech` `{ model, input, voice? }` | berkas audio |
| Video | `POST /videos/generations` `{ model, prompt, duration?, aspect_ratio?, image_url? }` | JSON `{ id, status }` |
| Status video | `GET /videos/{id}` | `status`: `queued`/`rendering`/`done`/`failed`, `failure_reason`, `refunded` |
| Berkas video | `GET /videos/{id}/content` | MP4 (setelah `done`) |

- Pilihan model ada di `model.media`: `voices`, `max_characters`, `durations` (harga per durasi), `aspect_ratios`,
  `image_input` (`opsional`/`wajib`; `image_url` boleh data URL foto, maks ±6 MB).
- Biaya yang ditagih ada di `usage.billed_tokens` (musik), header `x-bwr-billed-tokens` (suara), atau `billed_tokens` (status video).
- Jaringan putus atau `502/504/524` saat menunggu: permintaan **mungkin sudah diproses**. Cek Riwayat/saldo dulu sebelum mengulang.
- Video gagal: saldo dikembalikan otomatis (`refunded: true`).

## Mode contoh

Tanpa kunci toko, gerbang contoh menjawab semua jalur di atas: musik dan suara berupa nada WAV pendek, video selesai ±6 detik
berupa gambar contoh. Saldo contoh terpotong seperti chat.
