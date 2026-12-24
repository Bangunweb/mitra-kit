# Hadiah token dan promosi

Yang Anda atur di panel mitra bisa ditampilkan di website atau aplikasi sendiri.

| Di panel | Di API |
|---|---|
| Event: hadiah sekali ambil, check-in harian | `GET /me/events`, `POST /me/events/{id}/claim` |
| Event: kode | `POST /me/events/redeem` |
| Event: bonus isi saldo | `store.promotions.topup_bonuses` (masuk otomatis sesudah bayar) |
| Bonus akun baru | `store.promotions.signup_bonus`; skema kode ditukar lewat `/me/events/redeem` |
| Tampilan: banner dan popup bergambar | `store.promotions.banners`, `store.promotions.popup` |

Kedua starter sudah memakainya: halaman **Hadiah** di dasbor, banner di atas, popup sekali per isi, dan kotak bonus di halaman
Daftar serta Isi saldo.

```ts
const { events, history } = await toko.events.list();
for (const e of events) if (e.claimable) await toko.events.claim(e.id);

try {
  const r = await toko.events.redeem('NATAL2026');
  console.log(`${r.display_value} masuk, saldo sekarang ${r.balance.display}`);
} catch (e) {
  // not_found = kode salah; event_unavailable = kuota habis, sudah diambil, atau tidak berhak. e.message siap ditampilkan.
}
```

Tanpa SDK:

```bash
curl -X POST https://alamat-toko/toko/v1/me/events/redeem \
  -H "X-Toko-Key: pk_live_…" -H "Origin: https://website-anda.com" \
  -H "Authorization: Bearer ct_…" -H "Content-Type: application/json" \
  -d '{"code":"NATAL2026"}'
```

- Kuota per orang, batas per hari, dan syarat (pernah beli, Gmail, satu per jaringan) diperiksa server.
- Event berkode tidak pernah muncul di `GET /me/events`, jadi kodenya tetap rahasia.
- Memberi token ke satu pelanggan: buat event kode dengan jumlah orang 1, lalu kirim kodenya. Tokennya dibayar dari Dompet Event.
- Klaim dan tukar kode dibatasi 10 percobaan per menit per pelanggan.
