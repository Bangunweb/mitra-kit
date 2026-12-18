/** Pembantu tes: server tiruan berbasis fetch + pabrik data. */
import type { Customer, SessionResponse } from '../src/types';

export interface Panggilan {
  url: URL;
  method: string;
  headers: Headers;
  body: unknown;
}

export interface JawabanTiruan {
  status?: number;
  body?: unknown;
  /** teks mentah (mengabaikan body) */
  raw?: string;
  headers?: Record<string, string>;
}

type Penangan = (p: Panggilan) => JawabanTiruan | Promise<JawabanTiruan>;

export function serverTiruan() {
  const rute = new Map<string, Penangan>();
  const calls: Panggilan[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = new Headers(init?.headers);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const p: Panggilan = { url, method, headers, body };
    calls.push(p);
    if (init?.signal?.aborted) throw init.signal.reason;
    const path = url.pathname.replace(/^\/toko\/v1/, '');
    const h = rute.get(`${method} ${path}`) ?? rute.get(`${method} *`);
    const j: JawabanTiruan = h ? await h(p) : { status: 404, body: { error: { code: 'not_found', message: 'x' } } };
    const status = j.status ?? 200;
    const teks = j.raw ?? (j.body === undefined || status === 204 ? null : JSON.stringify(j.body));
    return new Response(status === 204 ? null : teks, {
      status,
      headers: { 'Content-Type': 'application/json', ...(j.headers ?? {}) },
    });
  }) as typeof globalThis.fetch;
  return {
    fetch,
    calls,
    on(method: string, path: string, h: Penangan) {
      rute.set(`${method} ${path}`, h);
      return this;
    },
    hitung(method: string, path: string) {
      return calls.filter((c) => c.method === method && c.url.pathname === `/toko/v1${path}`).length;
    },
  };
}

export const pelangganContoh = (over: Partial<Customer> = {}): Customer => ({
  id: 7,
  name: 'Budi',
  email: 'budi@example.com',
  email_verified: true,
  balance: { tokens: 1000, rupiah: 100, display: 'Rp100' },
  ...over,
});

let urut = 0;
export const sesiContoh = (over: Partial<SessionResponse> = {}): SessionResponse => {
  urut++;
  return {
    access_token: `ct_${urut}`,
    refresh_token: `rt_${urut}`,
    expires_in: 3600,
    customer: pelangganContoh(),
    ...over,
  };
};

/** Penyimpanan bersama (meniru localStorage yang dipakai dua tab). */
export function storageBersama() {
  const isi = new Map<string, string>();
  return {
    isi,
    get: (k: string) => isi.get(k) ?? null,
    set: (k: string, v: string) => {
      isi.set(k, v);
    },
    remove: (k: string) => {
      isi.delete(k);
    },
  };
}

/** Web Locks tiruan: antrean eksklusif per nama (meniru navigator.locks lintas tab). */
export function locksTiruan() {
  const antre = new Map<string, Promise<unknown>>();
  let dipakai = 0;
  return {
    get dipakai() {
      return dipakai;
    },
    request<T>(name: string, cb: () => Promise<T>): Promise<T> {
      dipakai++;
      const sebelum = antre.get(name) ?? Promise.resolve();
      const p = sebelum.then(cb, cb);
      antre.set(
        name,
        p.catch(() => {}),
      );
      return p;
    },
  };
}

export const API = 'https://toko.example.com';
export const PK = 'pk_live_ujiUJIuji123';

/** Simpan sesi siap pakai ke storage (format SDK). */
export function isiSesi(
  storage: { set(k: string, v: string): void },
  kunci: string,
  s: SessionResponse,
  sisaMs = 3600_000,
) {
  storage.set(
    kunci,
    JSON.stringify({
      access: s.access_token,
      refresh: s.refresh_token,
      expiresAt: Date.now() + sisaMs,
      customer: s.customer,
    }),
  );
}
