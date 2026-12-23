import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToko } from '../src/index';
import type { Order } from '../src/types';
import { API, isiSesi, PK, serverTiruan, sesiContoh, storageBersama } from './bantu';

const KUNCI = 'bwtoko:o';
const pesanan = (status: Order['status'], id = 5): Order => ({
  id,
  status,
  total: 10_070,
  created_at: '2026-12-18T10:00:00+07:00',
});

function siapkan() {
  const storage = storageBersama();
  // sesi berlaku lama supaya fake timers tidak memicu refresh
  isiSesi(storage, KUNCI, sesiContoh({ access_token: 'ct_o' }), 365 * 86_400_000);
  const srv = serverTiruan();
  const toko = createToko({ apiUrl: API, publishableKey: PK, fetch: srv.fetch, storage, storageKey: KUNCI });
  return { srv, toko };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('orders', () => {
  it('create: body hanya field terisi, Idempotency-Key acak bawaan', async () => {
    const { srv, toko } = siapkan();
    srv.on('POST', '/me/orders', () => ({ status: 201, body: pesanan('pending') }));
    await toko.orders.create({ package: 'hemat-50', coupon: ' HEMAT10 ' });
    await toko.orders.create({ amount: 25_000 });
    const [a, b] = srv.calls;
    expect(a!.body).toEqual({ package: 'hemat-50', coupon: 'HEMAT10' });
    expect(b!.body).toEqual({ amount: 25_000 });
    const k1 = a!.headers.get('Idempotency-Key')!;
    expect(k1).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(b!.headers.get('Idempotency-Key')).not.toBe(k1);
  });

  it('create: idempotencyKey dari pemanggil dipakai', async () => {
    const { srv, toko } = siapkan();
    srv.on('POST', '/me/orders', () => ({ status: 200, body: pesanan('pending') }));
    await toko.orders.create({ package: 'coba-10', idempotencyKey: 'klik-123456' });
    expect(srv.calls[0]!.headers.get('Idempotency-Key')).toBe('klik-123456');
  });

  it('list memetakan has_more → hasMore dan meneruskan limit/before', async () => {
    const { srv, toko } = siapkan();
    srv.on('GET', '/me/orders', () => ({ body: { orders: [pesanan('paid')], has_more: true } }));
    const r = await toko.orders.list({ limit: 1, before: 99 });
    expect(r.hasMore).toBe(true);
    expect(srv.calls[0]!.url.search).toBe('?limit=1&before=99');
  });

  it('cancel → DELETE, get → GET', async () => {
    const { srv, toko } = siapkan();
    srv.on('DELETE', '/me/orders/5', () => ({ status: 204 }));
    srv.on('GET', '/me/orders/5', () => ({ body: pesanan('cancelled') }));
    await toko.orders.cancel(5);
    expect((await toko.orders.get(5)).status).toBe('cancelled');
  });
});

describe('waitForPayment', () => {
  it('memantau tiap interval sampai status bukan pending (fake timers)', async () => {
    vi.useFakeTimers();
    const { srv, toko } = siapkan();
    let n = 0;
    srv.on('GET', '/me/orders/5', () => ({ body: pesanan(++n >= 3 ? 'paid' : 'pending') }));
    const updates: string[] = [];
    const p = toko.orders.waitForPayment(5, { onUpdate: (o) => updates.push(o.status) });
    await vi.advanceTimersByTimeAsync(4_999);
    expect(n).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(n).toBe(2);
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(p).resolves.toMatchObject({ status: 'paid' });
    expect(updates).toEqual(['pending', 'pending', 'paid']);
  });

  it('4xx tanpa badan JSON (mis. 404 HTML) mengakhiri pemantauan', async () => {
    const { srv, toko } = siapkan();
    let n = 0;
    srv.on('GET', '/me/orders/5', () => {
      n++;
      return { status: 404, raw: '<html>tidak ada</html>' };
    });
    await expect(toko.orders.waitForPayment(5, { intervalMs: 1_000 })).rejects.toMatchObject({ status: 404 });
    expect(n).toBe(1);
  });

  it('gangguan sementara tidak menghentikan pemantauan; Retry-After dipatuhi', async () => {
    vi.useFakeTimers();
    const { srv, toko } = siapkan();
    let n = 0;
    srv.on('GET', '/me/orders/5', () => {
      n++;
      if (n === 1) return { status: 503, raw: '' };
      if (n === 2)
        return {
          status: 429,
          body: { error: { code: 'rate_limited', message: 'x' } },
          headers: { 'Retry-After': '20' },
        };
      return { body: pesanan('expired') };
    });
    const p = toko.orders.waitForPayment(5, { intervalMs: 2_000 });
    await vi.advanceTimersByTimeAsync(2_000);
    expect(n).toBe(2);
    await vi.advanceTimersByTimeAsync(19_000);
    expect(n).toBe(2);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(p).resolves.toMatchObject({ status: 'expired' });
  });

  it('404 langsung dilempar', async () => {
    const { srv, toko } = siapkan();
    srv.on('GET', '/me/orders/5', () => ({ status: 404, body: { error: { code: 'not_found', message: 'x' } } }));
    await expect(toko.orders.waitForPayment(5)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('timeoutMs → TokoError timeout', async () => {
    vi.useFakeTimers();
    const { srv, toko } = siapkan();
    srv.on('GET', '/me/orders/5', () => ({ body: pesanan('pending') }));
    const p = toko.orders.waitForPayment(5, { timeoutMs: 12_000 }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await p).toMatchObject({ code: 'timeout' });
  });

  it('AbortSignal menghentikan pemantauan dengan AbortError', async () => {
    vi.useFakeTimers();
    const { srv, toko } = siapkan();
    srv.on('GET', '/me/orders/5', () => ({ body: pesanan('pending') }));
    const ctl = new AbortController();
    const p = toko.orders.waitForPayment(5, { signal: ctl.signal }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(100);
    ctl.abort();
    const e = await p;
    expect(e.name).toBe('AbortError');
  });

  it('berhenti saat tab tersembunyi, lanjut saat terlihat', async () => {
    vi.useFakeTimers();
    const pendengar = new Set<() => void>();
    const doc = {
      visibilityState: 'hidden' as 'hidden' | 'visible',
      addEventListener: (_: string, cb: () => void) => pendengar.add(cb),
      removeEventListener: (_: string, cb: () => void) => pendengar.delete(cb),
    };
    vi.stubGlobal('document', doc);
    const { srv, toko } = siapkan();
    let n = 0;
    srv.on('GET', '/me/orders/5', () => ({ body: pesanan(++n >= 2 ? 'paid' : 'pending') }));
    const p = toko.orders.waitForPayment(5);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(n).toBe(1); // tab tersembunyi: tidak memanggil server
    doc.visibilityState = 'visible';
    for (const cb of [...pendengar]) cb();
    await vi.advanceTimersByTimeAsync(0);
    await expect(p).resolves.toMatchObject({ status: 'paid' });
    expect(n).toBe(2);
  });
});
