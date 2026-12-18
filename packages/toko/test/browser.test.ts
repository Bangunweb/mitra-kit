// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createToko, TokoError } from '../src/index';
import { API, PK } from './bantu';

describe('lingkungan browser', () => {
  it('secretKey di browser dilempar saat createToko', () => {
    expect(typeof window).toBe('object');
    let e: unknown;
    try {
      createToko({ apiUrl: API, secretKey: 'sk_live_bocor' });
    } catch (x) {
      e = x;
    }
    expect(e).toBeInstanceOf(TokoError);
    expect((e as TokoError).code).toBe('secret_key_in_browser');
  });

  it('bawaan storage = localStorage dengan kunci bwtoko:<hash>', async () => {
    localStorage.clear();
    const toko = createToko({
      apiUrl: API,
      publishableKey: PK,
      fetch: (async () =>
        new Response(
          JSON.stringify({
            access_token: 'ct_a',
            refresh_token: 'rt_a',
            expires_in: 3600,
            customer: {
              id: 1,
              name: 'A',
              email: 'a@b.co',
              email_verified: true,
              balance: { tokens: 0, display: 'Rp0' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )) as typeof fetch,
    });
    await toko.auth.login({ email: 'a@b.co', password: '12345678' });
    const kunci = Object.keys(localStorage).find((k) => k.startsWith('bwtoko:'));
    expect(kunci).toMatch(/^bwtoko:[0-9a-f]{8}$/);
    expect(JSON.parse(localStorage.getItem(kunci!)!).access).toBe('ct_a');
    // token tidak pernah ditulis ke URL
    expect(location.href).not.toContain('ct_a');
  });

  it('event storage dari tab lain memperbarui sesi + onChange', async () => {
    localStorage.clear();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: 'bwtoko:tab' });
    await toko.auth.ready();
    const terima: unknown[] = [];
    toko.auth.onChange((s) => terima.push(s));
    const nilai = JSON.stringify({
      access: 'ct_tab2',
      refresh: 'rt_tab2',
      expiresAt: Date.now() + 3600_000,
      customer: {
        id: 2,
        name: 'Tab Dua',
        email: 't@b.co',
        email_verified: true,
        balance: { tokens: 0, display: 'Rp0' },
      },
    });
    window.dispatchEvent(new StorageEvent('storage', { key: 'bwtoko:tab', newValue: nilai }));
    expect(toko.auth.isLoggedIn()).toBe(true);
    expect(toko.auth.session()?.customer.name).toBe('Tab Dua');
    window.dispatchEvent(new StorageEvent('storage', { key: 'bwtoko:tab', newValue: null }));
    expect(toko.auth.isLoggedIn()).toBe(false);
    expect(terima.length).toBe(2);
    expect(terima[1]).toBeNull();
  });
});
