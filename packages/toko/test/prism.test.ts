/**
 * Uji kontrak terhadap mock Prism dari openapi.yaml (Prism memvalidasi SETIAP request SDK terhadap kontrak).
 * Jalan bila PRISM_URL diisi, mis. lewat `pnpm test:prism` (scripts/uji-prism.mjs menyalakan Prism otomatis).
 */
import { describe, expect, it } from 'vitest';
import { createToko } from '../src/index';
import { periksa } from './openapi';

const PRISM = process.env.PRISM_URL;

describe.skipIf(!PRISM)('kontrak terhadap Prism mock', () => {
  it('semua metode SDK lolos validasi request Prism dan jawaban sesuai kontrak', async () => {
    const salah: string[] = [];
    const f = (async (u: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(u));
      const path = url.pathname.replace(/^\/toko\/v1/, '');
      const res = await fetch(`${PRISM}${path}${url.search}`, init);
      const teks = await res.clone().text();
      let body: unknown;
      try {
        body = teks ? JSON.parse(teks) : undefined;
      } catch {
        body = teks;
      }
      // Prism menjawab 422 + type stoplight bila REQUEST tidak sesuai kontrak.
      if (typeof body === 'object' && body && String((body as { type?: string }).type ?? '').includes('stoplight')) {
        salah.push(
          `${init?.method ?? 'GET'} ${path}: ${JSON.stringify((body as { validation?: unknown }).validation ?? body)}`,
        );
      } else {
        const reqBody = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
        salah.push(...periksa(init?.method ?? 'GET', path, reqBody, res.status, body));
      }
      // Contoh token di kontrak ("ct_…") memuat karakter non-ASCII: ganti agar bisa dipakai sebagai header.
      if (body && typeof body === 'object' && 'access_token' in body) {
        const b = { ...(body as Record<string, unknown>), access_token: 'ct_prism', refresh_token: 'rt_prism' };
        return new Response(JSON.stringify(b), { status: res.status, headers: res.headers });
      }
      return res;
    }) as typeof fetch;

    const toko = createToko({
      apiUrl: 'https://mock.invalid',
      publishableKey: 'pk_live_prism',
      fetch: f,
      storage: 'memory',
    });
    await toko.store.get();
    await toko.store.packages();
    await toko.store.models({ kind: 'text' });
    await toko.store.checkCoupon('HEMAT10', 'hemat-50');
    await toko.auth.register({ name: 'Prism Uji', email: 'prism@example.com', password: '12345678', source: 'uji' });
    await toko.auth.login({ email: 'prism@example.com', password: '12345678' });
    expect(toko.auth.isLoggedIn()).toBe(true);
    await toko.me.get();
    await toko.me.update({ name: 'Prism Dua' });
    await toko.me.usage({ days: 30 });
    await toko.keys.list();
    await toko.keys.create({ name: 'k', tokenLimit: 100 });
    await toko.keys.revoke(1);
    await toko.orders.list({ limit: 10, before: 50 });
    await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10' });
    await toko.orders.create({ amount: 25000 });
    await toko.orders.get(1);
    await toko.orders.cancel(1);
    await toko.auth.verifyEmail('123456');
    await toko.auth.resendVerification();
    await toko.auth.forgotPassword('prism@example.com');
    await toko.auth.resetPassword({ token: 'abc.def', password: '12345678' });
    await toko.auth.logout({ all: false });
    expect(salah).toEqual([]);
  });
});
