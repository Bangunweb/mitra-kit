import { acak, base64url } from './util';

/** `code_verifier` PKCE: 64 karakter acak (RFC 7636 §4.1, 43–128). */
export function buatVerifier(): string {
  return acak(64);
}

/** `code_challenge` metode S256 = BASE64URL(SHA256(ASCII(verifier))). */
export async function challengeS256(verifier: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('crypto.subtle tidak tersedia (wajib HTTPS atau localhost).');
  const hash = await subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(hash));
}

/** `state` 32 karakter acak untuk mencegah login CSRF. */
export function buatState(): string {
  return acak(32);
}
