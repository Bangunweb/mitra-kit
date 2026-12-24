import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Antarmuka, Lingkungan, Pilihan } from '../src/main';

/** Folder sementara baru. */
export const tmp = () => mkdtempSync(join(tmpdir(), 'cbt-'));

/** Template tiruan meniru starters/next + starters/html. */
export function templateTiruan(): string {
  const d = tmp();
  const next = join(d, 'next');
  mkdirSync(join(next, 'src', 'inti'), { recursive: true });
  mkdirSync(join(next, 'node_modules', 'x'), { recursive: true });
  mkdirSync(join(next, '.next'), { recursive: true });
  writeFileSync(
    join(next, 'package.json'),
    JSON.stringify({
      name: 'toko-next',
      version: '1.0.0',
      dependencies: { '@bangunweb/toko': 'workspace:^', next: '^16.0.0' },
    }),
  );
  writeFileSync(join(next, 'src', 'inti', 'toko.ts'), 'export {}\n');
  writeFileSync(join(next, '_gitignore'), 'node_modules\n');
  writeFileSync(join(next, '.env.example'), 'NEXT_PUBLIC_TOKO_API_URL=\nNEXT_PUBLIC_TOKO_KEY=\n');
  writeFileSync(join(next, '.env.local'), 'RAHASIA=jangan-ikut\n');
  writeFileSync(join(next, 'node_modules', 'x', 'a.js'), '');
  const html = join(d, 'html');
  mkdirSync(join(html, 'inti'), { recursive: true });
  writeFileSync(join(html, 'index.html'), '<!doctype html>');
  writeFileSync(
    join(html, 'config.js'),
    "// Isi dari panel mitra.\nwindow.TOKO_CONFIG = {\n  apiUrl: '',\n  publishableKey: '', // pk_live_…\n};\n",
  );
  const apl = join(d, 'aplikasi');
  mkdirSync(join(apl, 'github'), { recursive: true });
  writeFileSync(join(apl, '_gitignore'), 'kunci/\n');
  writeFileSync(join(apl, '_package-lock.json'), '{}');
  writeFileSync(join(apl, 'github', 'aplikasi.yml'), 'name: Aplikasi\n');
  writeFileSync(join(apl, 'aplikasi.json'), '{ "nama": "Toko Saya", "id": "com.tokosaya.aplikasi", "isi": "bawaan" }');
  return d;
}

/** Antarmuka tiruan: jawaban diambil berurutan dari `jawaban`; semua keluaran dicatat. */
export function uiTiruan(jawaban: unknown[] = [], interaktif = true) {
  const log: string[] = [];
  const antre = [...jawaban];
  const ambil = <T>(): T | null => {
    if (!antre.length) throw new Error('Pertanyaan tak terduga');
    return antre.shift() as T | null;
  };
  const ui: Antarmuka & { log: string[]; ditanya: string[] } = {
    interaktif,
    log,
    ditanya: [],
    cetak: (t) => log.push(`cetak:${t}`),
    intro: (t) => log.push(`intro:${t}`),
    outro: (t) => log.push(`outro:${t}`),
    info: (t) => log.push(`info:${t}`),
    warn: (t) => log.push(`warn:${t}`),
    error: (t) => log.push(`error:${t}`),
    sukses: (t) => log.push(`sukses:${t}`),
    catatan: (isi, judul) => log.push(`catatan:${judul}:${isi}`),
    async text(o) {
      ui.ditanya.push(o.message);
      const v = ambil<string>();
      if (v !== null && o.validate) {
        const salah = o.validate(v);
        if (salah) throw new Error(`validate: ${salah}`);
      }
      return v;
    },
    async select<T>(o: { message: string; options: Pilihan<T>[] }) {
      ui.ditanya.push(o.message);
      const v = ambil<unknown>();
      if (typeof v === 'function') return (v as (x: Pilihan<T>[]) => T)(o.options);
      return v as T | null;
    },
    async confirm(o) {
      ui.ditanya.push(o.message);
      return ambil<boolean>();
    },
    spinner: () => ({
      start: (m) => log.push(`spin:${m}`),
      stop: (m) => log.push(`spin-stop:${m}`),
      error: (m) => log.push(`spin-err:${m}`),
    }),
  };
  return ui;
}

export interface RuteApi {
  [rute: string]: (
    body: unknown,
    h: Headers,
  ) => { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>;
}

/** fetch tiruan untuk Mitra CLI API. */
export function apiTiruan(rute: RuteApi) {
  const calls: { method: string; path: string; body: unknown; headers: Headers }[] = [];
  const f = (async (u: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(u));
    const method = init?.method ?? 'GET';
    const path = url.pathname.replace(/^\/api\/mitra-kit\/v1/, '');
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const headers = new Headers(init?.headers);
    calls.push({ method, path, body, headers });
    const h = rute[`${method} ${path}`];
    if (!h) return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
    const r = await h(body, headers);
    return new Response(r.body === undefined ? '' : JSON.stringify(r.body), {
      status: r.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  return { f, calls };
}

export function lingkungan(
  over: Partial<Lingkungan> & { ui: Antarmuka },
): Lingkungan & { dibuka: string[]; dipasang: string[] } {
  const dibuka: string[] = [];
  const dipasang: string[] = [];
  return {
    argv: [],
    cwd: tmp(),
    env: {},
    versiNode: '22.12.0',
    folderTemplate: templateTiruan(),
    buka: (u) => dibuka.push(u),
    pasang: async (pm, dir) => {
      dipasang.push(`${pm}:${dir}`);
      return true;
    },
    tidur: async () => {},
    dibuka,
    dipasang,
    ...over,
  };
}
