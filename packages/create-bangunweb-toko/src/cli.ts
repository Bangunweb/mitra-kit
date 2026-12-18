/**
 * Menghubungkan alur utama dengan terminal (@clack/prompts). Dimuat oleh index.ts SESUDAH versi Node dicek,
 * karena @clack/prompts butuh Node.js 20.12+ (impor `styleText` dari node:util gagal di versi lebih lama).
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as p from '@clack/prompts';
import pc from 'picocolors';
import { type Antarmuka, jalankan } from './main';
import type { PengelolaPaket } from './pm';

function batal<T>(v: T | symbol): T | null {
  return p.isCancel(v) ? null : (v as T);
}

const ui: Antarmuka = {
  interaktif: Boolean(process.stdin.isTTY && process.stdout.isTTY) && !process.env.CI,
  cetak: (t) => {
    process.stdout.write(`${t}\n`);
  },
  intro: (t) => p.intro(pc.bgBlue(pc.white(` ${t} `))),
  outro: (t) => p.outro(t),
  info: (t) => p.log.info(t),
  warn: (t) => p.log.warn(t),
  error: (t) => p.log.error(pc.red(t)),
  sukses: (t) => p.log.success(t),
  catatan: (isi, judul) => p.note(isi, judul),
  text: async (o) => {
    const { validate, ...lain } = o;
    return batal<string>(await p.text({ ...lain, validate: validate ? (v) => validate(v ?? '') : undefined }));
  },
  select: async (o) => batal(await p.select(o as Parameters<typeof p.select>[0])) as never,
  confirm: async (o) => batal<boolean>(await p.confirm(o)),
  spinner: () => {
    const s = p.spinner();
    return { start: (m) => s.start(m), stop: (m) => s.stop(m), error: (m) => s.error(m) };
  },
};

/** Buka URL di browser bawaan; galat diabaikan (pengguna tetap bisa menyalin alamat). */
function buka(url: string): void {
  if (process.env.BROWSER === 'none') return;
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', url.replace(/&/g, '^&')]]
        : ['xdg-open', [url]];
  try {
    const c = spawn(cmd as string, args as string[], { stdio: 'ignore', detached: true });
    c.on('error', () => {});
    c.unref();
  } catch {
    /* abaikan */
  }
}

/** Jalankan `<pm> install` dengan keluaran ke terminal. */
function pasang(pm: PengelolaPaket, dir: string): Promise<boolean> {
  return new Promise((selesai) => {
    const c = spawn(pm, ['install'], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
    c.on('error', () => selesai(false));
    c.on('close', (kode) => selesai(kode === 0));
  });
}

jalankan({
  argv: process.argv.slice(2),
  cwd: process.cwd(),
  env: process.env,
  versiNode: process.versions.node,
  ui,
  folderTemplate: fileURLToPath(new URL('../templates/', import.meta.url)),
  buka,
  pasang,
})
  .then((kode) => {
    process.exitCode = kode;
  })
  .catch((e: unknown) => {
    p.log.error(pc.red(`Galat tak terduga: ${e instanceof Error ? e.message : String(e)}`));
    p.log.info('Laporkan di https://github.com/Bangunweb/mitra-kit/issues');
    process.exitCode = 1;
  });
