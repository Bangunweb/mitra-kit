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

Alur:

1. SDK membuat `code_verifier` 64 karakter + `state` 32 karakter, disimpan di **sessionStorage** (15 menit).
2. Browser ke `https://<toko>/toko/v1/auth/google?…&code_challenge_method=S256` → Google → kembali ke `returnTo?code&state`.
3. `handleRedirect()` memeriksa `state`, menukar kode di `POST /auth/exchange` dengan verifier, menyimpan sesi, lalu
   membersihkan `code/state/error` dari URL (`history.replaceState`).

Galat dikembalikan sebagai `?error=` dan dilempar sebagai `TokoError` berpesan Indonesia:
`access_denied` → "Masuk Google dibatalkan.", `google_unavailable` → "Masuk dengan Google belum tersedia di toko ini.",
state tidak cocok → `invalid_code`.

`returnTo` harus berada di origin yang terdaftar. Di mode contoh, Google langsung masuk sebagai "Pengguna Contoh".
