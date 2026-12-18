// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createToko, TokoError } from '../src/index';
import { challengeS256 } from '../src/pkce';
import { API, PK, serverTiruan, sesiContoh } from './bantu';

const KUNCI = 'bwtoko:g';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  history.replaceState(null, '', 'http://localhost:3000/masuk?dari=tiktok#atas');
});
afterEach(() => vi.restoreAllMocks());

function tangkapAssign() {
  const tujuan: string[] = [];
  vi.spyOn(location, 'assign').mockImplementation((u: string | URL) => {
    tujuan.push(String(u));
  });
  return tujuan;
}

describe('loginWithGoogle', () => {
  it('membuat PKCE S256 + state, simpan di sessionStorage, arahkan ke /toko/v1/auth/google', async () => {
    const tujuan = tangkapAssign();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    void toko.auth.loginWithGoogle();
    await vi.waitFor(() => expect(tujuan.length).toBe(1));
    const u = new URL(tujuan[0]!);
    expect(u.origin + u.pathname).toBe(`${API}/toko/v1/auth/google`);
    expect(u.searchParams.get('key')).toBe(PK);
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('return_to')).toBe('http://localhost:3000/masuk?dari=tiktok');
    const simpan = JSON.parse(sessionStorage.getItem(`${KUNCI}:pkce`)!);
    expect(simpan.verifier).toHaveLength(64);
    expect(simpan.state).toBe(u.searchParams.get('state'));
    expect(simpan.state).toHaveLength(32);
    expect(u.searchParams.get('code_challenge')).toBe(await challengeS256(simpan.verifier));
    // verifier tidak pernah ikut ke URL
    expect(tujuan[0]).not.toContain(simpan.verifier);
  });

  it('returnTo relatif dijadikan absolut dan dibersihkan dari code/state', async () => {
    const tujuan = tangkapAssign();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    void toko.auth.loginWithGoogle({ returnTo: '/dasbor?code=lama&tab=saldo' });
    await vi.waitFor(() => expect(tujuan.length).toBe(1));
    expect(new URL(tujuan[0]!).searchParams.get('return_to')).toBe('http://localhost:3000/dasbor?tab=saldo');
  });

  it('referral + source ikut ke URL (dirapikan); kosong tidak dikirim', async () => {
    const tujuan = tangkapAssign();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    void toko.auth.loginWithGoogle({ returnTo: '/masuk', referral: ' AB12CD ', source: 'Promo IG!' });
    await vi.waitFor(() => expect(tujuan.length).toBe(1));
    const u = new URL(tujuan[0]!);
    expect(u.searchParams.get('referral')).toBe('AB12CD');
    expect(u.searchParams.get('source')).toBe('promo-ig');

    const tujuan2 = tangkapAssign();
    void toko.auth.loginWithGoogle({ referral: ' ', source: '!!!' });
    await vi.waitFor(() => expect(tujuan2.length).toBe(1));
    const u2 = new URL(tujuan2[0]!);
    expect(u2.searchParams.has('referral')).toBe(false);
    expect(u2.searchParams.has('source')).toBe(false);
  });
});

describe('handleRedirect', () => {
  async function siapkanPkce(toko: ReturnType<typeof createToko>) {
    const tujuan = tangkapAssign();
    void toko.auth.loginWithGoogle();
    await vi.waitFor(() => expect(tujuan.length).toBe(1));
    return JSON.parse(sessionStorage.getItem(`${KUNCI}:pkce`)!) as { verifier: string; state: string };
  }

  it('tanpa code/error → null tanpa request', async () => {
    const srv = serverTiruan();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: srv.fetch });
    expect(await toko.auth.handleRedirect()).toBeNull();
    expect(srv.calls.length).toBe(0);
  });

  it('sukses: tukar code + verifier, simpan sesi, bersihkan URL', async () => {
    const srv = serverTiruan().on('POST', '/auth/exchange', () => ({ body: sesiContoh() }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: srv.fetch });
    const p = await siapkanPkce(toko);
    history.replaceState(null, '', `http://localhost:3000/masuk?dari=tiktok&code=KODE1&state=${p.state}#atas`);
    const c = await toko.auth.handleRedirect();
    expect(c?.name).toBe('Budi');
    expect(srv.calls[0]!.body).toEqual({ code: 'KODE1', code_verifier: p.verifier });
    expect(location.href).toBe('http://localhost:3000/masuk?dari=tiktok#atas');
    expect(sessionStorage.getItem(`${KUNCI}:pkce`)).toBeNull();
    expect(toko.auth.isLoggedIn()).toBe(true);
  });

  it('state salah → invalid_code, tanpa request, URL tetap dibersihkan', async () => {
    const srv = serverTiruan();
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: srv.fetch });
    await siapkanPkce(toko);
    history.replaceState(null, '', 'http://localhost:3000/masuk?code=KODE1&state=PALSU');
    const e = await toko.auth.handleRedirect().catch((x) => x);
    expect(e).toBeInstanceOf(TokoError);
    expect(e.code).toBe('invalid_code');
    expect(srv.calls.filter((c) => c.method === 'POST').length).toBe(0);
    expect(location.search).toBe('');
  });

  it('tanpa PKCE tersimpan (tab lain / kedaluwarsa) → invalid_code', async () => {
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    const e = await toko.auth.handleRedirect('http://localhost:3000/masuk?code=X&state=Y').catch((x) => x);
    expect(e.code).toBe('invalid_code');
  });

  it('PKCE lebih dari 15 menit → invalid_code', async () => {
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    sessionStorage.setItem(
      `${KUNCI}:pkce`,
      JSON.stringify({ verifier: 'v'.repeat(64), state: 'S'.repeat(32), returnTo: '/', t: Date.now() - 16 * 60_000 }),
    );
    const e = await toko.auth.handleRedirect(`http://localhost:3000/?code=X&state=${'S'.repeat(32)}`).catch((x) => x);
    expect(e.code).toBe('invalid_code');
  });

  it.each([
    ['access_denied', 'Masuk Google dibatalkan.'],
    ['google_unavailable', 'Masuk dengan Google belum tersedia di toko ini.'],
    ['google_failed', 'Masuk dengan Google gagal. Coba lagi.'],
    ['account_disabled', 'Masuk dengan Google gagal. Coba lagi.'],
  ])('error=%s → TokoError dengan pesan Indonesia', async (kode, pesan) => {
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: serverTiruan().fetch });
    history.replaceState(null, '', `http://localhost:3000/masuk?error=${kode}&state=abc`);
    const e = await toko.auth.handleRedirect().catch((x) => x);
    expect(e).toMatchObject({ code: kode, message: pesan });
    expect(location.search).toBe('');
  });

  it('kode dipakai dua kali → galat server diteruskan', async () => {
    const srv = serverTiruan().on('POST', '/auth/exchange', () => ({
      status: 400,
      body: { error: { code: 'invalid_code', message: 'Kode masuk tidak berlaku. Coba masuk lagi.' } },
    }));
    const toko = createToko({ apiUrl: API, publishableKey: PK, storageKey: KUNCI, fetch: srv.fetch });
    const p = await siapkanPkce(toko);
    const e = await toko.auth.handleRedirect(`http://localhost:3000/?code=K&state=${p.state}`).catch((x) => x);
    expect(e).toMatchObject({ code: 'invalid_code', status: 400 });
  });
});
