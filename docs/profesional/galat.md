# Kode galat

Bentuk: `{ "error": { "code": "…", "message": "…", "fields": { "email": "…" } } }`. `message` selalu bahasa Indonesia dan
aman ditampilkan ke pelanggan. SDK melemparnya sebagai `TokoError`. **Kode baru bisa ditambah kapan saja**: perlakukan kode
yang tidak dikenal seperti `internal`.

| `code` | HTTP | Arti | Tindakan di website |
|---|---|---|---|
| `invalid_request` | 400/422 | Isian tidak valid | Tampilkan `fields` di bawah tiap isian |
| `invalid_key` | 401 | Kunci salah, dicabut, atau milik toko lain | Periksa `apiUrl` + kunci dari panel |
| `unauthorized` | 401 | Token pelanggan tidak sah/kedaluwarsa | SDK refresh otomatis; bila tetap gagal → ke halaman masuk |
| `session_rotated` | 401 | Refresh token sudah diputar tab lain | Ditangani SDK (baca ulang storage) |
| `invalid_credentials` | 401 | Email/sandi salah | Tampilkan pesan |
| `invalid_code` | 400/422 | Kode verifikasi/Google salah | Minta ulang |
| `invalid_token` | 400 | Tautan atur sandi salah/kedaluwarsa | Arahkan ke lupa sandi |
| `email_taken` | 409 | Email sudah terdaftar (daftar ulang dengan sandi yang sama dalam 30 menit justru dijawab 201 + sesi) | Arahkan ke masuk |
| `email_unverified` | 403 | Wajib verifikasi email (beli, kunci) | Arahkan ke `/verifikasi` |
| `already_verified` | 409 | Email sudah terverifikasi | Lanjut ke dasbor |
| `account_disabled` | 403 | Akun dinonaktifkan | Tampilkan pesan |
| `registration_closed` | 403 | Pendaftaran ditutup sementara | Tampilkan pesan |
| `not_found` | 404 | Data tidak ada | Halaman 404 |
| `conflict` | 409 | Bentrok status (mis. batal dua kali) | Muat ulang data |
| `rate_limited` | 429 | Terlalu banyak percobaan | Tunggu `retryAfter` detik |
| `store_closed` | 503 | Toko sedang tutup | Tampilkan pesan |
| `api_disabled` | 403 | Website sendiri dimatikan (panel/pusat) | Tampilkan pesan |
| `origin_not_allowed` | 403 | Alamat website belum didaftarkan | [Daftarkan alamat](/pemula/daftarkan-alamat) |
| `origin_required` | 403 | Endpoint ini butuh header `Origin` (pk dari server) | Pakai `sk_` di server |
| `secret_key_in_browser` | 403 | `sk_` dipakai dari browser | Buat kunci rahasia baru, pindahkan ke server |
| `google_unavailable` | 400 | Masuk Google tidak aktif di toko | Sembunyikan tombol (`features.google_login`) |
| `service_not_sold` | 403 | Layanan tidak dijual toko ini | Sembunyikan produknya (`services.catalog().types`) |
| `order_rejected` | 422 | Pesanan layanan ditolak (stok habis, nama sudah dipakai, batas GPU) | Tampilkan pesan |
| `service_unavailable` | 503 | Layanan sedang sibuk (cek domain, daya VPS) | Coba lagi sebentar |
| `insufficient_balance` | 402 | Saldo kurang untuk video Studio | Arahkan ke isi saldo |
| `purchase_required` | 402 | Studio butuh pembelian saldo pertama | Arahkan ke isi saldo |
| `studio_busy` | 429 | Kapasitas Studio toko sedang penuh | Tunggu `retryAfter` detik |
| `payment_unavailable` | 503 | Gerbang pembayaran gangguan | Coba lagi nanti |
| `internal` | 500 | Gangguan server | Coba lagi; sertakan `requestId` saat lapor |

Galat khusus SDK: `network_error` (tidak tersambung), `timeout` (melewati `timeoutMs`), `aborted`/`AbortError`
(dibatalkan `signal`). Galat gerbang AI (mis. `insufficient_balance` 402) diteruskan dari `chatStream`.
