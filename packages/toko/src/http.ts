import { galatBatal, TokoError } from './errors';

export type Metode = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/** Konfigurasi transport bersama satu instance SDK. */
export interface KonteksHttp {
  /** `https://host/toko/v1` (tanpa garis miring akhir). */
  base: string;
  fetch: typeof fetch;
  timeoutMs: number;
  /** Header tetap: X-Toko-Key, X-Mitra-Kit-Version, X-Client-IP. */
  header: Record<string, string>;
}

export interface Permintaan {
  method: Metode;
  path: string;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  /** Token pelanggan `ct_…` (Authorization: Bearer). */
  token?: string;
  header?: Record<string, string>;
  signal?: AbortSignal;
}

export interface Jawaban<T> {
  status: number;
  data: T;
  headers: Headers;
}

/** Gabungkan base + path + query (nilai undefined/null dilewati). */
export function susunUrl(base: string, path: string, query?: Permintaan['query']): string {
  let url = base + path;
  if (query) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) q.set(k, String(v));
    }
    const s = q.toString();
    if (s) url += (url.includes('?') ? '&' : '?') + s;
  }
  return url;
}

/** `Retry-After` berupa detik atau tanggal HTTP → detik (dibulatkan ke atas, min 0). */
export function bacaRetryAfter(nilai: string | null): number | undefined {
  if (!nilai) return undefined;
  const n = Number(nilai);
  if (Number.isFinite(n)) return Math.max(0, Math.ceil(n));
  const t = Date.parse(nilai);
  if (Number.isNaN(t)) return undefined;
  return Math.max(0, Math.ceil((t - Date.now()) / 1000));
}

/** Kode galat bila server tidak mengirim badan galat yang dikenal. */
function kodeDariStatus(status: number): string {
  if (status === 400) return 'invalid_request';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'invalid_key';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 422) return 'invalid_request';
  if (status === 429) return 'rate_limited';
  if (status === 503) return 'store_closed';
  return 'internal';
}

/** Ubah jawaban gagal (status bukan 2xx) menjadi TokoError. */
export function galatDariJawaban(status: number, headers: Headers, badan: unknown): TokoError {
  const err = (badan as { error?: { code?: unknown; message?: unknown; fields?: unknown } } | null)?.error;
  const code = typeof err?.code === 'string' && err.code ? err.code : kodeDariStatus(status);
  const message = typeof err?.message === 'string' && err.message ? err.message : undefined;
  const fields =
    err?.fields && typeof err.fields === 'object' && !Array.isArray(err.fields)
      ? (err.fields as Record<string, string>)
      : undefined;
  return new TokoError(code, message, {
    status,
    fields,
    retryAfter: bacaRetryAfter(headers.get('Retry-After')),
    requestId: headers.get('X-Request-Id') ?? undefined,
  });
}

/**
 * `fetch` dengan batas waktu + sinyal batal dari pemanggil.
 * Batas waktu tetap berjalan sampai pemanggil memanggil `selesai()`; untuk stream panggil `hentikanTimer()`
 * sesudah header diterima (jawaban panjang tidak terpotong, sinyal batal pemanggil tetap diteruskan).
 */
export async function ambil(
  f: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<{ res: Response; hentikanTimer: () => void; selesai: () => void }> {
  if (signal?.aborted) throw galatBatal(signal);
  const ctl = new AbortController();
  let habisWaktu = false;
  const t =
    timeoutMs > 0
      ? setTimeout(() => {
          habisWaktu = true;
          ctl.abort();
        }, timeoutMs)
      : undefined;
  const teruskan = () => ctl.abort();
  signal?.addEventListener('abort', teruskan, { once: true });
  const hentikanTimer = () => {
    if (t !== undefined) clearTimeout(t);
  };
  const selesai = () => {
    hentikanTimer();
    signal?.removeEventListener('abort', teruskan);
  };
  try {
    const res = await f(url, { ...init, signal: ctl.signal });
    return { res, hentikanTimer, selesai };
  } catch (e) {
    selesai();
    if (signal?.aborted) throw galatBatal(signal);
    if (habisWaktu) throw new TokoError('timeout', undefined, { cause: e });
    throw new TokoError('network_error', undefined, { cause: e });
  }
}

/** Satu panggilan Storefront API. Melempar TokoError untuk status bukan 2xx. */
export async function panggil<T>(ctx: KonteksHttp, p: Permintaan): Promise<Jawaban<T>> {
  const header: Record<string, string> = { Accept: 'application/json', ...ctx.header, ...p.header };
  let body: string | undefined;
  if (p.body !== undefined) {
    header['Content-Type'] = 'application/json';
    body = JSON.stringify(p.body);
  }
  if (p.token) header.Authorization = `Bearer ${p.token}`;

  const url = susunUrl(ctx.base, p.path, p.query);
  const { res, selesai } = await ambil(
    ctx.fetch,
    url,
    { method: p.method, headers: header, body },
    ctx.timeoutMs,
    p.signal,
  );

  let teks: string;
  try {
    teks = await res.text();
  } catch (e) {
    if (p.signal?.aborted) throw galatBatal(p.signal);
    throw new TokoError('network_error', undefined, { status: res.status, cause: e });
  } finally {
    selesai();
  }

  let data: unknown;
  if (teks.trim() !== '') {
    try {
      data = JSON.parse(teks);
    } catch (e) {
      // Bukan JSON (mis. halaman HTML proxy/CDN): jangan bocorkan isinya ke pelanggan.
      throw new TokoError('internal', undefined, {
        status: res.status,
        requestId: res.headers.get('X-Request-Id') ?? undefined,
        cause: e,
      });
    }
  }

  if (!res.ok) throw galatDariJawaban(res.status, res.headers, data);
  return { status: res.status, data: data as T, headers: res.headers };
}
