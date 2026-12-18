/**
 * Uji kontrak NYATA (baca-saja) terhadap toko sungguhan. Hanya jalan bila env diisi:
 *   TOKO_NYATA_URL=https://sumberai.web.id TOKO_NYATA_PK=pk_live_… pnpm vitest run test/nyata.test.ts
 * Tidak membuat akun/pesanan; hanya GET publik + request yang ditolak sebelum menyentuh data.
 */
import { describe, expect, it } from 'vitest';
import { createToko, TokoError } from '../src/index';
import { skema } from './openapi';

const URL_NYATA = process.env.TOKO_NYATA_URL;
const PK = process.env.TOKO_NYATA_PK;
const base = `${URL_NYATA}/toko/v1`;

describe.skipIf(!URL_NYATA || !PK)('kontrak nyata (baca-saja)', () => {
  const toko = () =>
    createToko({ apiUrl: URL_NYATA, publishableKey: PK, storage: 'memory', appVersion: 'uji-kontrak/1' });

  it('GET /store, /packages, /models lewat SDK sesuai skema', async () => {
    const t = toko();
    const s = await t.store.get();
    expect(skema('Store', s)).toEqual([]);
    expect(s.ai_base_url).toMatch(/^https:\/\//);
    const p = await t.store.packages();
    expect(skema('PackageList', p)).toEqual([]);
    for (const x of p.packages) expect(x.total).toBe(x.price + x.fee);
    const m = await t.store.models();
    expect(m.length).toBeGreaterThan(0);
    for (const x of m) expect(skema('Model', x)).toEqual([]);
    const teks = await t.store.models({ kind: 'text' });
    expect(teks.every((x) => x.kind === undefined || x.kind === 'text')).toBe(true);
  });

  it('header jawaban: no-store, X-Request-Id; CORS mencerminkan origin localhost', async () => {
    const r = await fetch(`${base}/store`, { headers: { 'X-Toko-Key': PK!, Origin: 'http://localhost:5173' } });
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.headers.get('x-request-id')).toBeTruthy();
    expect(r.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(r.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('preflight OPTIONS mengizinkan semua header yang dikirim SDK', async () => {
    const r = await fetch(`${base}/me/orders`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:3000',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,x-toko-key,authorization,idempotency-key,x-mitra-kit-version',
      },
    });
    expect(r.status).toBe(204);
    const izin = (r.headers.get('access-control-allow-headers') ?? '').toLowerCase();
    for (const h of ['content-type', 'x-toko-key', 'authorization', 'idempotency-key', 'x-mitra-kit-version'])
      expect(izin).toContain(h);
    expect((r.headers.get('access-control-allow-methods') ?? '').toUpperCase()).toContain('PATCH');
  });

  it('galat nyata dipetakan SDK: kunci salah, origin asing, origin wajib, sesi palsu, jalur tak ada', async () => {
    const salah = createToko({ apiUrl: URL_NYATA, publishableKey: 'pk_live_salahsalahsalah', storage: 'memory' });
    const e1 = await salah.store.get().catch((e) => e);
    expect(e1).toBeInstanceOf(TokoError);
    expect(e1).toMatchObject({ code: 'invalid_key', status: 403 });
    expect(e1.requestId).toBeTruthy();

    const r2 = await fetch(`${base}/store`, { headers: { 'X-Toko-Key': PK!, Origin: 'https://evil.example' } });
    expect(r2.status).toBe(403);
    expect((await r2.json()).error.code).toBe('origin_not_allowed');
    expect(r2.headers.get('access-control-allow-origin')).toBe('https://evil.example');

    // POST tanpa Origin dengan pk_ → ditolak sebelum menyentuh data
    const e3 = await toko()
      .auth.forgotPassword('tidak-ada@example.com')
      .catch((e) => e);
    expect(e3).toMatchObject({ code: 'origin_required', status: 403 });

    const r4 = await fetch(`${base}/me`, {
      headers: { 'X-Toko-Key': PK!, Origin: 'http://localhost:3000', Authorization: 'Bearer ct_palsu' },
    });
    expect(r4.status).toBe(401);
    const b4 = await r4.json();
    expect(skema('Error', b4)).toEqual([]);
    expect(b4.error.code).toBe('unauthorized');

    const r5 = await fetch(`${base}/tidak-ada`, { headers: { 'X-Toko-Key': PK!, Origin: 'http://localhost:3000' } });
    expect(r5.status).toBe(404);
    expect(r5.headers.get('content-type')).toContain('application/json');
    expect((await r5.json()).error.code).toBe('not_found');

    const r6 = await fetch(`${base}/store`);
    expect(r6.status).toBe(401);
    expect((await r6.json()).error.code).toBe('invalid_key');
  });

  it('respons tidak menyebut nama platform (white-label)', async () => {
    const r = await fetch(`${base}/store`, { headers: { 'X-Toko-Key': PK! } });
    const teks = await r.text();
    expect(teks.toLowerCase()).not.toContain('bangunweb');
  });
});
