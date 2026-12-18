import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToko, isTokoError } from '../src/index';
import { acak } from '../src/util';

// Meniru Node 18: globalThis.crypto tidak ada tanpa flag.
const tanpaCrypto = () => vi.stubGlobal('crypto', undefined);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('tanpa Web Crypto (Node 18)', () => {
  it('acak() melempar TokoError not_supported yang jelas, bukan TypeError', () => {
    tanpaCrypto();
    let galat: unknown;
    try {
      acak(8);
    } catch (e) {
      galat = e;
    }
    expect(isTokoError(galat)).toBe(true);
    expect((galat as { code: string }).code).toBe('not_supported');
    expect((galat as Error).message).toMatch(/Node\.js 20/);
  });

  it('mode contoh tidak menyamarkan galat program sebagai network_error', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    tanpaCrypto();
    const toko = createToko({ storage: 'memory' });
    await expect(toko.store.get()).rejects.toMatchObject({ name: 'TokoError', code: 'not_supported' });
  });

  it('orders.create dengan kunci rahasia gagal sebagai TokoError, bukan TypeError mentah', async () => {
    tanpaCrypto();
    const f = vi.fn();
    const toko = createToko({
      apiUrl: 'https://contoh.bangunweb.com/toko/v1',
      secretKey: 'sk_live_uji',
      clientIp: '203.0.113.5',
      fetch: f,
    });
    await expect(toko.orders.create({ package: 'bibit' } as never)).rejects.toMatchObject({
      name: 'TokoError',
      code: 'not_supported',
    });
    expect(f).not.toHaveBeenCalled();
  });

  it('fetch jaringan yang benar-benar gagal tetap network_error', async () => {
    const toko = createToko({
      apiUrl: 'https://contoh.bangunweb.com/toko/v1',
      publishableKey: 'pk_live_uji',
      fetch: () => Promise.reject(new TypeError('fetch failed')),
      retry: false,
    } as never);
    await expect(toko.store.get()).rejects.toMatchObject({ code: 'network_error' });
  });
});
