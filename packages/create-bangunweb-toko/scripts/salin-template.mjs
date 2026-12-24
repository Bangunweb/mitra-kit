// Salin starters/next dan starters/html ke templates/ (ikut terbit di paket npm).
// - node_modules/.next/out/.env*.local tidak ikut
// - .gitignore → _gitignore (npm membuang .gitignore saat publish; CLI menamai ulang)
// - versi "workspace:*" SDK diganti "^<versi paket>"
// Bila starter belum ada (pengembangan awal): peringatan saja. `--wajib` (dipakai prepublishOnly) → gagal.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('..', import.meta.url));
const starters = join(akar, '..', '..', 'starters');
const tujuan = join(akar, 'templates');
const wajib = process.argv.includes('--wajib');
const { version } = JSON.parse(readFileSync(join(akar, 'package.json'), 'utf8'));
const LEWATI = new Set([
  'node_modules',
  '.next',
  'out',
  'dist',
  '.vercel',
  '.netlify',
  '.turbo',
  'coverage',
  '.DS_Store',
  'next-env.d.ts',
  'tsconfig.tsbuildinfo',
]);

rmSync(tujuan, { recursive: true, force: true });
let kurang = 0;
for (const t of ['next', 'html']) {
  const src = join(starters, t);
  if (!existsSync(src)) {
    console.warn(`[salin-template] starters/${t} belum ada, dilewati.`);
    kurang++;
    continue;
  }
  const dst = join(tujuan, t);
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, {
    recursive: true,
    filter: (p) => {
      const n = basename(p);
      return !LEWATI.has(n) && !/^\.env(\..+)?\.local$/.test(n) && n !== '.env';
    },
  });
  if (existsSync(join(dst, '.gitignore'))) renameSync(join(dst, '.gitignore'), join(dst, '_gitignore'));
  const pj = join(dst, 'package.json');
  if (existsSync(pj)) {
    const pkg = JSON.parse(readFileSync(pj, 'utf8'));
    for (const b of ['dependencies', 'devDependencies']) {
      for (const [k, v] of Object.entries(pkg[b] ?? {}))
        if (String(v).startsWith('workspace:')) pkg[b][k] = `^${version}`;
    }
    writeFileSync(pj, `${JSON.stringify(pkg, null, 2)}\n`);
  }
  console.log(`[salin-template] templates/${t} siap.`);
}
// Folder aplikasi/ (Android + desktop), dipasang dengan `--aplikasi` atau `tambah-aplikasi`.
const apl = join(starters, '..', 'aplikasi');
if (existsSync(apl)) {
  const dst = join(tujuan, 'aplikasi');
  cpSync(apl, dst, {
    recursive: true,
    filter: (p) => !['node_modules', 'kerja', 'hasil', 'kunci', 'target'].includes(basename(p)),
  });
  renameSync(join(dst, '.gitignore'), join(dst, '_gitignore'));
  // npm tidak pernah memuat package-lock.json di dalam paket: dinamai ulang seperti .gitignore.
  renameSync(join(dst, 'package-lock.json'), join(dst, '_package-lock.json'));
  console.log('[salin-template] templates/aplikasi siap.');
} else kurang++;
if (kurang && wajib) {
  console.error('[salin-template] Template belum lengkap: paket tidak boleh diterbitkan.');
  process.exit(1);
}
