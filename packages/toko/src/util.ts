import { TokoError } from './errors';

/** Huruf aman untuk URL (RFC 3986 unreserved, tanpa `.` dan `~`). */
const HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** String acak kriptografis sepanjang `n` (tanpa bias modulo: 256 habis dibagi 64). */
export function acak(n: number): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (typeof c?.getRandomValues !== 'function') {
    // Node 18 tidak punya globalThis.crypto tanpa flag. Lebih baik galat yang jelas daripada TypeError mentah.
    throw new TokoError(
      'not_supported',
      'Web Crypto (globalThis.crypto) tidak tersedia. SDK butuh browser modern, Node.js 20+, Deno, Bun, atau edge runtime.',
    );
  }
  const b = new Uint8Array(n);
  c.getRandomValues(b);
  let s = '';
  for (let i = 0; i < n; i++) s += HURUF[(b[i] as number) & 63];
  return s;
}

/** Base64url tanpa padding. */
export function base64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] as number);
  // btoa tersedia di semua browser modern, Node ≥ 16, Deno, Bun, dan edge runtime.
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Hash pendek sinkron (FNV-1a 32 bit, heks) untuk nama kunci penyimpanan, BUKAN untuk keamanan. */
export function hashPendek(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Tunggu `ms`, bisa dibatalkan. */
export function tidur(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((selesai, gagal) => {
    if (signal?.aborted) {
      gagal(signal.reason);
      return;
    }
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', batal);
      selesai();
    }, ms);
    const batal = () => {
      clearTimeout(t);
      gagal(signal?.reason);
    };
    signal?.addEventListener('abort', batal, { once: true });
  });
}

/** Format Rupiah tanpa bergantung ICU (mis. `Rp48.250`). */
export function rupiah(n: number): string {
  const neg = n < 0;
  const s = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}Rp${s}`;
}

export const adaWindow = (): boolean => typeof window !== 'undefined';
