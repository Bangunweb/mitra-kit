/** Uji hasil build (dist/). Dilewati bila belum `pnpm build`. */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const dist = new URL('../dist/', import.meta.url);
const ada = existsSync(new URL('index.mjs', dist));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

describe.skipIf(!ada)('dist', () => {
  it('ESM: VERSION = versi package.json; mode contoh jalan', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const m = await import(new URL('index.mjs', dist).href);
    expect(m.VERSION).toBe(pkg.version);
    const toko = m.createToko({ storage: 'memory' });
    expect((await toko.store.get()).name).toBe('Toko Contoh');
  });

  it('CJS: require() berfungsi', () => {
    const m = createRequire(import.meta.url)(new URL('index.cjs', dist).pathname);
    expect(typeof m.createToko).toBe('function');
    expect(m.TokoError).toBeTypeOf('function');
  });

  it('IIFE: window.BangunWebToko tersedia tanpa modul lain', async () => {
    const kode = readFileSync(new URL('toko.global.js', dist), 'utf8');
    const ctx: Record<string, unknown> = {
      console: { info() {}, warn() {}, error() {} },
      URL,
      URLSearchParams,
      Headers,
      Response,
      ReadableStream,
      TextEncoder,
      TextDecoder,
      AbortController,
      DOMException,
      crypto: globalThis.crypto,
      setTimeout,
      clearTimeout,
      btoa,
      JSON,
      Promise,
    };
    ctx.window = ctx;
    runInNewContext(kode, ctx);
    const g = ctx.BangunWebToko as { createToko: (o: object) => any; VERSION: string };
    expect(g.VERSION).toBe(pkg.version);
    const toko = g.createToko({ storage: 'memory' });
    expect(toko.isDemo).toBe(true);
    expect((await toko.store.packages()).packages.length).toBe(4);
  });

  it('d.ts mengekspor tipe utama', () => {
    const dts = readFileSync(new URL('index.d.ts', dist), 'utf8');
    for (const n of [
      'createToko',
      'TokoError',
      'TokoOptions',
      'Store',
      'Order',
      'Customer',
      'SessionInfo',
      'StorageAdapter',
    ]) {
      expect(dts).toContain(n);
    }
  });
});
