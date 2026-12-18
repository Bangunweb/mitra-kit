// Siapkan isi repo template (Bangunweb/toko-next atau Bangunweb/toko-html) dari starters/<nama>.
// - tanpa node_modules/.next/out/.env*.local
// - versi "workspace:" diganti "^<versi SDK>"
// - toko-html: juga membuat ZIP siap unggah (folder akar "toko-html/") bila --zip <berkas>
// - --sdk <spesifikasi>: ganti versi "workspace:" dengan spesifikasi lain, mis. URL tarball aset GitHub Release
//   (dipakai selama @bangunweb/toko belum terbit di npm, supaya Deploy Vercel/Netlify tetap bisa `npm install`).
// Pakai: node scripts/siapkan-template.mjs next|html <folder-keluar> [--zip toko-html.zip] [--sdk <spesifikasi>]
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const [jenis, keluar] = process.argv.slice(2);
if (!['next', 'html'].includes(jenis) || !keluar) {
  console.error('Pakai: node scripts/siapkan-template.mjs next|html <folder-keluar> [--zip berkas.zip]');
  process.exit(2);
}
const LEWATI = new Set([
  'node_modules',
  '.next',
  'out',
  '.vercel',
  '.netlify',
  '.turbo',
  '.DS_Store',
  'next-env.d.ts',
  'tsconfig.tsbuildinfo',
]);
const sumber = join('starters', jenis);
const tujuan = resolve(keluar);
rmSync(tujuan, { recursive: true, force: true });
mkdirSync(tujuan, { recursive: true });
cpSync(sumber, tujuan, {
  recursive: true,
  filter: (p) => {
    const n = basename(p);
    return !LEWATI.has(n) && !/^\.env(\..+)?\.local$/.test(n) && n !== '.env';
  },
});

// Lisensi MIT monorepo ikut ke repo template (repo template publik wajib berlisensi jelas).
if (!existsSync(join(tujuan, 'LICENSE')) && existsSync('LICENSE')) cpSync('LICENSE', join(tujuan, 'LICENSE'));

const versiSdk = JSON.parse(readFileSync('packages/toko/package.json', 'utf8')).version;
const iSdk = process.argv.indexOf('--sdk');
const spekSdk = iSdk > 0 && process.argv[iSdk + 1] ? process.argv[iSdk + 1] : `^${versiSdk}`;
const pj = join(tujuan, 'package.json');
if (existsSync(pj)) {
  const pkg = JSON.parse(readFileSync(pj, 'utf8'));
  for (const b of ['dependencies', 'devDependencies']) {
    for (const [k, v] of Object.entries(pkg[b] ?? {})) if (String(v).startsWith('workspace:')) pkg[b][k] = spekSdk;
  }
  writeFileSync(pj, `${JSON.stringify(pkg, null, 2)}\n`);
}

const iZip = process.argv.indexOf('--zip');
if (iZip > 0) {
  const zip = resolve(process.argv[iZip + 1]);
  const kerja = join(dirname(tujuan), `zip-${Date.now()}`);
  const akarZip = join(kerja, 'toko-html');
  mkdirSync(kerja, { recursive: true });
  cpSync(tujuan, akarZip, {
    recursive: true,
    filter: (p) => !/(^|\/)(\.github|\.git|package\.json)$/.test(p.slice(tujuan.length)),
  });
  rmSync(zip, { force: true });
  execFileSync('zip', ['-qr', zip, 'toko-html'], { cwd: kerja });
  rmSync(kerja, { recursive: true, force: true });
  console.log(`[siapkan-template] ZIP: ${zip}`);
}
console.log(`[siapkan-template] ${jenis} → ${tujuan} (SDK ${spekSdk})`);
