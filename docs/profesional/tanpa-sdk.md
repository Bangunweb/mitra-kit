# Tanpa SDK: cURL, PHP, Python

Storefront API adalah JSON biasa, jadi bisa dipakai dari bahasa apa pun: Laravel, CodeIgniter, WordPress, Python, Go, aplikasi Android.
Dari **server** pakai kunci rahasia `sk_live_…` dan sertakan IP pengunjung. Dari **browser** pakai [SDK](./sdk).

| Yang disiapkan | Dari mana |
|---|---|
| Alamat API | panel → **Saluran → Website sendiri**, mis. `https://namatoko.bangunweb.com/toko/v1` |
| `X-Toko-Key` | kunci rahasia `sk_live_…` di halaman yang sama (hanya di server) |
| `X-Client-IP` | IP pengunjung asli; wajib untuk `/auth/*` |
| `Authorization: Bearer ct_…` | token pelanggan dari `/auth/login` atau `/auth/register` |

## cURL

```bash
API=https://namatoko.bangunweb.com/toko/v1; KEY=sk_live_xxx

curl -s $API/packages -H "X-Toko-Key: $KEY"          # paket saldo
curl -s $API/services -H "X-Toko-Key: $KEY"          # VPS, domain, hosting, GPU, Studio

# masuk → token pelanggan
CT=$(curl -s $API/auth/login -H "X-Toko-Key: $KEY" -H "X-Client-IP: 203.0.113.7" -H "Content-Type: application/json" \
  -d '{"email":"budi@contoh.com","password":"rahasia123"}' | jq -r .access_token)

# pesan VPS → tagihan QRIS
curl -s $API/me/orders -H "X-Toko-Key: $KEY" -H "Authorization: Bearer $CT" -H "Content-Type: application/json" \
  -H "Idempotency-Key: pesanan-0001" -d '{"type":"vps","plan":"jkt-2c2g-40","period":"monthly"}' | jq '{id, total, qr: .payment.qris_png_url}'
```

## PHP

```php
<?php
session_start();

/** IP pengunjung. Di belakang Cloudflare, REMOTE_ADDR adalah IP Cloudflare: pakai CF-Connecting-IP. */
function ipPengunjung(): string
{
    // Hapus bagian CF bila website Anda TIDAK di belakang Cloudflare (header itu bisa dipalsukan).
    return $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'];
}

function toko(string $cara, string $jalur, ?array $isi = null, ?string $token = null, array $tambah = []): array
{
    $ch = curl_init(getenv('TOKO_API') . $jalur);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $cara,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 45,
        CURLOPT_HTTPHEADER => array_merge([
            'X-Toko-Key: ' . getenv('TOKO_SECRET_KEY'),
            'X-Client-IP: ' . ipPengunjung(),
            'X-Client-User-Agent: ' . substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 300),   // untuk tautan portal layanan
            'Content-Type: application/json',
        ], $token ? ['Authorization: Bearer ' . $token] : [], $tambah),
    ] + ($isi === null ? [] : [CURLOPT_POSTFIELDS => json_encode($isi)]));
    $isiJawaban = curl_exec($ch);                      // false = jaringan putus / waktu habis
    $kode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $j = json_decode((string) $isiJawaban, true) ?? [];
    if ($isiJawaban === false || $kode < 200 || $kode >= 300) {
        throw new RuntimeException($j['error']['message'] ?? 'Toko tidak bisa dihubungi.');   // aman ditampilkan
    }
    return $j;
}

$sesi = toko('POST', '/auth/login', ['email' => $_POST['email'], 'password' => $_POST['password']]);
session_regenerate_id(true);
$_SESSION['ct'] = $sesi['access_token'];           // berlaku 60 menit; perbarui lewat /auth/refresh
$_SESSION['rt'] = $sesi['refresh_token'];

// Satu kunci per pesanan. Simpan sampai berhasil: bila jaringan putus, kirim ulang dengan kunci yang SAMA supaya tidak ada tagihan ganda.
$_SESSION['kunci_pesan'] ??= bin2hex(random_bytes(16));
$o = toko('POST', '/me/orders', ['package' => 'hemat'], $_SESSION['ct'], ['Idempotency-Key: ' . $_SESSION['kunci_pesan']]);
unset($_SESSION['kunci_pesan']);
echo '<img src="' . htmlspecialchars($o['payment']['qris_png_url'] ?? '') . '" width="280" alt="QRIS">';
```

## Python

```python
import os, uuid, requests

S = requests.Session()
S.headers.update({"X-Toko-Key": os.environ["TOKO_SECRET_KEY"], "X-Client-IP": "203.0.113.7"})
API = os.environ["TOKO_API"]  # https://namatoko.bangunweb.com/toko/v1

katalog = S.get(f"{API}/services", timeout=45).json()
sesi = S.post(f"{API}/auth/login", json={"email": "budi@contoh.com", "password": "rahasia123"}, timeout=30).json()
order = S.post(f"{API}/me/orders", json={"package": "hemat"}, timeout=45,
               headers={"Authorization": f"Bearer {sesi['access_token']}", "Idempotency-Key": uuid.uuid4().hex}).json()
print(order["total"], order["payment"]["qris_png_url"])
```

## Yang perlu diperhatikan

- **Status bayar:** panggil `GET /me/orders/{id}` paling sering tiap 5 detik, atau pakai [webhook](./webhook) `order.paid`.
- **Token pelanggan** habis tiap 60 menit. `POST /auth/refresh` mengembalikan pasangan baru; refresh token lama langsung tidak berlaku,
  jadi simpan keduanya sekaligus.
- **Idempotency-Key** terikat isi pesanan: kunci sama + isi sama = pesanan yang sama; isi berbeda ditolak `422`; masih diproses = `409`, ulangi sebentar lagi.
- **Harga** selalu dari API. Jangan menghitung atau mengirim harga sendiri.
- **Postman / Insomnia:** impor [`openapi.yaml`](https://bangunweb.github.io/mitra-kit/openapi.yaml), semua endpoint langsung terisi.
- `sk_live_…` yang terkirim dari browser ditolak (`secret_key_in_browser`). Buat kunci baru di panel bila sempat bocor.
