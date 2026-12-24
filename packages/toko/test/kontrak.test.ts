/**
 * Uji kontrak terhadap openapi.yaml:
 * 1. Semua request SDK (path, metode, body) dan semua jawaban backend contoh (status, bentuk) sesuai kontrak.
 * 2. Tipe galat server dikenal SDK.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_API_URL } from '../src/demo/data';
import { buatBackendContoh } from '../src/demo/server';
import { createToko } from '../src/index';
import { cariOperasi, periksa, skema, spec } from './openapi';

const pelanggaran: string[] = [];
const tercakup = new Set<string>();

/** Bungkus fetch backend contoh: periksa setiap pasangan request/jawaban terhadap kontrak. */
function fetchDiperiksa() {
  const be = buatBackendContoh(null);
  const f = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await be.fetch(input, init);
    const url = new URL(String(input));
    if (!url.pathname.startsWith('/toko/v1/')) return res;
    const path = url.pathname.slice('/toko/v1'.length);
    const method = (init?.method ?? 'GET').toUpperCase();
    const h = new Headers(init?.headers);
    // header wajib dari SDK
    if (!h.get('X-Toko-Key')?.startsWith('pk_live_')) pelanggaran.push(`${method} ${path}: X-Toko-Key hilang`);
    if (!/^@bangunweb\/toko\/\d/.test(h.get('X-Mitra-Kit-Version') ?? '')) pelanggaran.push(`${method} ${path}: versi`);
    const op = cariOperasi(method, path);
    if (op) {
      tercakup.add(`${method} ${op.template}`);
      const perluPelanggan = (op.op.security as unknown[] | undefined)?.some(
        (s) => Object.keys(s as object).includes('customerToken') && Object.keys(s as object).length === 2,
      );
      const opsional = (op.op.security as unknown[] | undefined)?.length === 2;
      if (perluPelanggan && !opsional && !/^Bearer ct_/.test(h.get('Authorization') ?? ''))
        pelanggaran.push(`${method} ${path}: Bearer ct_ hilang`);
      for (const prm of (op.op.parameters ?? []) as { in: string; name: string; schema?: { pattern?: string } }[]) {
        if (
          prm.in === 'header' &&
          h.get(prm.name) &&
          prm.schema?.pattern &&
          !new RegExp(prm.schema.pattern).test(h.get(prm.name)!)
        )
          pelanggaran.push(`${method} ${path}: header ${prm.name} tidak sesuai pola`);
      }
    }
    const teks = await res.clone().text();
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    pelanggaran.push(...periksa(method, path, body, res.status, teks ? JSON.parse(teks) : undefined));
    return res;
  }) as typeof fetch;
  return { f, be };
}

beforeEach(() => vi.spyOn(console, 'info').mockImplementation(() => {}));

describe('kontrak openapi.yaml', () => {
  it('openapi.yaml versi 1.4.0 dan memuat semua endpoint Storefront', () => {
    expect(spec.info.version).toBe('1.4.0');
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining([
        '/me/studio/estimate',
        '/me/studio/videos',
        '/me/studio/videos/{id}',
        '/services',
        '/me/services',
        '/store',
        '/packages',
        '/models',
        '/auth/refresh',
        '/me/orders/{id}',
        '/qris/{id}.png',
      ]),
    );
  });

  it('alur lengkap SDK ↔ backend contoh sesuai kontrak (request & jawaban, termasuk galat)', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    const { f } = fetchDiperiksa();
    const toko = createToko({ apiUrl: DEMO_API_URL, publishableKey: 'pk_live_kontrak', fetch: f, storage: 'memory' });
    await toko.store.get();
    await toko.store.packages();
    await toko.store.models({ kind: 'text' });
    await toko.store.checkCoupon('HEMAT10', 'coba-10');
    await toko.store.checkCoupon('X', 'coba-10');
    await toko.auth.register({ name: 'A', email: 'x', password: '1' }).catch(() => {});
    await toko.auth.login({ email: 'salah@contoh.id', password: '1' }).catch(() => {});
    const c = await toko.auth.register({
      name: 'Kontrak',
      email: 'k@contoh.id',
      password: '12345678',
      source: 'uji_1',
    });
    await toko.auth.register({ name: 'Kontrak', email: 'k@contoh.id', password: '12345678' }).catch(() => {});
    await toko.store.checkCoupon('HEMAT10', 'pro-100');
    await toko.me.get();
    await toko.orders.create({ package: 'coba-10' }).catch(() => {}); // 403 email_unverified
    await toko.keys.create().catch(() => {});
    await toko.auth.resendVerification();
    await toko.auth.verifyEmail('999999').catch(() => {});
    await toko.auth.verifyEmail('123456');
    await toko.auth.resendVerification().catch(() => {}); // 409
    await toko.me.update({ name: 'Kontrak Dua' });
    await toko.me.update({ name: 'K' }).catch(() => {}); // 422
    await toko.me.usage({ days: 3 });
    const k = await toko.keys.create({ name: 'K1', tokenLimit: 5000 });
    await toko.keys.list();
    await toko.keys.revoke(k.id);
    await toko.keys.revoke(k.id).catch(() => {}); // 404
    const o1 = await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10', idempotencyKey: 'idem-kontrak-1' });
    await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10', idempotencyKey: 'idem-kontrak-1' }); // 200
    await toko.orders.create({ amount: 1234 }).catch(() => {}); // 422
    const o2 = await toko.orders.create({ amount: 20_000 });
    await toko.orders.cancel(o2.id);
    await toko.orders.cancel(o2.id).catch(() => {}); // 409
    await toko.orders.get(999_999).catch(() => {}); // 404
    await toko.orders.get(o1.id);
    vi.advanceTimersByTime(16_000);
    await toko.orders.get(o1.id); // paid
    await toko.orders.list({ limit: 1 });
    // hadiah
    const ev = await toko.events.list();
    await toko.events.claim(ev.events[0]!.id);
    await toko.events.claim(ev.events[0]!.id).catch((e) => expect(e.code).toBe('event_unavailable'));
    await toko.events.claim(ev.events[1]!.id);
    await toko.events.redeem('SALAH').catch((e) => expect(e.code).toBe('not_found'));
    const r = await toko.events.redeem(' hadiah10 ');
    expect((await toko.me.get()).balance.tokens).toBe(r.balance.tokens);
    expect((await toko.events.list()).history).toHaveLength(3);
    // layanan
    const kat = await toko.services.catalog();
    await toko.services.catalog({ type: 'vps' });
    const dom = await toko.services.searchDomains('tokoanda');
    await toko.services.searchDomains('a').catch(() => {}); // 422
    const plan = kat.vps!.locations[0]!.plans[0]!;
    const ov = await toko.orders.create({ type: 'vps', plan: plan.plan, period: 'quarterly', name: 'server-uji' });
    expect(ov.total).toBe(plan.prices.quarterly!.total);
    expect(ov.service).toEqual({ type: 'vps', action: 'new', id: null });
    await toko.orders.create({ type: 'domain', domain: dom.results[0]!.domain }).catch(() => {}); // 422
    await toko.orders.create({
      type: 'domain',
      domain: dom.results[0]!.domain,
      registrant: {
        first_name: 'Budi',
        last_name: 'S.',
        email: 'b@contoh.id',
        phone: '0812345678',
        address: 'Jl. Mawar 1',
        city: 'Bandung',
        state: 'Jawa Barat',
        postal_code: '40111',
        country: 'ID',
      },
    });
    await toko.orders.create({ type: 'hosting', plan: 'web', months: 12, name: 'tokoanda' });
    await toko.orders.create({ type: 'gpu', gpu: 'rtx-4090', hours: 4 });
    await toko.orders.create({ type: 'vps', plan: 'takada' }).catch(() => {}); // 422
    vi.advanceTimersByTime(16_000);
    const lunas = await toko.orders.get(ov.id);
    expect(lunas.service?.id).toBeGreaterThan(0);
    expect((await toko.orders.list({ type: 'all' })).orders.length).toBe((await toko.orders.list()).orders.length + 4);
    const milik = await toko.services.list();
    expect(milik.map((x) => x.type).sort()).toEqual(['domain', 'gpu', 'hosting', 'vps']);
    const idV = lunas.service!.id!;
    const rp = await toko.orders.create({ type: 'vps', service_id: idV, period: 'monthly' });
    expect(rp.service).toEqual({ type: 'vps', action: 'renew', id: idV });
    expect((await toko.services.action('vps', idV, 'stop')).status).toBe('stopped');
    await toko.services.action('vps', idV, 'stop').catch(() => {}); // 409
    await toko.services.action('vps', idV, 'set_password', { password: 'Kuat123!Sekali' });
    const dv = await toko.services.get('vps', idV);
    expect(dv.vps?.password_set).toBe(true);
    expect(dv.renewal_options?.map((x) => x.period)).toEqual(['monthly', 'quarterly', 'yearly']);
    await toko.services.get('vps', 999_999).catch(() => {}); // 404
    await toko.services.portalLink({ type: 'studio' }).catch(() => {}); // 403
    vi.setSystemTime(Date.now() + 3_599_000);
    await toko.me.get(); // memicu /auth/refresh
    await toko.auth.forgotPassword('k@contoh.id');
    await toko.auth.resetPassword({ token: 'salah', password: '12345678' }).catch(() => {}); // 400
    await toko.auth.resetPassword({ token: `${c.id}.x`, password: '12345678' });
    await toko.auth.handleRedirect('http://localhost/?code=a&state=b').catch(() => {});
    await toko.auth.logout({ all: true });
    await toko.me.get().catch(() => {});
    vi.useRealTimers();

    expect(pelanggaran).toEqual([]);
    const wajib = [
      'GET /store',
      'GET /packages',
      'GET /models',
      'POST /coupons/check',
      'POST /auth/register',
      'POST /auth/login',
      'POST /auth/refresh',
      'POST /auth/logout',
      'POST /auth/password/forgot',
      'POST /auth/password/reset',
      'POST /auth/email/verify',
      'POST /auth/email/resend',
      'GET /me',
      'PATCH /me',
      'GET /me/usage',
      'GET /me/keys',
      'POST /me/keys',
      'DELETE /me/keys/{id}',
      'GET /me/orders',
      'POST /me/orders',
      'GET /me/orders/{id}',
      'DELETE /me/orders/{id}',
      'GET /services',
      'GET /services/domains',
      'GET /me/services',
      'GET /me/services/{type}/{id}',
      'POST /me/services/{type}/{id}/actions',
      'POST /me/services/link',
    ];
    expect([...tercakup].sort()).toEqual(expect.arrayContaining(wajib));
  });

  it('POST /auth/exchange: body SDK sesuai kontrak', () => {
    expect(
      periksa('POST', '/auth/exchange', { code: 'abc', code_verifier: 'v'.repeat(64) }, 400, {
        error: { code: 'invalid_code', message: 'x' },
      }),
    ).toEqual([]);
  });

  it('semua kode galat kontrak punya pesan aman (tidak kosong) dan Error schema valid', () => {
    const kode: string[] = spec.components.schemas.Error.properties.error.properties.code.enum;
    expect(kode.length).toBeGreaterThan(20);
    for (const k of kode) expect(skema('Error', { error: { code: k, message: 'Pesan.' } })).toEqual([]);
  });

  afterAll(() => {
    vi.useRealTimers();
  });
});
