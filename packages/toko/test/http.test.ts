import { describe, expect, it, vi } from 'vitest';
import { createToko, normalizeApiUrl, TokoError, VERSION } from '../src/index';
import { API, PK, serverTiruan, sesiContoh } from './bantu';

const storeContoh = {
  name: 'Uji',
  currency: 'IDR',
  ai_base_url: `${API}/v1`,
  features: { google_login: false, custom_amount: false, coupons: false, referral: false },
  balance_unit: 'rupiah',
};

describe('HTTP & header', () => {
  it('mengirim X-Toko-Key, X-Mitra-Kit-Version, Accept; GET tanpa Content-Type', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ body: storeContoh }));
    const toko = createToko({
      apiUrl: `${API}/toko/v1/`,
      publishableKey: PK,
      fetch: srv.fetch,
      appVersion: 'toko-next/1.0.0',
    });
    expect(toko.isDemo).toBe(false);
    expect(toko.apiUrl).toBe(API);
    await toko.store.get();
    const c = srv.calls[0]!;
    expect(c.url.href).toBe(`${API}/toko/v1/store`);
    expect(c.headers.get('X-Toko-Key')).toBe(PK);
    expect(c.headers.get('X-Mitra-Kit-Version')).toBe(`@bangunweb/toko/${VERSION} toko-next/1.0.0`);
    expect(c.headers.get('Accept')).toBe('application/json');
    expect(c.headers.get('Content-Type')).toBeNull();
    expect(c.headers.get('Authorization')).toBeNull();
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('POST memakai Content-Type JSON', async () => {
    const srv = serverTiruan().on('POST', '/auth/password/forgot', () => ({ status: 202 }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    await toko.auth.forgotPassword('a@b.co');
    expect(srv.calls[0]!.headers.get('Content-Type')).toBe('application/json');
    expect(srv.calls[0]!.body).toEqual({ email: 'a@b.co' });
  });

  it('appVersion dibersihkan dan header dibatasi 80 karakter', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ body: storeContoh }));
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      fetch: srv.fetch,
      appVersion: `x<script>${'a'.repeat(200)}`,
    });
    await toko.store.get();
    const h = srv.calls[0]!.headers.get('X-Mitra-Kit-Version')!;
    expect(h.length).toBeLessThanOrEqual(80);
    expect(h).not.toMatch(/[<>]/);
  });

  it('memo 60 detik untuk store/packages/models; galat tidak dimemo', async () => {
    vi.useFakeTimers();
    try {
      let n = 0;
      const srv = serverTiruan().on('GET', '/store', () =>
        ++n === 1 ? { status: 500, body: {} } : { body: storeContoh },
      );
      const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
      await expect(toko.store.get()).rejects.toBeInstanceOf(TokoError);
      await toko.store.get();
      await toko.store.get();
      expect(n).toBe(2);
      vi.advanceTimersByTime(61_000);
      await toko.store.get();
      expect(n).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('models meneruskan kind dan memo per jenis', async () => {
    const srv = serverTiruan().on('GET', '/models', (p) => ({
      body: { models: [{ id: p.url.searchParams.get('kind') ?? 'semua', name: 'x' }] },
    }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    expect((await toko.store.models({ kind: 'image' }))[0]!.id).toBe('image');
    expect((await toko.store.models())[0]!.id).toBe('semua');
    await toko.store.models({ kind: 'image' });
    expect(srv.calls.length).toBe(2);
  });
});

describe('pemetaan galat', () => {
  it('galat server → TokoError dengan code, message, fields, retryAfter, requestId', async () => {
    const srv = serverTiruan().on('POST', '/auth/register', () => ({
      status: 422,
      body: {
        error: { code: 'invalid_request', message: 'Email tidak valid.', fields: { email: 'Email tidak valid.' } },
      },
      headers: { 'X-Request-Id': 'req-1' },
    }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    const e = await toko.auth.register({ name: 'A b', email: 'x', password: '12345678' }).catch((x) => x);
    expect(e).toBeInstanceOf(TokoError);
    expect(e).toMatchObject({
      code: 'invalid_request',
      status: 422,
      message: 'Email tidak valid.',
      requestId: 'req-1',
    });
    expect(e.fields).toEqual({ email: 'Email tidak valid.' });
  });

  it('429 membaca Retry-After (detik dan tanggal HTTP)', async () => {
    const srv = serverTiruan()
      .on('POST', '/auth/login', () => ({
        status: 429,
        body: { error: { code: 'rate_limited', message: 'Terlalu sering.' } },
        headers: { 'Retry-After': '42' },
      }))
      .on('POST', '/auth/password/forgot', () => ({
        status: 429,
        body: { error: { code: 'rate_limited', message: 'Terlalu sering.' } },
        headers: { 'Retry-After': new Date(Date.now() + 10_000).toUTCString() },
      }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    const e = await toko.auth.login({ email: 'a@b.co', password: 'x' }).catch((x) => x);
    expect(e).toMatchObject({ code: 'rate_limited', status: 429, retryAfter: 42 });
    const e2 = await toko.auth.forgotPassword('a@b.co').catch((x) => x);
    expect(e2.retryAfter).toBeGreaterThanOrEqual(9);
    expect(e2.retryAfter).toBeLessThanOrEqual(11);
  });

  it('kode baru yang belum dikenal diteruskan apa adanya', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({
      status: 403,
      body: { error: { code: 'kode_masa_depan', message: 'Pesan.' } },
    }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'kode_masa_depan', status: 403, message: 'Pesan.' });
  });

  it('jawaban bukan JSON (HTML proxy) → internal tanpa membocorkan isi', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ status: 502, raw: '<html>Bad gateway nginx</html>' }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    const e = await toko.store.get().catch((x) => x);
    expect(e).toMatchObject({ code: 'internal', status: 502 });
    expect(e.message).not.toContain('nginx');
  });

  it('2xx bukan JSON juga → internal', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ status: 200, raw: '<!doctype html>' }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'internal' });
  });

  it('status tanpa badan galat → kode dari status', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ status: 503, raw: '' }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'store_closed', status: 503 });
  });

  it('jaringan gagal → network_error', async () => {
    const f = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'network_error', status: 0 });
  });

  it('batas waktu → timeout', async () => {
    const f = ((_u: unknown, init?: RequestInit) =>
      new Promise((_r, gagal) => {
        init?.signal?.addEventListener('abort', () => gagal(new DOMException('aborted', 'AbortError')));
      })) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f, timeoutMs: 30 });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'timeout' });
  });
});

describe('ulang GET saat jaringan tersendat', () => {
  const macet = (init?: RequestInit) =>
    new Promise<Response>((_r, gagal) => {
      init?.signal?.addEventListener('abort', () => gagal(new DOMException('aborted', 'AbortError')));
    });
  const ok = () => new Response(JSON.stringify(storeContoh), { headers: { 'Content-Type': 'application/json' } });

  it('GET macet sekali → diulang dan berhasil, masih dalam timeoutMs', async () => {
    let n = 0;
    const f = ((_u: unknown, init?: RequestInit) => (++n === 1 ? macet(init) : Promise.resolve(ok()))) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f, timeoutMs: 3000 });
    const t0 = Date.now();
    await expect(toko.store.get()).resolves.toMatchObject({ name: 'Uji' });
    expect(n).toBe(2);
    expect(Date.now() - t0).toBeLessThan(3000);
  });

  it('network_error sekali → diulang', async () => {
    let n = 0;
    const f = (async () => {
      if (++n === 1) throw new TypeError('Failed to fetch');
      return ok();
    }) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f });
    await expect(toko.store.get()).resolves.toMatchObject({ name: 'Uji' });
    expect(n).toBe(2);
  });

  it('retries: 0 → tidak diulang', async () => {
    let n = 0;
    const f = (async () => {
      n++;
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f, retries: 0 });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'network_error' });
    expect(n).toBe(1);
  });

  it('POST tidak pernah diulang', async () => {
    let n = 0;
    const f = (async () => {
      n++;
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f });
    await expect(toko.auth.forgotPassword('a@b.co')).rejects.toMatchObject({ code: 'network_error' });
    expect(n).toBe(1);
  });

  it('status HTTP (503) tidak diulang', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ status: 503, raw: '' }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch });
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'store_closed' });
    expect(srv.calls.length).toBe(1);
  });
});

describe('opsi & kunci', () => {
  it('normalizeApiUrl', () => {
    expect(normalizeApiUrl(' https://a.b/ ')).toBe('https://a.b');
    expect(normalizeApiUrl('https://a.b/toko/v1/')).toBe('https://a.b');
    expect(normalizeApiUrl('https://a.b/v1')).toBe('https://a.b');
    expect(normalizeApiUrl(' https://a.b/V1/ ')).toBe('https://a.b');
    expect(normalizeApiUrl('https://a.b/tokov1')).toBe('https://a.b/tokov1');
    expect(normalizeApiUrl('namatoko.bangunweb.com')).toBe('https://namatoko.bangunweb.com');
    expect(normalizeApiUrl('namatoko.bangunweb.com/toko/v1')).toBe('https://namatoko.bangunweb.com');
    expect(() => normalizeApiUrl('namatoko')).toThrow(TokoError);
    expect(() => normalizeApiUrl('javascript:alert(1)')).toThrow(TokoError);
    expect(() => normalizeApiUrl('ftp://a.b')).toThrow(TokoError);
  });

  it('tanpa kunci → mode contoh; kunci kosong (env kosong) juga mode contoh', () => {
    expect(createToko().isDemo).toBe(true);
    expect(createToko({ apiUrl: '', publishableKey: '  ' }).isDemo).toBe(true);
    expect(createToko({ apiUrl: API, publishableKey: PK, demo: true }).isDemo).toBe(true);
  });

  it('pk tanpa apiUrl → galat jelas', () => {
    expect(() => createToko({ publishableKey: PK })).toThrow(/apiUrl/);
  });

  it('sk_ di kolom publishableKey ditolak', () => {
    expect(() => createToko({ apiUrl: API, publishableKey: 'sk_live_abc' })).toThrow(/kunci rahasia/i);
    expect(() => createToko({ apiUrl: API, publishableKey: 'abc' })).toThrow(TokoError);
  });

  it('secretKey di server: X-Toko-Key = sk_, X-Client-IP terkirim', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ body: storeContoh }));
    const toko = createToko({ apiUrl: API, secretKey: 'sk_live_rahasia', clientIp: '203.0.113.9', fetch: srv.fetch });
    await toko.store.get();
    expect(srv.calls[0]!.headers.get('X-Toko-Key')).toBe('sk_live_rahasia');
    expect(srv.calls[0]!.headers.get('X-Client-IP')).toBe('203.0.113.9');
  });

  it('X-Client-IP tidak dikirim bersama pk_', async () => {
    const srv = serverTiruan().on('GET', '/store', () => ({ body: storeContoh }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, clientIp: '203.0.113.9', fetch: srv.fetch });
    await toko.store.get();
    expect(srv.calls[0]!.headers.get('X-Client-IP')).toBeNull();
  });

  it('endpoint pelanggan tanpa sesi → unauthorized tanpa request jaringan', async () => {
    const srv = serverTiruan();
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage: 'memory' });
    await expect(toko.me.get()).rejects.toMatchObject({ code: 'unauthorized', status: 401 });
    expect(srv.calls.length).toBe(0);
  });

  it('request(): token pelanggan, body, dan Idempotency-Key terkirim; tanpa sesi ditolak', async () => {
    const srv = serverTiruan()
      .on('POST', '/auth/login', () => ({ body: sesiContoh() }))
      .on('POST', '/me/studio/videos', () => ({ status: 202, body: { id: '202612240000-abcdef', status: 'queued' } }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage: 'memory' });
    await expect(toko.request('GET', '/me/studio/videos')).rejects.toMatchObject({ code: 'unauthorized' });
    await toko.auth.login({ email: 'a@b.co', password: 'rahasia123' });
    const v = await toko.request('POST', '/me/studio/videos', {
      body: { prompt: 'kopi' },
      idempotencyKey: 'video-0001',
    });
    expect(v.id).toBe('202612240000-abcdef');
    const c = srv.calls.at(-1)!;
    expect(c.headers.get('Authorization')).toMatch(/^Bearer ct_/);
    expect(c.headers.get('Idempotency-Key')).toBe('video-0001');
  });
});
