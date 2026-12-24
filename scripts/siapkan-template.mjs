// Siapkan isi repo template (Bangunweb/toko-next atau Bangunweb/toko-html) dari starters/<nama>.
// - tanpa node_modules/.next/out/.env*.local
// - versi "workspace:" diganti "^<versi SDK>"
// - toko-html: juga membuat ZIP siap unggah (folder akar "toko-html/") bila --zip <berkas>
// - --sdk <spesifikasi>: ganti versi "workspace:" dengan spesifikasi lain, mis. URL tarball aset GitHub Release
//   (dipakai selama @bangunweb/toko belum terbit di npm, supaya Deploy Vercel/Netlify tetap bisa `npm install`).
// - Otomatis selama @bangunweb/toko@<versi> belum ada di registry npm (cek sekali; gagal cek = dianggap belum):
//   * next: versi "workspace:" → URL tarball aset GitHub Release v<versi> (kecuali --sdk diberikan);
//   * html: semua *.html diberi <html data-sdk="lokal"> → SDK dari salinan lokal, tanpa 404 jsDelivr di konsol.
//   Paksa dengan --sdk-lokal / --sdk-cdn (tanpa cek registry).
// Pakai: node scripts/siapkan-template.mjs next|html <folder-keluar> [--zip toko-html.zip] [--sdk <spesifikasi>]
//        [--sdk-lokal | --sdk-cdn]
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Folder aplikasi/ (Android + desktop) + workflow pembuatnya. Tidak ikut ZIP: ZIP diunggah mentah ke hosting publik.
cpSync('aplikasi', join(tujuan, 'aplikasi'), {
  recursive: true,
  filter: (p) => !['node_modules', 'kerja', 'hasil', 'kunci', 'target', 'github'].includes(basename(p)),
});
mkdirSync(join(tujuan, '.github/workflows'), { recursive: true });
cpSync('aplikasi/github/aplikasi.yml', join(tujuan, '.github/workflows/aplikasi.yml'));
if (jenis === 'next') {
  // Next.js butuh server: aplikasi memuat alamat website, bukan menyalin isinya.
  const p = join(tujuan, 'aplikasi/aplikasi.json');
  writeFileSync(p, readFileSync(p, 'utf8').replace('"isi": "bawaan"', '"isi": "https://alamat-website-anda.com"'));
}

// Lisensi MIT monorepo ikut ke repo template (repo template publik wajib berlisensi jelas).
if (!existsSync(join(tujuan, 'LICENSE')) && existsSync('LICENSE')) cpSync('LICENSE', join(tujuan, 'LICENSE'));

const versiSdk = JSON.parse(readFileSync('packages/toko/package.json', 'utf8')).version;

/** Apakah @bangunweb/toko@<versi> sudah terbit di npm? --sdk-cdn/--sdk-lokal memaksa tanpa cek jaringan. */
async function sdkDiNpm() {
  if (process.argv.includes('--sdk-cdn')) return true;
  if (process.argv.includes('--sdk-lokal')) return false;
  try {
    const r = await fetch(`https://registry.npmjs.org/@bangunweb/toko/${versiSdk}`, {
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
const diNpm = await sdkDiNpm();

const iSdk = process.argv.indexOf('--sdk');
const spekSdk =
  iSdk > 0 && process.argv[iSdk + 1]
    ? process.argv[iSdk + 1]
    : diNpm
      ? `^${versiSdk}`
      : `https://github.com/Bangunweb/mitra-kit/releases/download/v${versiSdk}/bangunweb-toko-${versiSdk}.tgz`;

// Starter HTML: selama SDK belum di npm, jsDelivr menjawab 404 (galat konsol walau cadangan lokal jalan).
if (jenis === 'html' && !diNpm) {
  const tandai = (folder) => {
    for (const e of readdirSync(folder, { withFileTypes: true })) {
      const p = join(folder, e.name);
      if (e.isDirectory()) tandai(p);
      else if (e.name.endsWith('.html')) {
        const isi = readFileSync(p, 'utf8');
        if (!isi.includes('data-sdk='))
          writeFileSync(p, isi.replace('<html lang="id">', '<html lang="id" data-sdk="lokal">'));
      }
    }
  };
  tandai(tujuan);
  console.log(
    `[siapkan-template] @bangunweb/toko@${versiSdk} belum di npm: HTML memakai SDK lokal (data-sdk="lokal").`,
  );
}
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
    filter: (p) => !/(^|\/)(\.github|\.git|package\.json|aplikasi)$/.test(p.slice(tujuan.length)),
  });
  rmSync(zip, { force: true });
  execFileSync('zip', ['-qr', zip, 'toko-html'], { cwd: kerja });
  rmSync(kerja, { recursive: true, force: true });
  console.log(`[siapkan-template] ZIP: ${zip}`);
}
console.log(`[siapkan-template] ${jenis} → ${tujuan} (SDK ${spekSdk})`);
