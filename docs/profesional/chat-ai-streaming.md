# Chat AI streaming

Gerbang AI toko kompatibel OpenAI di `store.ai_base_url` (`https://<toko>/v1`). Pelanggan memakai **kunci API mereka
sendiri** (`toko.keys`), dan saldo terpotong sesuai pemakaian.

```ts
const kunci = await toko.keys.create({ name: 'Chat website' }); // simpan kunci.secret
const ac = new AbortController();
let teks = '';
for await (const potongan of toko.ai.chatStream({
  apiKey: kunci.secret,
  model: 'deepseek-v4-flash',
  messages: [{ role: 'user', content: 'Halo!' }],
  signal: ac.signal,          // tombol Berhenti → ac.abort()
})) {
  teks += potongan;
  render(teks);
}
```

- SDK mem-parse SSE (potongan terbelah, multibyte, `[DONE]`) dan melempar `TokoError` dari JSON galat gerbang
  (mis. saldo kurang → `402 insufficient_balance`).
- `chatStream` hanya mengirim `Authorization` + `Content-Type` ke gerbang (tanpa `X-Toko-Key`).

## Pola di template

`inti/chat` memakai satu kunci bernama **"Chat website"** per pelanggan: kunci lama bernama sama dicabut, kunci baru dibuat
dan disimpan di `localStorage`. Bila kunci dicabut di tempat lain (401), kunci dibuat ulang sekali. Saat keluar, kunci
itu dicabut di server dan kunci serta riwayat chat dihapus dari perangkat (lihat [Sesi & keamanan](./sesi-dan-keamanan)).
Riwayat percakapan disimpan lokal (60 pesan terakhir); hanya 20 pesan terakhir yang dikirim ke model.

Tampilkan jawaban AI lewat renderer yang meng-escape HTML (`inti/markdown`): blok kode, tebal, miring, daftar, tautan http(s).

## Dari aplikasi lain

Kunci yang sama dipakai di SDK OpenAI mana pun:

```python
from openai import OpenAI
klien = OpenAI(base_url="https://namatoko.bangunweb.com/v1", api_key="sk-…")
```
