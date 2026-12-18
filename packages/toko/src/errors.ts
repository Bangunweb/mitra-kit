import type { components } from './openapi';

/** Kode galat dari server (`openapi.yaml` → `Error.error.code`). */
export type ApiErrorCode = components['schemas']['Error']['error']['code'];

/** Kode galat yang dibuat SDK sendiri (tidak pernah dikirim server). */
export type SdkErrorCode = 'network_error' | 'timeout' | 'access_denied' | 'google_failed' | 'not_supported';

/**
 * Semua kode galat yang mungkin. `(string & {})` menjaga kompatibilitas: server boleh menambah kode baru
 * kapan saja, klien wajib memperlakukan kode tak dikenal seperti `internal`.
 */
export type TokoErrorCode = ApiErrorCode | SdkErrorCode | (string & {});

export interface TokoErrorOptions {
  status?: number;
  fields?: Record<string, string>;
  retryAfter?: number;
  requestId?: string;
  cause?: unknown;
}

/** Pesan bawaan (bahasa Indonesia, aman ditampilkan ke pelanggan) untuk galat yang dibuat di sisi klien. */
const PESAN: Record<string, string> = {
  network_error: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
  timeout: 'Server terlalu lama menjawab. Coba lagi sebentar.',
  internal: 'Terjadi gangguan. Coba lagi sebentar.',
  unauthorized: 'Sesi berakhir. Silakan masuk lagi.',
  invalid_code: 'Kode masuk tidak berlaku. Coba masuk lagi.',
  access_denied: 'Masuk Google dibatalkan.',
  google_unavailable: 'Masuk dengan Google belum tersedia di toko ini.',
  google_failed: 'Masuk dengan Google gagal. Coba lagi.',
  rate_limited: 'Terlalu sering. Tunggu sebentar lalu coba lagi.',
  not_found: 'Data tidak ditemukan.',
  secret_key_in_browser: 'Kunci rahasia (sk_live_) tidak boleh dipakai di browser. Pakai kunci publik (pk_live_).',
  not_supported: 'Fitur ini hanya bisa dipakai di browser.',
};

/** Pesan bawaan untuk sebuah kode; kode tak dikenal memakai pesan `internal`. */
export function pesanBawaan(code: string): string {
  return PESAN[code] ?? (PESAN.internal as string);
}

/**
 * Galat bertipe dari SDK. `message` selalu aman ditampilkan ke pelanggan.
 *
 * ```ts
 * try { await toko.auth.login(isian) } catch (e) {
 *   if (e instanceof TokoError && e.code === 'invalid_credentials') tampilkan(e.message)
 * }
 * ```
 */
export class TokoError extends Error {
  /** Kode mesin, mis. `invalid_credentials`, `email_unverified`, `network_error`. */
  readonly code: TokoErrorCode;
  /** Status HTTP (0 bila galat terjadi sebelum ada jawaban server). */
  readonly status: number;
  /** Galat per isian form (422 `invalid_request`). */
  readonly fields?: Record<string, string>;
  /** Detik tunggu sebelum mencoba lagi (dari header `Retry-After`). */
  readonly retryAfter?: number;
  /** `X-Request-Id` dari server, berguna saat melapor gangguan. */
  readonly requestId?: string;

  constructor(code: TokoErrorCode, message?: string, options: TokoErrorOptions = {}) {
    super(message || pesanBawaan(code));
    this.name = 'TokoError';
    this.code = code;
    this.status = options.status ?? 0;
    if (options.fields) this.fields = options.fields;
    if (options.retryAfter !== undefined) this.retryAfter = options.retryAfter;
    if (options.requestId) this.requestId = options.requestId;
    if (options.cause !== undefined) (this as { cause?: unknown }).cause = options.cause;
  }
}

/** `true` bila `e` adalah TokoError (juga lintas salinan SDK, mis. IIFE + bundel). */
export function isTokoError(e: unknown): e is TokoError {
  return (
    e instanceof TokoError || (typeof e === 'object' && e !== null && (e as { name?: unknown }).name === 'TokoError')
  );
}

/** Galat batal standar (sama seperti `fetch` yang dibatalkan lewat AbortSignal). */
export function galatBatal(signal?: AbortSignal): unknown {
  if (signal && signal.reason !== undefined) return signal.reason;
  try {
    return new DOMException('Dibatalkan.', 'AbortError');
  } catch {
    const e = new Error('Dibatalkan.');
    e.name = 'AbortError';
    return e;
  }
}
