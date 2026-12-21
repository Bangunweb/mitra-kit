// Cek starter HTML tanpa browser (dipakai CI):
// 1. setiap src/href relatif di *.html menunjuk berkas yang ada,
// 2. setiap <body data-halaman> punya inti/halaman/<nama>.js,
// 3. setiap tautan('…') di inti/*.js menunjuk halaman yang ada,
// 4. config.js hanya berisi apiUrl + publishableKey kosong (panel menimpanya),
// 5. tidak ada kata "bangunweb" di teks pelanggan (tema/teks.js, *.html),
// 6. SDK_VERSI/SDK_SRI di inti/muat.js cocok dengan salinan lokal inti/vendor (bila tidak: CDN selalu ditolak).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const AKAR = 'starters/html';
const galat = [];
const semua = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    if (n === 'node_modules' || n.startsWith('.git')) return [];
    return statSync(p).isDirectory() ? semua(p) : [p];
  });
const berkas = semua(AKAR);

for (const f of berkas.filter((x) => x.endsWith('.html'))) {
  const isi = readFileSync(f, 'utf8');
  const dasar = isi.includes('<base href="/">') ? AKAR : dirname(f);
  for (const [, u] of isi.matchAll(/(?:src|href)="([^"#?]+)[^"]*"/g)) {
    if (/^(https?:)?\/\//.test(u) || u.startsWith('mailto:') || u === '/') continue;
    const tujuan = join(dasar, u.replace(/^\//, ''));
    if (!existsSync(tujuan)) galat.push(`${relative(AKAR, f)}: ${u} tidak ada`);
  }
  const hal = /data-halaman="([^"]+)"/.exec(isi)?.[1];
  if (!hal) galat.push(`${relative(AKAR, f)}: tanpa data-halaman`);
  else if (!existsSync(join(AKAR, 'inti/halaman', `${hal}.js`)))
    galat.push(`${relative(AKAR, f)}: inti/halaman/${hal}.js tidak ada`);
  if (/bangunweb/i.test(isi.replace(/<!--[\s\S]*?-->/g, ''))) galat.push(`${relative(AKAR, f)}: menyebut bangunweb`);
}

for (const f of berkas.filter((x) => x.includes('/inti/') && x.endsWith('.js') && !x.includes('/vendor/'))) {
  const isi = readFileSync(f, 'utf8');
  for (const [, j] of isi.matchAll(/tautan\(\s*'([^'`$]*)'/g)) {
    const jalur = j.split(/[?#]/)[0];
    const halaman = jalur === '' ? 'index.html' : join(jalur, 'index.html');
    if (!existsSync(join(AKAR, halaman))) galat.push(`${relative(AKAR, f)}: tautan('${j}') tidak punya halaman`);
  }
}

const cfg = readFileSync(join(AKAR, 'config.js'), 'utf8');
if (!/apiUrl:\s*''/.test(cfg) || !/publishableKey:\s*''/.test(cfg))
  galat.push('config.js harus kosong (mode contoh) di repo');
if (/sk_live_/.test(cfg.replace(/\/\*[\s\S]*?\*\//g, ''))) galat.push('config.js berisi sk_live_');

const teks = readFileSync(join(AKAR, 'tema/teks.js'), 'utf8');
if (/bangunweb/i.test(teks)) galat.push('tema/teks.js menyebut bangunweb');
if (!existsSync(join(AKAR, 'inti/vendor/toko.global.js')))
  galat.push('inti/vendor/toko.global.js tidak ada (jalankan pnpm vendor)');
else {
  const vendor = readFileSync(join(AKAR, 'inti/vendor/toko.global.js'));
  const muat = readFileSync(join(AKAR, 'inti/muat.js'), 'utf8');
  const sri = `sha384-${createHash('sha384').update(vendor).digest('base64')}`;
  const versi = /const SDK_VERSI = '([^']*)'/.exec(muat)?.[1];
  if (!muat.includes(`const SDK_SRI = '${sri}'`))
    galat.push('inti/muat.js: SDK_SRI tidak cocok dengan inti/vendor/toko.global.js (jalankan pnpm vendor)');
  if (!versi || !vendor.includes(`"${versi}"`))
    galat.push(`inti/muat.js: SDK_VERSI '${versi}' bukan versi salinan lokal (jalankan pnpm vendor)`);
}

if (galat.length) {
  console.error(`[cek-html] ${galat.length} masalah:\n- ${galat.join('\n- ')}`);
  process.exit(1);
}
console.log(`[cek-html] OK (${berkas.filter((x) => x.endsWith('.html')).length} halaman)`);
