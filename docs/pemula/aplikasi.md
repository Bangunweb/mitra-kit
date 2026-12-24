# Aplikasi Android & desktop

Ubah website toko Anda menjadi aplikasi dengan **nama, ikon, dan warna Anda sendiri**: Android (APK dan AAB), Windows,
macOS, dan Linux. Login, bayar QRIS, saldo, dan chat AI berjalan sama seperti di website.

Bisa dibuat **gratis lewat GitHub tanpa memasang apa pun**, atau langsung di komputer Anda.

| | Hasil | Ukuran kira-kira |
|---|---|---|
| Android 8 ke atas | `.apk` (dibagikan langsung) dan `.aab` (Play Store) | 1–2 MB |
| Windows 10/11 | `.exe` | 2–4 MB |
| macOS 11 ke atas | `.dmg` (Apple Silicon dan Intel) | 5–10 MB |
| Linux | `.deb` dan `.AppImage` | `.deb` 3–5 MB, `.AppImage` ±16 MB |

## 1. Siapkan folder `aplikasi`

- **Proyek baru dari template GitHub** (`toko-html` atau `toko-next`): foldernya sudah ada.
- **Website yang sudah jalan**: di folder proyek, jalankan

```bash
npx create-bangunweb-toko@latest tambah-aplikasi
```

## 2. Isi `aplikasi/aplikasi.json`

```json
{
  "nama": "Toko Saya",
  "id": "com.namatoko.aplikasi",
  "versi": "1.0.0",
  "isi": "bawaan",
  "warna": "#0f766e",
  "ikon": "ikon.png",
  "ikon_latar": "",
  "pembaruan": "github:namaanda/toko-saya",
  "android": { "orientasi": "bebas" },
  "desktop": { "lebar": 1200, "tinggi": 800, "penerbit": "" }
}
```

| Isian | Arti |
|---|---|
| `nama` | Nama di bawah ikon. |
| `id` | Tanda pengenal aplikasi, huruf kecil dan titik. **Tidak bisa diganti** sesudah aplikasi dibagikan. |
| `versi` | Tiga angka. Naikkan setiap kali membuat versi baru. |
| `isi` | `bawaan` = website HTML di proyek ini ikut di dalam aplikasi. `https://tokosaya.com` = aplikasi membuka website itu (untuk Next.js dan website lain); perubahan website langsung terlihat tanpa membuat aplikasi baru. |
| `ikon` | Gambar persegi minimal 512×512 di folder `aplikasi`. Kosong = logo toko dari panel. |
| `ikon_latar` | Warna di belakang ikon tembus pandang. Kosong = putih. |
| `pembaruan` | Memberi tahu pengguna saat ada versi baru. `github:pemilik/repo` (repo publik), alamat `https://…/versi.json`, atau kosong. |
| `android.orientasi` | `bebas`, `tegak`, atau `mendatar`. |

## 3a. Buat lewat GitHub (tanpa memasang apa pun)

1. Unggah proyek ke repo GitHub Anda. Mode `bawaan` membutuhkan `config.js` yang sudah berisi alamat API dan kunci publik.
2. Buka tab **Actions**, pilih **Aplikasi**, lalu **Run workflow**. Centang sistem yang diinginkan.
3. Tunggu 5–20 menit. Hasilnya ada di bagian bawah halaman itu (**Artifacts**).

Centang **Terbitkan ke Releases** bila sudah siap dibagikan: berkasnya mendapat tautan unduh tetap di halaman Releases.

## 3b. Buat di komputer sendiri

```bash
cd aplikasi
npm ci
npm run cek            # periksa isian dan alat yang kurang
npm run android        # hasil/…apk dan .aab
npm run desktop        # hasil/… untuk sistem yang sedang dipakai
npm run desktop:coba   # buka aplikasinya tanpa membuat pemasang
npm run android:buka   # buka proyeknya di Android Studio
```

Yang dibutuhkan: Node.js 24. Untuk Android: Android Studio (sudah termasuk SDK) dan Java 21. Untuk desktop:
[Rust](https://rustup.rs) dan [kebutuhan Tauri](https://tauri.app/start/prerequisites/) untuk sistem Anda. Aplikasi
Windows dibuat di Windows, dan `.dmg` dibuat di Mac; lewat GitHub semuanya bisa.

## Kunci tanda tangan Android {#kunci}

Android hanya mau memperbarui aplikasi yang ditandatangani kunci yang sama. Buat kuncinya **sekali saja**:

```bash
cd aplikasi && npm ci && npm run kunci
```

Tidak punya komputer yang siap? Buka repo Anda di GitHub, pilih **Code → Codespaces**, lalu jalankan perintah di atas di terminalnya.

::: danger Simpan folder `aplikasi/kunci`
Salin ke tempat aman. Kalau hilang, pelanggan yang sudah memasang aplikasi tidak bisa memperbaruinya. Folder itu tidak ikut
ke GitHub dan jangan diunggah ke hosting.
:::

Untuk build lewat GitHub, pasang kuncinya sebagai secret: `npm run kunci -- --github` (butuh GitHub CLI), atau salin tiga
nilai dari `aplikasi/kunci/secret-github.txt` ke **Settings → Secrets and variables → Actions**.

Tanpa kunci, hasilnya bernama `…-UJI.apk`: cukup untuk mencoba di HP sendiri, jangan dibagikan ke pelanggan.

## Masuk dengan Google

Google menolak login dari dalam aplikasi, jadi halamannya dibuka di browser lalu kembali ke aplikasi sendiri.

- **Desktop**: tidak perlu pengaturan.
- **Android**: izinkan ID aplikasinya sekali di panel mitra, **Saluran → Website sendiri → Alamat website yang diizinkan**,
  isi `com.namatoko.aplikasi://masuk`. Bila lupa, coba masuk Google sekali dari aplikasi: alamatnya muncul di atas panel
  dengan tombol **Izinkan**.

Mode `isi: "https://…"` juga membutuhkan alamat website itu terdaftar, sama seperti di browser.

## Membagikan aplikasi

Tempel tautan unduh di `tema/tema.js` (HTML) atau `src/tema/tema.ts` (Next.js) supaya tampil di kaki website:

```js
aplikasi: { android: 'https://…/toko-saya-1.0.0.apk', windows: 'https://…/toko-saya-1.0.0-windows.exe', mac: '', linux: '' },
```

Yang akan dilihat pengguna saat memasang:

- **APK**: Android meminta izin memasang dari sumber ini. Itu wajar untuk aplikasi di luar Play Store.
- **Windows**: SmartScreen bisa menampilkan "Windows protected your PC". Pilih **More info → Run anyway**. Peringatan itu hilang bila Anda membeli sertifikat penandatanganan kode.
- **macOS**: aplikasinya belum disahkan Apple. Buka **System Settings → Privacy & Security → Open Anyway**. Untuk menghilangkannya dibutuhkan akun Apple Developer (berbayar).

::: warning Play Store
Google Play mewajibkan pembayaran Google Play untuk barang digital di dalam aplikasi, sedangkan toko Anda memakai QRIS.
Aplikasi yang menjual saldo AI lewat QRIS berisiko ditolak. Bagikan APK langsung, atau baca kebijakan pembayaran Google Play
dulu sebelum mengirim AAB.
:::

## Versi baru

Naikkan `versi` di `aplikasi.json`, buat lagi, lalu bagikan. Dengan `pembaruan` terisi, pengguna versi lama melihat
pemberitahuan saat membuka aplikasi (kecuali yang memasang dari Play Store). Untuk alamat sendiri, isinya:

```json
{ "versi": "1.1.0", "android": "https://…apk", "windows": "https://…exe", "macos": "https://…dmg", "linux": "https://…AppImage" }
```

## Masalah umum

| Pesan | Artinya |
|---|---|
| `id masih contoh` | Ganti `com.tokosaya.aplikasi` dengan nama Anda sendiri. |
| `isi "bawaan" hanya untuk starter HTML` | Proyek Next.js: isi `isi` dengan alamat websitenya. |
| Aplikasi menampilkan "Mode contoh" | `config.js` belum berisi alamat API dan kunci publik saat aplikasi dibuat. |
| "Aplikasi belum diizinkan" saat masuk Google | Izinkan ID aplikasi di panel (lihat di atas). |
| "App not installed" saat memperbarui | Kunci tanda tangannya berbeda dari versi yang terpasang, atau `versi` tidak dinaikkan. |
