// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToko } from '../src/index';

afterEach(() => vi.restoreAllMocks());

describe('mode contoh di browser', () => {
  it('data contoh bertahan di localStorage bwtoko-demo:* dan sesi bertahan antar-instance', async () => {
    localStorage.clear();
    const a = createToko();
    await a.auth.register({ name: 'Rina', email: 'rina@contoh.id', password: '12345678' });
    expect(Object.keys(localStorage).some((k) => k.startsWith('bwtoko-demo:'))).toBe(true);
    const b = createToko(); // mis. halaman dimuat ulang
    await b.auth.ready();
    expect(b.auth.session()?.customer.name).toBe('Rina');
    expect((await b.me.get()).email).toBe('rina@contoh.id');
  });

  it('Google di mode contoh langsung masuk sebagai Pengguna Contoh lalu kembali ke returnTo', async () => {
    localStorage.clear();
    const assign = vi.spyOn(location, 'assign').mockImplementation(() => {});
    history.replaceState(null, '', 'http://localhost:3000/masuk');
    const toko = createToko();
    void toko.auth.loginWithGoogle({ returnTo: '/dasbor' });
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('http://localhost:3000/dasbor'));
    expect(toko.auth.session()?.customer).toMatchObject({ name: 'Pengguna Contoh', google_linked: true });
  });

  it('console.info "Mode contoh" dicetak sekali saja', async () => {
    vi.resetModules();
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const m = await import('../src/index');
    m.createToko();
    m.createToko();
    expect(info.mock.calls.filter((c) => String(c[0]).includes('Mode contoh')).length).toBe(1);
  });
});
