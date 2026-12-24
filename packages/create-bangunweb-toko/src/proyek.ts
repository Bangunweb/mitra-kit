/** Menyalin template dan menulis konfigurasi proyek. */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import type { Template } from './args';

/** Berkas/folder yang tidak pernah ikut disalin dari template. */
const LEWATI = new Set([
  'node_modules',
  '.next',
  'out',
  'dist',
  '.vercel',
  '.netlify',
  '.turbo',
  '.DS_Store',
  'coverage',
]);

/** Folder belum ada, atau ada tapi kosong (boleh berisi .git / .DS_Store). */
export function folderBolehDipakai(dir: string): boolean {
  if (!existsSync(dir)) return true;
  if (!statSync(dir).isDirectory()) return false;
  return readdirSync(dir).every((n) => n === '.git' || n === '.DS_Store');
}

/** Nama paket npm yang sah dari nama folder. */
export function namaPaket(folder: string): string {
  const n = basename(folder)
    .toLowerCase()
    .replace(/[^a-z0-9._~-]+/g, '-')
    .replace(/^[._-]+/, '')
    .replace(/-+$/, '')
    .slice(0, 214);
  return n || 'toko-saya';
}

/** Salin folder template secara rekursif. `_gitignore` → `.gitignore` (npm membuang .gitignore saat publish). */
export function salinTemplate(sumber: string, tujuan: string): void {
  mkdirSync(tujuan, { recursive: true });
  for (const nama of readdirSync(sumber)) {
    if (LEWATI.has(nama) || /^\.env(\..+)?\.local$/.test(nama) || nama === '.env') continue;
    const s = join(sumber, nama);
    const t = join(tujuan, nama === '_gitignore' ? '.gitignore' : nama);
    if (statSync(s).isDirectory()) salinTemplate(s, t);
    else copyFileSync(s, t);
  }
}

/**
 * Sesuaikan package.json proyek: ganti `name`, buang `private`-workspace, dan ubah versi `workspace:*`
 * menjadi `^<versi>` (template di monorepo memakai SDK dari workspace).
 */
export function sesuaikanPackageJson(dir: string, nama: string, versi: string): void {
  const p = join(dir, 'package.json');
  if (!existsSync(p)) return;
  const pkg = JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>;
  pkg.name = nama;
  pkg.version = '0.1.0';
  pkg.private = true;
  for (const bagian of ['dependencies', 'devDependencies', 'peerDependencies']) {
    const dep = pkg[bagian] as Record<string, string> | undefined;
    if (!dep) continue;
    for (const [k, v] of Object.entries(dep)) if (v.startsWith('workspace:')) dep[k] = `^${versi}`;
  }
  writeFileSync(p, `${JSON.stringify(pkg, null, 2)}\n`);
}

/** Nilai aman untuk satu baris .env (tanpa baris baru). */
function nilaiEnv(v: string): string {
  return v.replace(/[\r\n]/g, '').trim();
}

/** Tulis `.env.local` starter Next. Kunci kosong = mode contoh. */
export function tulisEnvNext(dir: string, apiUrl: string, kunci: string): string {
  const p = join(dir, '.env.local');
  const isi = [
    '# Dibuat oleh create-bangunweb-toko.',
    '# Alamat toko dan kunci publik dari panel mitra (Saluran > Website sendiri).',
    '# Kosongkan keduanya untuk mode contoh (data contoh, tanpa server).',
    `NEXT_PUBLIC_TOKO_API_URL=${nilaiEnv(apiUrl)}`,
    `NEXT_PUBLIC_TOKO_KEY=${nilaiEnv(kunci)}`,
    '',
  ].join('\n');
  writeFileSync(p, isi);
  return p;
}

/** String JS literal aman (kutip tunggal). */
function literal(v: string): string {
  return `'${v
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/[\r\n\u2028\u2029]/g, '')}'`;
}

/**
 * Isi `config.js` starter HTML. Bila template punya `apiUrl: '…'` dan `publishableKey: '…'`, hanya nilainya yang
 * diganti (komentar template dipertahankan); bila tidak, berkas ditulis baru.
 */
export function tulisConfigHtml(dir: string, apiUrl: string, kunci: string): string {
  const p = join(dir, 'config.js');
  const lama = existsSync(p) ? readFileSync(p, 'utf8') : '';
  const reApi = /(apiUrl\s*:\s*)(['"`])[^'"`]*\2/;
  const reKey = /(publishableKey\s*:\s*)(['"`])[^'"`]*\2/;
  if (reApi.test(lama) && reKey.test(lama)) {
    writeFileSync(p, lama.replace(reApi, `$1${literal(apiUrl)}`).replace(reKey, `$1${literal(kunci)}`));
  } else {
    writeFileSync(
      p,
      [
        '// Satu-satunya berkas yang wajib diisi: alamat toko + kunci publik dari panel mitra',
        '// (Saluran > Website sendiri). Kosongkan keduanya untuk mode contoh.',
        `window.TOKO_CONFIG = { apiUrl: ${literal(apiUrl)}, publishableKey: ${literal(kunci)} };`,
        '',
      ].join('\n'),
    );
  }
  return p;
}

/** 'https://sumberai.web.id' → 'id.web.sumberai' (ID aplikasi Android/desktop yang sah). null = tidak bisa ditebak. */
export function idAplikasi(alamat: string): string | null {
  let host: string;
  try {
    host = new URL(alamat).hostname;
  } catch {
    return null;
  }
  const bagian = host
    .replace(/^www\./, '')
    .split('.')
    .reverse()
    .map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
    .map((x) => (/^\d/.test(x) ? `t${x}` : x));
  if (bagian.length < 2) return null;
  if (bagian.at(-1) === 'app') bagian.push('toko');
  return bagian.join('.');
}

/** Alamat toko dari proyek yang sudah ada (config.js atau .env.local). */
export function alamatTokoProyek(dir: string): string | null {
  const baca = (f: string) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  return (
    /apiUrl["']?\s*:\s*['"`]([^'"`]+)/.exec(baca('config.js').replace(/\/\*[\s\S]*?\*\//g, ''))?.[1] ??
    /^NEXT_PUBLIC_TOKO_API_URL=(\S+)/m.exec(baca('.env.local'))?.[1] ??
    null
  );
}

/** Starter HTML bisa ditanam di aplikasi; proyek lain dimuat dari alamat websitenya. */
export function bisaDitanam(dir: string): boolean {
  return existsSync(join(dir, 'index.html')) && existsSync(join(dir, 'config.js'));
}

/** Pasang folder aplikasi/ + workflow GitHub, isi nama, ID, dan sumber isinya. */
export function pasangAplikasi(
  sumber: string,
  dir: string,
  isian: { nama?: string | null; alamatToko?: string | null; isi: string },
): void {
  const tujuan = join(dir, 'aplikasi');
  salinTemplate(sumber, tujuan);
  renameSync(join(tujuan, '_package-lock.json'), join(tujuan, 'package-lock.json'));
  const alur = join(dir, '.github', 'workflows');
  mkdirSync(alur, { recursive: true });
  copyFileSync(join(tujuan, 'github', 'aplikasi.yml'), join(alur, 'aplikasi.yml'));
  rmSync(join(tujuan, 'github'), { recursive: true });
  const p = join(tujuan, 'aplikasi.json');
  const k = JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>;
  const nama = isian.nama
    ?.replace(/[<>:"/\\|?*{}$`]/g, '')
    .trim()
    .slice(0, 40);
  if (nama) k.nama = nama;
  k.id = (isian.alamatToko && idAplikasi(isian.alamatToko)) || k.id;
  k.isi = isian.isi;
  writeFileSync(p, `${JSON.stringify(k, null, 2)}\n`);
}

/** Tulis konfigurasi sesuai template. */
export function tulisKonfigurasi(template: Template, dir: string, apiUrl: string, kunci: string): string {
  return template === 'next' ? tulisEnvNext(dir, apiUrl, kunci) : tulisConfigHtml(dir, apiUrl, kunci);
}
