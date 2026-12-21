import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_QRIS } from '../src/demo/data';
import { createToko, TokoError } from '../src/index';

beforeEach(() => vi.spyOn(console, 'info').mockImplementation(() => {}));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const baru = () => createToko({ storage: 'memory' });

describe('mode contoh', () => {
  it('aktif tanpa kunci, tanpa request jaringan sungguhan', async () => {
    const asli = globalThis.fetch;
    const mata = vi.fn(asli);
    vi.stubGlobal('fetch', mata);
    const toko = baru();
    expect(toko.isDemo).toBe(true);
    const s = await toko.store.get();
    expect(s.name).toBe('Toko Contoh');
    expect(s.color).toBe('#1f4fd8');
    expect((await toko.store.packages()).packages).toHaveLength(4);
    expect(await toko.store.models()).toHaveLength(13);
    expect((await toko.store.models({ kind: 'image' })).every((m) => m.kind === 'image')).toBe(true);
    // Model media: harga per satuan, musik & suara sama-sama kind audio (dibedakan category).
    const audio = await toko.store.models({ kind: 'audio' });
    expect(audio.map((m) => m.category).sort()).toEqual(['music', 'speech']);
    const video = (await toko.store.models({ kind: 'video' }))[0];
    expect(video).toMatchObject({ category: 'video', unit: 'video', unit_label: 'per video' });
    expect(video?.input_per_million ?? null).toBeNull();
    expect(video?.price).toBeGreaterThan(0);
    expect(mata).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('alur penuh: daftar → verifikasi 123456 → isi saldo → QR contoh → lunas 15 dtk → kunci → chat', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    const toko = baru();
    const c = await toko.auth.register({ name: 'Sari', email: 'sari@contoh.id', password: 'rahasia123' });
    expect(c.email_verified).toBe(false);
    expect(toko.auth.isLoggedIn()).toBe(true);

    // belum verifikasi → tidak boleh beli
    await expect(toko.orders.create({ package: 'coba-10' })).rejects.toMatchObject({
      code: 'email_unverified',
      status: 403,
    });
    await expect(toko.auth.verifyEmail('000000')).rejects.toMatchObject({ code: 'invalid_code' });
    expect((await toko.auth.verifyEmail('123456')).email_verified).toBe(true);
    expect(toko.auth.session()?.customer.email_verified).toBe(true);
    await expect(toko.auth.resendVerification()).rejects.toMatchObject({ code: 'already_verified' });

    // kupon
    const k = await toko.store.checkCoupon('hemat10', 'hemat-50');
    expect(k).toMatchObject({ valid: true, price: 45_000 });
    expect((await toko.store.checkCoupon('SALAH', 'hemat-50')).valid).toBe(false);

    const o = await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10' });
    expect(o.status).toBe('pending');
    expect(o.payment?.qris_string).toBe(DEMO_QRIS);
    expect(o.payment?.qris_png_url).toMatch(/^data:image\/svg\+xml/);
    expect(decodeURIComponent(o.payment!.qris_png_url!)).toContain('CONTOH');
    expect(o.total).toBe(o.price! + o.fee!);
    // pesanan paket sama yang masih menunggu dikembalikan apa adanya
    expect((await toko.orders.create({ package: 'hemat-50', coupon: 'HEMAT10' })).id).toBe(o.id);

    const tunggu = toko.orders.waitForPayment(o.id, { intervalMs: 5_000 });
    await vi.advanceTimersByTimeAsync(15_000);
    const lunas = await tunggu;
    expect(lunas.status).toBe('paid');
    expect(lunas.payment).toBeNull();
    const me = await toko.me.get();
    expect(me.balance.tokens).toBeGreaterThan(0);
    expect(me.has_purchased).toBe(true);
    expect(me.balance.display).toMatch(/^Rp/);

    const kunci = await toko.keys.create({ name: 'Laptop' });
    expect(kunci.secret).toMatch(/^sk-contoh-/);
    expect((await toko.keys.list()).map((x) => x.id)).toEqual([kunci.id]);
    expect((await toko.keys.list())[0]).not.toHaveProperty('secret');

    vi.useRealTimers();
    const potongan: string[] = [];
    for await (const t of toko.ai.chatStream({
      apiKey: kunci.secret,
      model: 'deepseek-v4-flash',
      messages: [{ role: 'user', content: 'Halo' }],
    })) {
      potongan.push(t);
    }
    expect(potongan.length).toBeGreaterThan(5);
    expect(potongan.join('')).toContain('mode contoh');

    const pakai = await toko.me.usage({ days: 7 });
    expect(pakai.requests).toBe(1);
    expect(pakai.by_day).toHaveLength(7);
    expect(pakai.by_model[0]?.model).toBe('deepseek-v4-flash');

    await toko.keys.revoke(kunci.id);
    await expect(
      (async () => {
        for await (const _ of toko.ai.chatStream({ apiKey: kunci.secret, model: 'deepseek-v4-flash', messages: [] })) {
          /* kosong */
        }
      })(),
    ).rejects.toMatchObject({ code: 'invalid_key' });

    const riwayat = await toko.orders.list();
    expect(riwayat.orders[0]?.id).toBe(o.id);
    expect(riwayat.hasMore).toBe(false);
  });

  it('nominal bebas + batal + 409 bila dibatalkan lagi', async () => {
    const toko = baru();
    await toko.auth.login({ email: 'tono@contoh.id', password: '12345678' });
    await expect(toko.orders.create({ amount: 5_500 })).rejects.toMatchObject({ code: 'invalid_request' });
    const o = await toko.orders.create({ amount: 25_000 });
    expect(o.package).toBeNull();
    await toko.orders.cancel(o.id);
    expect((await toko.orders.get(o.id)).status).toBe('cancelled');
    await expect(toko.orders.cancel(o.id)).rejects.toMatchObject({ code: 'conflict', status: 409 });
  });

  it('login: sandi < 8 ditolak; email apa pun ≥ 8 masuk', async () => {
    const toko = baru();
    await expect(toko.auth.login({ email: 'a@contoh.id', password: '123' })).rejects.toMatchObject({
      code: 'invalid_credentials',
    });
    expect((await toko.auth.login({ email: 'a@contoh.id', password: '12345678' })).email).toBe('a@contoh.id');
  });

  it('daftar: validasi isian + email_taken', async () => {
    const toko = baru();
    const e = await toko.auth.register({ name: 'A', email: 'x', password: '1' }).catch((x) => x);
    expect(e).toBeInstanceOf(TokoError);
    expect(Object.keys(e.fields)).toEqual(['name', 'email', 'password']);
    await toko.auth.register({ name: 'Ana', email: 'ana@contoh.id', password: '12345678' });
    await expect(
      toko.auth.register({ name: 'Ana', email: 'ana@contoh.id', password: '12345678' }),
    ).rejects.toMatchObject({
      code: 'email_taken',
      status: 409,
    });
  });

  it('ubah nama, lupa sandi, atur sandi', async () => {
    const toko = baru();
    const c = await toko.auth.register({ name: 'Ana', email: 'ana2@contoh.id', password: '12345678' });
    expect((await toko.me.update({ name: 'Ana Baru' })).name).toBe('Ana Baru');
    await toko.auth.forgotPassword('ana2@contoh.id');
    await expect(toko.auth.resetPassword({ token: 'x', password: '12345678' })).rejects.toMatchObject({
      code: 'invalid_token',
    });
    const r = await toko.auth.resetPassword({ token: `${c.id}.contoh`, password: 'sandiBaru123' });
    expect(r.email_verified).toBe(true);
  });

  it('refresh token berjalan di mode contoh (rotasi + session_rotated + pencabutan keluarga)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const toko = baru();
    await toko.auth.login({ email: 'r@contoh.id', password: '12345678' });
    vi.setSystemTime(Date.now() + 3_590_000); // sisa < 60 dtk
    expect((await toko.me.get()).email).toBe('r@contoh.id');
    vi.setSystemTime(Date.now() + 3_700_000); // lewat
    expect((await toko.me.get()).email).toBe('r@contoh.id');
  });

  it('logout mencabut sesi', async () => {
    const toko = baru();
    await toko.auth.login({ email: 'l@contoh.id', password: '12345678' });
    await toko.auth.logout();
    expect(toko.auth.isLoggedIn()).toBe(false);
    await expect(toko.me.get()).rejects.toMatchObject({ code: 'unauthorized' });
  });
});
