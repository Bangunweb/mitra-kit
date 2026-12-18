import { describe, expect, it } from 'vitest';
import { buatState, buatVerifier, challengeS256 } from '../src/pkce';
import { acak, base64url, hashPendek, rupiah } from '../src/util';

describe('PKCE (RFC 7636)', () => {
  it('vektor uji lampiran B', async () => {
    expect(await challengeS256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('verifier 64 karakter unreserved, state 32 karakter, selalu berbeda', () => {
    const v = buatVerifier();
    expect(v).toMatch(/^[A-Za-z0-9_-]{64}$/);
    expect(buatState()).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(buatVerifier()).not.toBe(v);
  });

  it('acak memakai seluruh 64 huruf (tanpa bias jelas)', () => {
    const s = acak(20_000);
    expect(new Set(s).size).toBe(64);
  });
});

describe('util', () => {
  it('base64url tanpa padding', () => {
    expect(base64url(new Uint8Array([251, 255]))).toBe('-_8');
  });
  it('hashPendek stabil 8 heks', () => {
    expect(hashPendek('https://a.b')).toMatch(/^[0-9a-f]{8}$/);
    expect(hashPendek('https://a.b')).toBe(hashPendek('https://a.b'));
    expect(hashPendek('https://a.b')).not.toBe(hashPendek('https://a.c'));
  });
  it('rupiah', () => {
    expect(rupiah(48250)).toBe('Rp48.250');
    expect(rupiah(0)).toBe('Rp0');
    expect(rupiah(1234567)).toBe('Rp1.234.567');
    expect(rupiah(-5000)).toBe('-Rp5.000');
  });
});
