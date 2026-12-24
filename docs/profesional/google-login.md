# Masuk dengan Google

Google OAuth butuh alamat kembali milik server toko, jadi alurnya **redirect** dan SDK mengurus PKCE (S256) + `state`.

```ts
// Tombol "Masuk dengan Google"
if (store.features.google_login) {
  await toko.auth.loginWithGoogle({ returnTo: `${location.origin}/masuk?ke=/dasbor` });
}

// Halaman /masuk (dipanggil saat dimuat)
const pelanggan = await toko.auth.handleRedirect(); // null bila tidak ada ?code / ?error
if (pelanggan) router.replace('/dasbor');
```

Pelanggan dari tautan undangan/promosi (`?ref=KODE`, `?dari=kanal`) yang memilih Google tetap tercatat: teruskan nilainya.
Keduanya hanya dipakai bila Google membuat akun **baru** (akun lama tidak berubah). `source` dirapikan SDK ke
`^[a-z0-9_-]{1,30}$` (mis. `Promo IG` → `promo-ig`). Kedua starter sudah melakukannya di halaman daftar dan masuk.

```ts
await toko.auth.loginWithGoogle({ returnTo, referral: ref || undefined, source: dari || undefined });
```

Alur:

1. SDK membuat `code_verifier` 64 karakter + `state` 32 karakter, disimpan di **sessionStorage** (15 menit).
2. Browser ke `https://<toko>/toko/v1/auth/google?…&code_challenge_method=S256` → Google → kembali ke `returnTo?code&state`.
3. `handleRedirect()` memeriksa `state`, menukar kode di `POST /auth/exchange` dengan verifier, menyimpan sesi, lalu
   membersihkan `code/state/error` dari URL (`history.replaceState`).

Galat dikembalikan sebagai `?error=` dan dilempar sebagai `TokoError` berpesan Indonesia:
`access_denied` → "Masuk Google dibatalkan.", `google_unavailable` → "Masuk dengan Google belum tersedia di toko ini.",
state tidak cocok → `invalid_code`.

**Aplikasi Android/desktop**: Google menolak login di dalam WebView. Folder `aplikasi/` membuka halamannya di browser dan kembali lewat
`com.namatoko.aplikasi://masuk` (Android, izinkan di panel) atau `http://127.0.0.1:<port>/masuk` (desktop, selalu boleh); kode di
website tidak berubah. Aplikasi buatan sendiri bisa memakai kedua bentuk `return_to` itu.

`returnTo` harus berada di origin yang terdaftar. Di mode contoh, Google langsung masuk sebagai "Pengguna Contoh".
