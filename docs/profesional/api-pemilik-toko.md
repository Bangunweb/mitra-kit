# API & MCP pemilik toko

Storefront API (`/toko/v1`) dipakai **website pelanggan**. Untuk urusan **Anda sebagai pemilik** (laporan penjualan, pelanggan, saldo untung,
atur harga) pakai API akun BangunWeb. Cocok untuk dasbor sendiri, laporan otomatis ke spreadsheet, atau asisten AI.

| | Storefront API | API pemilik toko |
|---|---|---|
| Alamat | `https://<toko>/toko/v1` | `https://bangunweb.com/api/v1/mitra` |
| Kunci | `pk_live_…` / `sk_live_…` dari panel mitra | kunci API akun dari [bangunweb.com/akun/api](https://bangunweb.com/akun/api) |
| Dipakai di | website pelanggan | server Anda saja, jangan di browser |

## Endpoint

| Metode | Jalur | Isi |
|---|---|---|
| GET | `/mitra/store` | alamat, status, layanan yang dijual, saldo |
| GET | `/mitra/summary?days=30` | pesanan, omzet, untung per hari dan per jenis |
| GET | `/mitra/orders?status=paid&page=1` | pesanan pelanggan |
| GET | `/mitra/customers?segment=low_balance` | pelanggan dan saldonya |
| GET, PATCH | `/mitra/customers/{id}` | detail; `{"active": false}` menonaktifkan |
| GET | `/mitra/balance` | saldo untung, mutasi, penarikan |
| GET, PATCH | `/mitra/pricing` | persen untung per layanan dan pemakaian AI |

```bash
curl -s "https://bangunweb.com/api/v1/mitra/summary?days=7" -H "Authorization: Bearer $BANGUNWEB_API_KEY"

# untung VPS jadi 15%, yang lain tetap
curl -s -X PATCH https://bangunweb.com/api/v1/mitra/pricing -H "Authorization: Bearer $BANGUNWEB_API_KEY" \
  -H "Content-Type: application/json" -d '{"services":[{"type":"vps","markup_percent":15}]}'
```

Saat membuat kunci, pilih izin `mitra:read` untuk laporan saja, tambah `mitra:manage` bila perlu mengubah harga atau pelanggan.
Penarikan saldo sengaja hanya bisa di panel. Referensi lengkap: [bangunweb.com/api/reseller](https://bangunweb.com/api/reseller#mitra).

## MCP: tanya toko Anda lewat AI

Server MCP yang sama dipakai Claude, Cursor, VS Code, Codex, dan Gemini CLI. Alat untuk pemilik toko diawali `mitra_`.

```bash
claude mcp add --transport http bangunweb https://bangunweb.com/api/mcp \
  --header "Authorization: Bearer $BANGUNWEB_API_KEY"
```

Lalu tanyakan dengan bahasa biasa:

```text
Berapa omzet dan untung toko saya 7 hari terakhir, per jenis produk?
Siapa pelanggan yang saldonya hampir habis?
Tampilkan pesanan yang belum dibayar hari ini.
```

Perintah siap pakai `store-report` membuat laporan lengkap. Alat yang mengubah harga atau pelanggan ditandai supaya asisten meminta
persetujuan Anda dulu.
