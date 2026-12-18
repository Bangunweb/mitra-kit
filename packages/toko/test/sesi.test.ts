import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToko } from '../src/index';
import { API, isiSesi, locksTiruan, PK, pelangganContoh, serverTiruan, sesiContoh, storageBersama } from './bantu';

const KUNCI = 'bwtoko:uji';

function siapkan(sisaMs: number) {
  const storage = storageBersama();
  const awal = sesiContoh({ access_token: 'ct_lama', refresh_token: 'rt_lama' });
  isiSesi(storage, KUNCI, awal, sisaMs);
  const srv = serverTiruan();
  return { storage, srv };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('sesi & refresh', () => {
  it('memuat sesi tersimpan; isLoggedIn/session sinkron sesudah ready()', async () => {
    const { storage, srv } = siapkan(3600_000);
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    expect(await toko.auth.ready()).not.toBeNull();
    expect(toko.auth.isLoggedIn()).toBe(true);
    expect(toko.auth.session()?.customer.name).toBe('Budi');
  });

  it('token segar dipakai langsung (Authorization Bearer ct_)', async () => {
    const { storage, srv } = siapkan(3600_000);
    srv.on('GET', '/me', () => ({ body: pelangganContoh({ name: 'Budi Baru' }) }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    const c = await toko.me.get();
    expect(c.name).toBe('Budi Baru');
    expect(srv.calls[0]!.headers.get('Authorization')).toBe('Bearer ct_lama');
    expect(srv.hitung('POST', '/auth/refresh')).toBe(0);
    // data pelanggan di sesi ikut diperbarui
    expect(toko.auth.session()?.customer.name).toBe('Budi Baru');
  });

  it('single-flight: 10 request paralel dengan token hampir kedaluwarsa → 1 refresh', async () => {
    const { storage, srv } = siapkan(30_000); // < 60 dtk → wajib refresh
    srv.on('POST', '/auth/refresh', async (p) => {
      expect(p.body).toEqual({ refresh_token: 'rt_lama' });
      await new Promise((r) => setTimeout(r, 20));
      return { body: sesiContoh({ access_token: 'ct_baru', refresh_token: 'rt_baru' }) };
    });
    srv.on('GET', '/me', (p) => {
      expect(p.headers.get('Authorization')).toBe('Bearer ct_baru');
      return { body: pelangganContoh() };
    });
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await Promise.all(Array.from({ length: 10 }, () => toko.me.get()));
    expect(srv.hitung('POST', '/auth/refresh')).toBe(1);
    expect(srv.hitung('GET', '/me')).toBe(10);
    expect(JSON.parse(storage.isi.get(KUNCI)!).refresh).toBe('rt_baru');
  });

  it('antartab (Web Locks + storage bersama): dua instance, 1 refresh, tab kedua memakai token tab pertama', async () => {
    const { storage, srv } = siapkan(10_000);
    const locks = locksTiruan();
    vi.stubGlobal('navigator', { locks });
    srv.on('POST', '/auth/refresh', async (p) => {
      if (p.body && (p.body as { refresh_token: string }).refresh_token !== 'rt_lama') {
        return { status: 401, body: { error: { code: 'unauthorized', message: 'x' } } };
      }
      await new Promise((r) => setTimeout(r, 20));
      return { body: sesiContoh({ access_token: 'ct_tab', refresh_token: 'rt_tab' }) };
    });
    srv.on('GET', '/me', () => ({ body: pelangganContoh() }));
    const tab1 = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    const tab2 = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await Promise.all([tab1.me.get(), tab2.me.get(), tab1.me.get(), tab2.me.get()]);
    expect(srv.hitung('POST', '/auth/refresh')).toBe(1);
    expect(locks.dipakai).toBe(2);
    const auth = srv.calls.filter((c) => c.method === 'GET').map((c) => c.headers.get('Authorization'));
    expect(new Set(auth)).toEqual(new Set(['Bearer ct_tab']));
  });

  it('session_rotated (tanpa Web Locks): baca ulang storage, pakai token yang ditulis tab lain', async () => {
    const { storage, srv } = siapkan(10_000);
    srv.on('POST', '/auth/refresh', () => {
      // tab lain menang balapan dan sudah menulis token baru
      isiSesi(storage, KUNCI, sesiContoh({ access_token: 'ct_tablain', refresh_token: 'rt_tablain' }));
      return { status: 401, body: { error: { code: 'session_rotated', message: 'x' } } };
    });
    srv.on('GET', '/me', () => ({ body: pelangganContoh() }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await toko.me.get();
    expect(srv.calls.at(-1)!.headers.get('Authorization')).toBe('Bearer ct_tablain');
    expect(toko.auth.isLoggedIn()).toBe(true);
  });

  it('session_rotated dan storage tidak berubah → sesi dihapus', async () => {
    const { storage, srv } = siapkan(10_000);
    srv.on('POST', '/auth/refresh', () => ({
      status: 401,
      body: { error: { code: 'session_rotated', message: 'x' } },
    }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    const perubahan: unknown[] = [];
    toko.auth.onChange((s) => perubahan.push(s));
    await expect(toko.me.get()).rejects.toMatchObject({ code: 'unauthorized' });
    expect(toko.auth.isLoggedIn()).toBe(false);
    expect(storage.isi.has(KUNCI)).toBe(false);
    expect(perubahan).toEqual([null]);
  });

  it('401 pada request → refresh sekali → ulang sekali berhasil', async () => {
    const { storage, srv } = siapkan(3600_000);
    let n = 0;
    srv.on('GET', '/me/keys', (p) => {
      n++;
      if (p.headers.get('Authorization') === 'Bearer ct_lama') {
        return { status: 401, body: { error: { code: 'unauthorized', message: 'Sesi berakhir.' } } };
      }
      return { body: { keys: [] } };
    });
    srv.on('POST', '/auth/refresh', () => ({ body: sesiContoh({ access_token: 'ct_2', refresh_token: 'rt_2' }) }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    expect(await toko.keys.list()).toEqual([]);
    expect(n).toBe(2);
    expect(srv.hitung('POST', '/auth/refresh')).toBe(1);
  });

  it('401 tetap sesudah refresh → sesi dihapus + onChange(null), tidak berulang tanpa batas', async () => {
    const { storage, srv } = siapkan(3600_000);
    const onSessionChange = vi.fn();
    srv.on('GET', '/me', () => ({ status: 401, body: { error: { code: 'unauthorized', message: 'Sesi berakhir.' } } }));
    srv.on('POST', '/auth/refresh', () => ({ body: sesiContoh({ access_token: 'ct_3', refresh_token: 'rt_3' }) }));
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      fetch: srv.fetch,
      storage,
      storageKey: KUNCI,
      onSessionChange,
    });
    await expect(toko.me.get()).rejects.toMatchObject({ code: 'unauthorized', status: 401 });
    expect(srv.hitung('GET', '/me')).toBe(2);
    expect(srv.hitung('POST', '/auth/refresh')).toBe(1);
    expect(toko.auth.isLoggedIn()).toBe(false);
    expect(onSessionChange).toHaveBeenLastCalledWith(null);
  });

  it('refresh ditolak (keluarga dicabut) → sesi dihapus', async () => {
    const { storage, srv } = siapkan(5_000);
    srv.on('POST', '/auth/refresh', () => ({ status: 401, body: { error: { code: 'unauthorized', message: 'x' } } }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await expect(toko.orders.list()).rejects.toMatchObject({ code: 'unauthorized' });
    expect(toko.auth.isLoggedIn()).toBe(false);
  });

  it('refresh gagal jaringan → sesi DIPERTAHANKAN, token lama dipakai bila belum kedaluwarsa', async () => {
    const { storage, srv } = siapkan(30_000);
    srv.on('POST', '/auth/refresh', () => {
      throw new TypeError('offline');
    });
    srv.on('GET', '/me', () => ({ body: pelangganContoh() }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await toko.me.get();
    expect(srv.calls.at(-1)!.headers.get('Authorization')).toBe('Bearer ct_lama');
    expect(toko.auth.isLoggedIn()).toBe(true);
  });

  it('login/register menyimpan sesi dan memanggil onChange', async () => {
    const srv = serverTiruan()
      .on('POST', '/auth/login', () => ({ body: sesiContoh() }))
      .on('POST', '/auth/register', (p) => {
        expect(p.body).toEqual({ name: 'Ana', email: 'ana@example.com', password: '12345678', source: 'tiktok' });
        return { status: 201, body: sesiContoh({ customer: pelangganContoh({ name: 'Ana', email_verified: false }) }) };
      });
    const cb = vi.fn();
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      fetch: srv.fetch,
      storage: 'memory',
      onSessionChange: cb,
    });
    const c = await toko.auth.register({
      name: 'Ana',
      email: 'ana@example.com',
      password: '12345678',
      referral: ' ',
      source: 'tiktok',
    });
    expect(c.email_verified).toBe(false);
    expect(cb).toHaveBeenCalledTimes(1);
    await toko.auth.login({ email: 'budi@example.com', password: '12345678' });
    expect(toko.auth.session()?.customer.name).toBe('Budi');
    expect(toko.auth.session()!.expiresAt).toBeGreaterThan(Date.now() + 3500_000);
  });

  it('register merapikan source (?dari= bebas) agar tidak ditolak 422', async () => {
    const srv = serverTiruan().on('POST', '/auth/register', (p) => {
      expect(p.body).toEqual({
        name: 'Ana',
        email: 'ana@example.com',
        password: '12345678',
        referral: 'KODE1',
        source: 'promo-ig_desember-2026-sangat',
      });
      return { status: 201, body: sesiContoh() };
    });
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage: 'memory' });
    await toko.auth.register({
      name: 'Ana',
      email: 'ana@example.com',
      password: '12345678',
      referral: ' KODE1 ',
      source: ' Promo IG_Desember 2026 sangat panjang ',
    });
  });

  it('logout saat jaringan mati tetap menghapus sesi lokal', async () => {
    const { storage } = siapkan(3600_000);
    const f = (async () => {
      throw new TypeError('offline');
    }) as typeof fetch;
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: f, storage, storageKey: KUNCI });
    await toko.auth.ready();
    expect(toko.auth.isLoggedIn()).toBe(true);
    await expect(toko.auth.logout()).resolves.toBeUndefined();
    expect(toko.auth.isLoggedIn()).toBe(false);
    expect(storage.isi.has(KUNCI)).toBe(false);
  });

  it('logout mengirim {all} + Bearer', async () => {
    const { storage, srv } = siapkan(3600_000);
    srv.on('POST', '/auth/logout', () => ({ status: 204 }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await toko.auth.logout({ all: true });
    expect(srv.calls[0]!.body).toEqual({ all: true });
    expect(srv.calls[0]!.headers.get('Authorization')).toBe('Bearer ct_lama');
  });

  it('storage async kustom: ready() menunggu muat', async () => {
    const isi = new Map<string, string>();
    isiSesi({ set: (k, v) => isi.set(k, v) }, KUNCI, sesiContoh());
    const storage = {
      get: async (k: string) => {
        await new Promise((r) => setTimeout(r, 10));
        return isi.get(k) ?? null;
      },
      set: async (k: string, v: string) => {
        isi.set(k, v);
      },
      remove: async (k: string) => {
        isi.delete(k);
      },
    };
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      storage,
      storageKey: KUNCI,
      fetch: serverTiruan().fetch,
    });
    expect(toko.auth.isLoggedIn()).toBe(false);
    await toko.auth.ready();
    expect(toko.auth.isLoggedIn()).toBe(true);
  });

  it('data storage rusak diabaikan', async () => {
    const storage = storageBersama();
    storage.set(KUNCI, '{rusak');
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      storage,
      storageKey: KUNCI,
      fetch: serverTiruan().fetch,
    });
    expect(await toko.auth.ready()).toBeNull();
  });

  it('cek kupon: kirim Bearer bila masuk, tanpa Bearer bila tidak', async () => {
    const { storage, srv } = siapkan(3600_000);
    srv.on('POST', '/coupons/check', () => ({
      body: { valid: true, message: null, price: 9000, fee: 63, total: 9063 },
    }));
    const masuk = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
    await masuk.store.checkCoupon('HEMAT', 'coba-10');
    expect(srv.calls[0]!.headers.get('Authorization')).toBe('Bearer ct_lama');
    expect(srv.calls[0]!.body).toEqual({ code: 'HEMAT', package: 'coba-10' });
    const tamu = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage: 'memory' });
    await tamu.store.checkCoupon('HEMAT', 'coba-10');
    expect(srv.calls[1]!.headers.get('Authorization')).toBeNull();
  });
});
