import { chatStream as alirkanChat, type GatewayInput, gateway } from './ai';
import { DEMO_API_URL } from './demo/data';
import { type BackendContoh, buatBackendContoh } from './demo/server';
import { galatBatal, isTokoError, TokoError } from './errors';
import { type KonteksHttp, type Metode, type Permintaan, panggil } from './http';
import { buatState, buatVerifier, challengeS256 } from './pkce';
import { galatBelumMasuk, Sesi, webLocks } from './session';
import { dariWebStorage, memoryStorage, pilihStorage, webStorage } from './storage';
import type {
  ApiKey,
  ApiKeyCreated,
  ChatMessage,
  CouponResult,
  Customer,
  DomainSearch,
  EventList,
  EventReward,
  Model,
  ModelKind,
  Order,
  OrderableService,
  OrderInput,
  PackageList,
  Service,
  ServiceAction,
  ServiceCatalog,
  ServiceKind,
  SessionInfo,
  SessionResponse,
  StorageAdapter,
  Store,
  Usage,
} from './types';
import { hashPendek, tidur } from './util';
import { VERSION } from './version';

export interface TokoOptions {
  /** Alamat toko, mis. `https://sumberai.web.id` (boleh diakhiri `/toko/v1`). */
  apiUrl?: string;
  /** Kunci publik `pk_live_…`. Tanpa kunci (dan tanpa `secretKey`) SDK berjalan dalam mode contoh. */
  publishableKey?: string;
  /** Kunci rahasia `sk_live_…`: HANYA di server. Di browser melempar `secret_key_in_browser`. */
  secretKey?: string;
  /** IP pengunjung asli (dikirim sebagai `X-Client-IP` bersama `secretKey`). */
  clientIp?: string;
  /** User-Agent pengunjung (bersama `secretKey`); wajib untuk `services.portalLink()` dari server. */
  clientUserAgent?: string;
  /** Paksa mode contoh. */
  demo?: boolean;
  /** Penyimpanan sesi. Bawaan: 'local' di browser, 'memory' di server. */
  storage?: 'local' | 'session' | 'memory' | StorageAdapter;
  /** Nama kunci penyimpanan. Bawaan `bwtoko:<hash alamat>`. */
  storageKey?: string;
  /** `fetch` kustom (bawaan: `globalThis.fetch`). */
  fetch?: typeof fetch;
  /** Batas waktu tiap request (ms), termasuk ulangan GET. Bawaan 15000. */
  timeoutMs?: number;
  /**
   * Berapa kali GET diulang bila gagal jaringan/habis waktu (bawaan 1, 0 = tanpa ulang). POST/PATCH/DELETE
   * (pesanan, isi saldo, dll.) tidak pernah diulang.
   */
  retries?: number;
  /** Nama/versi aplikasi, mis. `toko-next/1.0.0` (digabung ke X-Mitra-Kit-Version). */
  appVersion?: string;
  /** Dipanggil tiap sesi berubah (masuk, keluar, diperbarui tab lain). */
  onSessionChange?: (s: SessionInfo | null) => void;
}

export interface Toko {
  /** `true` = mode contoh (data contoh di browser, tanpa server). */
  readonly isDemo: boolean;
  /** Alamat toko yang dipakai (tanpa `/toko/v1`). */
  readonly apiUrl: string;
  store: {
    /** Info toko (disimpan di memori 60 detik). */
    get(): Promise<Store>;
    /** Paket saldo + nominal bebas (memo 60 detik). */
    packages(): Promise<PackageList>;
    /** Etalase model AI (memo 60 detik per jenis). */
    models(p?: { kind?: ModelKind }): Promise<Model[]>;
    /** Cek kupon untuk paket (memakai sesi bila ada). */
    checkCoupon(code: string, pkg: string): Promise<CouponResult>;
  };
  auth: {
    register(i: {
      name: string;
      email: string;
      password: string;
      referral?: string;
      source?: string;
    }): Promise<Customer>;
    login(i: { email: string; password: string }): Promise<Customer>;
    /**
     * Arahkan browser ke halaman masuk Google. `returnTo` bawaan = halaman sekarang.
     * `referral`/`source` (opsional) hanya dipakai bila Google membuat akun BARU (seperti `register`).
     */
    loginWithGoogle(o?: { returnTo?: string; referral?: string; source?: string }): Promise<never>;
    /** Panggil di halaman kembali: tukar `?code&state` menjadi sesi. `null` bila bukan kembalian Google. */
    handleRedirect(url?: string): Promise<Customer | null>;
    /** Keluar. Sesi lokal SELALU dihapus walau jaringan gagal. */
    logout(o?: { all?: boolean }): Promise<void>;
    forgotPassword(email: string): Promise<void>;
    resetPassword(i: { token: string; password: string }): Promise<Customer>;
    verifyEmail(code: string): Promise<Customer>;
    resendVerification(): Promise<void>;
    /** Sesi sekarang (sinkron, dari memori). */
    session(): SessionInfo | null;
    isLoggedIn(): boolean;
    /** Dengar perubahan sesi; kembalian = fungsi berhenti mendengar. */
    onChange(cb: (s: SessionInfo | null) => void): () => void;
    /** Tunggu sesi tersimpan selesai dimuat (penting untuk storage async). */
    ready(): Promise<SessionInfo | null>;
  };
  me: {
    get(): Promise<Customer>;
    update(i: { name: string }): Promise<Customer>;
    usage(p?: { days?: number }): Promise<Usage>;
  };
  keys: {
    list(): Promise<ApiKey[]>;
    create(i?: { name?: string; tokenLimit?: number | null }): Promise<ApiKeyCreated>;
    revoke(id: number): Promise<void>;
  };
  orders: {
    /** Bawaan hanya pesanan saldo; `type: 'all'` = termasuk layanan. */
    list(p?: { limit?: number; before?: number; type?: 'all' | 'ai_tokens' | OrderableService }): Promise<{
      orders: Order[];
      hasMore: boolean;
    }>;
    /** Pesan saldo (`package`/`amount`) atau layanan (`type` + isiannya, lihat `services.catalog()`). */
    create(i: OrderInput & { idempotencyKey?: string }): Promise<Order>;
    get(id: number): Promise<Order>;
    cancel(id: number): Promise<void>;
    /** Pantau sampai status bukan `pending`. Berhenti sementara saat tab tersembunyi. */
    waitForPayment(
      id: number,
      o?: { intervalMs?: number; timeoutMs?: number; signal?: AbortSignal; onUpdate?: (o: Order) => void },
    ): Promise<Order>;
  };
  /** Hadiah token dari toko: hadiah sekali ambil, check-in harian, dan kode. */
  events: {
    list(): Promise<EventList>;
    claim(id: number): Promise<EventReward>;
    /** Tukar kode hadiah. Kode salah = `not_found`; kuota habis/sudah diambil = `event_unavailable`. */
    redeem(code: string): Promise<EventReward>;
  };
  /** Layanan selain saldo: VPS, domain, hosting, GPU, AI Studio. Pesan lewat `orders.create({ type, … })`. */
  services: {
    /** Katalog + harga produk yang dijual toko (memo 60 detik). */
    catalog(p?: { type?: ServiceKind }): Promise<ServiceCatalog>;
    /** Cek nama domain. Panggil saat tombol Cari ditekan (dibatasi 8 kali per menit). */
    searchDomains(q: string): Promise<DomainSearch>;
    /** Layanan milik pelanggan yang sedang masuk. */
    list(p?: { type?: OrderableService }): Promise<Service[]>;
    get(type: OrderableService, id: number): Promise<Service>;
    /** Jalankan tindakan yang tercantum di `service.actions`. */
    action(type: OrderableService, id: number, action: ServiceAction, o?: { password?: string }): Promise<Service>;
    /** Tautan masuk sekali pakai (60 detik) ke portal layanan / Studio toko. */
    portalLink(i: { type: ServiceKind; id?: number }): Promise<string>;
  };
  /**
   * Panggil endpoint `/me/*` yang belum punya metode sendiri (mis. AI Studio: `/me/studio/videos`). Token pelanggan diurus SDK.
   */
  request<T = any>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: `/me/${string}`,
    o?: { body?: unknown; idempotencyKey?: string; timeoutMs?: number; signal?: AbortSignal },
  ): Promise<T>;
  ai: {
    /** Alamat gerbang AI OpenAI-compatible toko (= `store.ai_base_url`). */
    baseUrl(): Promise<string>;
    /** Chat streaming; hasil = potongan teks jawaban. */
    chatStream(i: {
      apiKey: string;
      model: string;
      messages: ChatMessage[];
      signal?: AbortSignal;
      temperature?: number;
    }): AsyncIterable<string>;
    /**
     * (v1.6) Endpoint gerbang AI lain: musik `/music/generations`, suara `/audio/speech`, video `/videos/generations`,
     * `/videos/{id}`, `/videos/{id}/content`. Jawaban mentah; galat → TokoError.
     */
    gateway(i: GatewayInput): Promise<Response>;
  };
}

const MEMO_MS = 60_000;
const PKCE_MS = 15 * 60_000;

let infoContohTercetak = false;

/**
 * Bersihkan `apiUrl`: tanpa spasi, tanpa garis miring akhir, tanpa `/toko/v1`, dan tanpa `/v1`
 * (alamat gerbang AI yang sering tertempel dari panel).
 */
export function normalkanApiUrl(apiUrl: string): string {
  let u = apiUrl.trim().replace(/\/+$/, '');
  u = u.replace(/\/toko\/v1$/i, '').replace(/\/+$/, '');
  u = u.replace(/\/v1$/i, '').replace(/\/+$/, '');
  // 'namatoko.bangunweb.com' tanpa skema → https (salah isi paling sering).
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(u)) u = `https://${u}`;
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    throw new TokoError('invalid_request', 'Alamat API (apiUrl) tidak valid. Contoh: https://namatoko.bangunweb.com');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new TokoError('invalid_request', 'Alamat API (apiUrl) harus diawali https://');
  }
  return u;
}

/** Header versi: `@bangunweb/toko/<versi>[ <appVersion>]`, hanya karakter aman, maks 80. */
export function headerVersi(appVersion?: string): string {
  const app = (appVersion ?? '').replace(/[^A-Za-z0-9@/._ +-]/g, '').trim();
  return `@bangunweb/toko/${VERSION}${app ? ` ${app}` : ''}`.slice(0, 80);
}

const bersih = (s: string | undefined | null): string | undefined => {
  const t = (s ?? '').trim();
  return t ? t : undefined;
};

/** Kode undangan (?ref=): dipangkas, maks 40 karakter (batas API). */
const rapikanReferral = (s: string | undefined | null): string | undefined => bersih(s)?.slice(0, 40);

/**
 * Sumber daftar (?dari=): API hanya menerima `^[a-z0-9_-]{1,30}$`. Nilai lain (mis. "Promo IG") dinormalkan menjadi
 * "promo-ig" supaya pendaftaran tidak gagal 422 hanya karena tautan promosi ditulis bebas.
 */
const rapikanSumber = (s: string | undefined | null): string | undefined => {
  const t = (s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .slice(0, 30)
    .replace(/^-+|-+$/g, '');
  return t ? t : undefined;
};

/** Halaman sekarang tanpa `code/state/error` dan tanpa fragmen (untuk `return_to`). */
function urlKembali(href: string): string {
  const u = new URL(href);
  for (const k of ['code', 'state', 'error']) u.searchParams.delete(k);
  u.hash = '';
  return u.href;
}

/**
 * Buat klien toko.
 *
 * ```ts
 * const toko = createToko({ apiUrl: 'https://namatoko.bangunweb.com', publishableKey: 'pk_live_…' })
 * const info = await toko.store.get()
 * ```
 */
export function createToko(options: TokoOptions = {}): Toko {
  const publishableKey = bersih(options.publishableKey);
  const secretKey = bersih(options.secretKey);
  const diBrowser = typeof window !== 'undefined';

  if (secretKey && diBrowser) {
    throw new TokoError('secret_key_in_browser', undefined, { status: 0 });
  }
  if (secretKey && !secretKey.startsWith('sk_')) {
    throw new TokoError('invalid_key', 'Kunci rahasia harus diawali sk_live_.');
  }
  if (publishableKey && !publishableKey.startsWith('pk_')) {
    throw new TokoError(
      'invalid_key',
      publishableKey.startsWith('sk_')
        ? 'Ini kunci rahasia (sk_). Di website pakai kunci publik pk_live_ dari panel.'
        : 'Kunci publik harus diawali pk_live_.',
    );
  }

  const isDemo = options.demo === true || (!publishableKey && !secretKey);
  let apiUrl: string;
  let backend: BackendContoh | null = null;
  let f: typeof fetch;

  if (isDemo) {
    apiUrl = DEMO_API_URL;
    const ls = webStorage('localStorage');
    backend = buatBackendContoh(ls);
    f = backend.fetch;
    if (!infoContohTercetak && typeof console !== 'undefined') {
      infoContohTercetak = true;
      console.info('Mode contoh: data bukan sungguhan.');
    }
  } else {
    const mentah = bersih(options.apiUrl);
    if (!mentah) throw new TokoError('invalid_request', 'Alamat API (apiUrl) wajib diisi bersama kunci toko.');
    apiUrl = normalkanApiUrl(mentah);
    if (options.fetch) f = options.fetch;
    else if (typeof fetch === 'function') {
      // Bungkus: sebagian browser melempar "Illegal invocation" bila fetch dipanggil sebagai metode objek lain.
      f = (input, init) => fetch(input, init);
    } else throw new TokoError('not_supported', 'fetch tidak tersedia. Isi opsi `fetch`.');
  }

  const header: Record<string, string> = { 'X-Mitra-Kit-Version': headerVersi(options.appVersion) };
  if (!isDemo) {
    header['X-Toko-Key'] = (secretKey ?? publishableKey) as string;
    const ip = bersih(options.clientIp);
    if (secretKey && ip) header['X-Client-IP'] = ip;
    const ua = bersih(options.clientUserAgent);
    if (secretKey && ua) header['X-Client-User-Agent'] = ua;
  }
  const ctx: KonteksHttp = {
    base: `${apiUrl}/toko/v1`,
    fetch: f,
    timeoutMs: options.timeoutMs ?? 15_000,
    retries: options.retries ?? 1,
    header,
  };

  const storageKey = options.storageKey ?? `bwtoko:${hashPendek(apiUrl)}`;
  const pilih = pilihStorage(options.storage);
  const sesi = new Sesi(
    pilih.adapter,
    storageKey,
    async (refresh_token) =>
      (await panggil<SessionResponse>(ctx, { method: 'POST', path: '/auth/refresh', body: { refresh_token } })).data,
    webLocks(),
    pilih.lokal,
  );
  if (options.onSessionChange) sesi.dengar(options.onSessionChange);

  // ---------- pembantu request ----------
  const publik = async <T>(method: Metode, path: string, extra: Partial<Permintaan> = {}): Promise<T> =>
    (await panggil<T>(ctx, { method, path, ...extra })).data;

  /** Request ber-token pelanggan: segarkan bila perlu; 401 → refresh sekali → ulang sekali. */
  const pelanggan = async <T>(method: Metode, path: string, extra: Partial<Permintaan> = {}): Promise<T> => {
    const s = await sesi.untukRequest();
    if (!s) throw galatBelumMasuk();
    try {
      return (await panggil<T>(ctx, { method, path, ...extra, token: s.access })).data;
    } catch (e) {
      if (!isTokoError(e) || e.status !== 401) throw e;
      const baru = await sesi.segarkan(s.access);
      if (!baru) throw e;
      try {
        return (await panggil<T>(ctx, { method, path, ...extra, token: baru.access })).data;
      } catch (e2) {
        if (isTokoError(e2) && e2.status === 401) await sesi.hapus();
        throw e2;
      }
    }
  };

  /** Sesi opsional (cek kupon): kirim token bila ada, tanpa memaksa masuk. */
  const opsional = async <T>(method: Metode, path: string, extra: Partial<Permintaan> = {}): Promise<T> => {
    let s = null;
    try {
      s = await sesi.untukRequest();
    } catch {
      s = null;
    }
    if (!s) return publik<T>(method, path, extra);
    try {
      return await pelanggan<T>(method, path, extra);
    } catch (e) {
      // Sesi berakhir di tengah jalan: cek kupon tetap bisa tanpa sesi.
      if (isTokoError(e) && e.status === 401) return publik<T>(method, path, extra);
      throw e;
    }
  };

  // ---------- memo data publik ----------
  const memo = new Map<string, { t: number; p: Promise<unknown> }>();
  const dariMemo = <T>(kunci: string, ambil: () => Promise<T>): Promise<T> => {
    const ada = memo.get(kunci);
    if (ada && Date.now() - ada.t < MEMO_MS) return ada.p as Promise<T>;
    const p = ambil();
    memo.set(kunci, { t: Date.now(), p });
    p.catch(() => {
      if (memo.get(kunci)?.p === p) memo.delete(kunci);
    });
    return p;
  };

  const pasangSesi = async (j: SessionResponse) => sesi.pasang(j);
  const perbarui = async (c: Customer) => {
    await sesi.perbaruiPelanggan(c);
    return c;
  };

  const pkceKunci = `${storageKey}:pkce`;
  const pkceStorage = (): StorageAdapter => {
    const s = webStorage('sessionStorage');
    return s ? dariWebStorage(s) : memoryStorage();
  };

  const store: Toko['store'] = {
    get: () => dariMemo('store', () => publik<Store>('GET', '/store')),
    packages: () => dariMemo('packages', () => publik<PackageList>('GET', '/packages')),
    models: (p = {}) =>
      dariMemo(`models:${p.kind ?? ''}`, async () => {
        const r = await publik<{ models: Model[] }>('GET', '/models', { query: { kind: p.kind } });
        return r.models;
      }),
    checkCoupon: (code, pkg) => opsional<CouponResult>('POST', '/coupons/check', { body: { code, package: pkg } }),
  };

  const auth: Toko['auth'] = {
    async register(i) {
      const body: Record<string, string> = { name: i.name, email: i.email, password: i.password };
      const referral = rapikanReferral(i.referral);
      const source = rapikanSumber(i.source);
      if (referral) body.referral = referral;
      if (source) body.source = source;
      return pasangSesi(await publik<SessionResponse>('POST', '/auth/register', { body }));
    },
    async login(i) {
      return pasangSesi(
        await publik<SessionResponse>('POST', '/auth/login', { body: { email: i.email, password: i.password } }),
      );
    },
    async loginWithGoogle(o = {}) {
      if (typeof window === 'undefined' || typeof location === 'undefined') {
        throw new TokoError('not_supported', 'Masuk Google hanya bisa dari browser.');
      }
      const returnTo = urlKembali(o.returnTo ? new URL(o.returnTo, location.href).href : location.href);
      if (backend) {
        // Mode contoh: langsung masuk sebagai "Pengguna Contoh" lalu kembali ke returnTo (seperti alur asli).
        await pasangSesi(backend.masukGoogle());
        location.assign(returnTo);
        return new Promise<never>(() => {});
      }
      if (!publishableKey) throw new TokoError('invalid_key', 'Masuk Google memerlukan kunci publik (pk_live_).');
      const verifier = buatVerifier();
      const state = buatState();
      const challenge = await challengeS256(verifier);
      await pkceStorage().set(pkceKunci, JSON.stringify({ verifier, state, returnTo, t: Date.now() }));
      const q = new URLSearchParams({
        key: publishableKey,
        return_to: returnTo,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        state,
      });
      const referral = rapikanReferral(o.referral);
      const source = rapikanSumber(o.source);
      if (referral) q.set('referral', referral);
      if (source) q.set('source', source);
      location.assign(`${ctx.base}/auth/google?${q.toString()}`);
      return new Promise<never>(() => {});
    },
    async handleRedirect(url) {
      const pakaiLokasi = url === undefined;
      if (pakaiLokasi && typeof location === 'undefined') return null;
      const u = new URL(url ?? location.href, typeof location !== 'undefined' ? location.href : undefined);
      const code = u.searchParams.get('code');
      const error = u.searchParams.get('error');
      const state = u.searchParams.get('state');
      if (!code && !error) return null;

      // Selalu bersihkan parameter dari bilah alamat (kode sekali pakai tidak boleh tertinggal di riwayat).
      if (typeof history !== 'undefined' && typeof location !== 'undefined' && history.replaceState) {
        const cur = new URL(location.href);
        if (cur.searchParams.get('code') === code || cur.searchParams.get('error') === error) {
          for (const k of ['code', 'state', 'error']) cur.searchParams.delete(k);
          try {
            history.replaceState(history.state, '', cur.pathname + cur.search + cur.hash);
          } catch {
            /* abaikan (mis. file://) */
          }
        }
      }

      const ps = pkceStorage();
      let simpanan: { verifier?: string; state?: string; t?: number } | null = null;
      try {
        simpanan = JSON.parse((await ps.get(pkceKunci)) ?? 'null');
      } catch {
        simpanan = null;
      }
      await ps.remove(pkceKunci);

      if (error) {
        const pesan: Record<string, string> = {
          access_denied: 'Masuk Google dibatalkan.',
          google_unavailable: 'Masuk dengan Google belum tersedia di toko ini.',
        };
        throw new TokoError(error, pesan[error] ?? 'Masuk dengan Google gagal. Coba lagi.', { status: 400 });
      }
      if (
        !simpanan?.verifier ||
        !simpanan.state ||
        simpanan.state !== state ||
        typeof simpanan.t !== 'number' ||
        Date.now() - simpanan.t > PKCE_MS
      ) {
        throw new TokoError('invalid_code', 'Kode masuk tidak berlaku. Coba masuk lagi.', { status: 400 });
      }
      return pasangSesi(
        await publik<SessionResponse>('POST', '/auth/exchange', {
          body: { code, code_verifier: simpanan.verifier },
        }),
      );
    },
    async logout(o = {}) {
      try {
        const s = await sesi.untukRequest().catch(() => null);
        if (s) {
          await panggil(ctx, { method: 'POST', path: '/auth/logout', body: { all: o.all === true }, token: s.access });
        }
      } catch {
        /* jaringan gagal / sesi sudah mati: tetap keluar secara lokal */
      } finally {
        await sesi.hapus();
      }
    },
    async forgotPassword(email) {
      await publik('POST', '/auth/password/forgot', { body: { email } });
    },
    async resetPassword(i) {
      return pasangSesi(
        await publik<SessionResponse>('POST', '/auth/password/reset', {
          body: { token: i.token, password: i.password },
        }),
      );
    },
    async verifyEmail(code) {
      return perbarui(await pelanggan<Customer>('POST', '/auth/email/verify', { body: { code: String(code).trim() } }));
    },
    async resendVerification() {
      await pelanggan('POST', '/auth/email/resend');
    },
    session: () => sesi.info(),
    isLoggedIn: () => sesi.info() !== null,
    onChange: (cb) => sesi.dengar(cb),
    ready: () => sesi.siap(),
  };

  const me: Toko['me'] = {
    get: async () => perbarui(await pelanggan<Customer>('GET', '/me')),
    update: async (i) => perbarui(await pelanggan<Customer>('PATCH', '/me', { body: { name: i.name } })),
    usage: (p = {}) => pelanggan<Usage>('GET', '/me/usage', { query: { days: p.days } }),
  };

  const keys: Toko['keys'] = {
    list: async () => (await pelanggan<{ keys: ApiKey[] }>('GET', '/me/keys')).keys,
    create: (i = {}) => {
      const body: Record<string, unknown> = {};
      if (i.name !== undefined) body.name = i.name;
      if (i.tokenLimit !== undefined) body.token_limit = i.tokenLimit;
      return pelanggan<ApiKeyCreated>('POST', '/me/keys', { body });
    },
    revoke: async (id) => {
      await pelanggan('DELETE', `/me/keys/${encodeURIComponent(String(id))}`);
    },
  };

  const orders: Toko['orders'] = {
    list: async (p = {}) => {
      const r = await pelanggan<{ orders: Order[]; has_more: boolean }>('GET', '/me/orders', {
        query: { limit: p.limit, before: p.before, type: p.type },
      });
      return { orders: r.orders, hasMore: r.has_more };
    },
    create: async (i) => {
      const { idempotencyKey, coupon, ...body } = i as typeof i & Record<string, unknown>;
      if (bersih(coupon)) body.coupon = (coupon as string).trim();
      return pelanggan<Order>('POST', '/me/orders', {
        body,
        header: { 'Idempotency-Key': idempotencyKey ?? `bwt_${buatState()}` },
      });
    },
    get: (id) => pelanggan<Order>('GET', `/me/orders/${encodeURIComponent(String(id))}`),
    cancel: async (id) => {
      await pelanggan('DELETE', `/me/orders/${encodeURIComponent(String(id))}`);
    },
    async waitForPayment(id, o = {}) {
      const interval = Math.max(1000, o.intervalMs ?? 5000);
      const batas = o.timeoutMs !== undefined ? Date.now() + o.timeoutMs : Number.POSITIVE_INFINITY;
      for (;;) {
        if (o.signal?.aborted) throw galatBatal(o.signal);
        let tunggu = interval;
        try {
          const ord = await orders.get(id);
          o.onUpdate?.(ord);
          if (ord.status !== 'pending') return ord;
        } catch (e) {
          // Gangguan sementara tidak menghentikan pemantauan; galat lain (404, 401 sesudah refresh) dilempar.
          if (!isTokoError(e)) throw e;
          const tetap = e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429;
          const sementara =
            !tetap &&
            (['network_error', 'timeout', 'rate_limited', 'internal'].includes(String(e.code)) || e.status >= 500);
          if (!sementara) throw e;
          if (e.retryAfter) tunggu = Math.max(tunggu, e.retryAfter * 1000);
        }
        if (Date.now() + tunggu > batas)
          throw new TokoError('timeout', 'Pembayaran belum diterima. Coba cek lagi nanti.');
        await tidur(tunggu, o.signal);
        await tungguTerlihat(o.signal);
      }
    },
  };

  const jalurLayanan = (type: string, id: number) =>
    `/me/services/${encodeURIComponent(type)}/${encodeURIComponent(String(id))}`;
  const services: Toko['services'] = {
    catalog: (p = {}) =>
      dariMemo(`services:${p.type ?? ''}`, () =>
        publik<ServiceCatalog>('GET', '/services', { query: { type: p.type } }),
      ),
    searchDomains: (q) => publik<DomainSearch>('GET', '/services/domains', { query: { q }, timeoutMs: 45_000 }),
    list: async (p = {}) =>
      (await pelanggan<{ services: Service[] }>('GET', '/me/services', { query: { type: p.type } })).services,
    get: (type, id) => pelanggan<Service>('GET', jalurLayanan(type, id)),
    action: (type, id, action, o = {}) =>
      pelanggan<Service>('POST', `${jalurLayanan(type, id)}/actions`, { body: { action, password: o.password } }),
    portalLink: async (i) => (await pelanggan<{ url: string }>('POST', '/me/services/link', { body: i })).url,
  };

  const ai: Toko['ai'] = {
    baseUrl: async () => (await store.get()).ai_base_url,
    gateway: async (i) => gateway(f, await ai.baseUrl(), i, ctx.timeoutMs),
    chatStream(i) {
      return {
        [Symbol.asyncIterator]: () => {
          let iter: AsyncGenerator<string, void, undefined> | null = null;
          const mulai = async () => {
            iter ??= alirkanChat(f, await ai.baseUrl(), i, ctx.timeoutMs);
            return iter;
          };
          return {
            next: async () => (await mulai()).next(),
            return: async () => (iter ? iter.return(undefined) : { done: true as const, value: undefined }),
          } as AsyncIterator<string>;
        },
      };
    },
  };

  const events: Toko['events'] = {
    list: () => pelanggan('GET', '/me/events'),
    claim: (id) => pelanggan('POST', `/me/events/${encodeURIComponent(String(id))}/claim`),
    redeem: (code) => pelanggan('POST', '/me/events/redeem', { body: { code: code.trim() } }),
  };

  const request: Toko['request'] = (method, path, o = {}) =>
    pelanggan(method, path, {
      body: o.body,
      timeoutMs: o.timeoutMs,
      signal: o.signal,
      ...(o.idempotencyKey ? { header: { 'Idempotency-Key': o.idempotencyKey } } : {}),
    });

  return { isDemo, apiUrl, store, auth, me, keys, orders, events, services, request, ai };
}

/** Tunggu sampai tab terlihat lagi (polling dihentikan saat tab tersembunyi). */
function tungguTerlihat(signal?: AbortSignal): Promise<void> {
  if (typeof document === 'undefined' || document.visibilityState !== 'hidden') return Promise.resolve();
  return new Promise((selesai, gagal) => {
    const cek = () => {
      if (document.visibilityState !== 'hidden') {
        document.removeEventListener('visibilitychange', cek);
        signal?.removeEventListener('abort', batal);
        selesai();
      }
    };
    const batal = () => {
      document.removeEventListener('visibilitychange', cek);
      gagal(galatBatal(signal));
    };
    document.addEventListener('visibilitychange', cek);
    signal?.addEventListener('abort', batal, { once: true });
  });
}
