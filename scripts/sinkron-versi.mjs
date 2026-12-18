// Sesudah `changeset version`: tulis versi starter ke berkas yang dibaca template dan workflow pembaruan.
//   starters/next/src/inti/versi.ts, starters/next/.mitra-kit-version
//   starters/html/inti/versi.js,     starters/html/.mitra-kit-version
// Juga salin build SDK terbaru ke starters/html/inti/vendor (cadangan bila CDN gagal), lalu tulis versi SDK +
// sidik integritas (SRI sha384) salinan itu ke starters/html/inti/muat.js supaya CDN = salinan lokal persis.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const versi = (p) => JSON.parse(readFileSync(p, 'utf8')).version;
const vNext = versi('starters/next/package.json');
const vHtml = versi('starters/html/package.json');

writeFileSync(
  'starters/next/src/inti/versi.ts',
  `// INTI — diisi otomatis saat rilis (scripts/sinkron-versi.mjs). Jangan diedit.\nexport const VERSI = '${vNext}';\n`,
);
writeFileSync('starters/next/.mitra-kit-version', `${vNext}\n`);
writeFileSync(
  'starters/html/inti/versi.js',
  `/* INTI — diisi otomatis saat rilis (scripts/sinkron-versi.mjs). Jangan diedit. */\nwindow.TOKO_HTML_VERSI = '${vHtml}';\n`,
);
writeFileSync('starters/html/.mitra-kit-version', `${vHtml}\n`);

const dist = 'packages/toko/dist/toko.global.js';
if (existsSync(dist)) {
  copyFileSync(dist, 'starters/html/inti/vendor/toko.global.js');
  if (existsSync(`${dist}.map`)) copyFileSync(`${dist}.map`, 'starters/html/inti/vendor/toko.global.js.map');
}
const vSdk = versi('packages/toko/package.json');
const vendor = 'starters/html/inti/vendor/toko.global.js';
const isiVendor = readFileSync(vendor);
if (!isiVendor.includes(`"${vSdk}"`)) {
  console.error(`[sinkron-versi] ${vendor} bukan build versi ${vSdk}. Jalankan: pnpm --filter @bangunweb/toko build`);
  process.exit(1);
}
const sri = `sha384-${createHash('sha384').update(isiVendor).digest('base64')}`;
const muat = 'starters/html/inti/muat.js';
const isiMuat = readFileSync(muat, 'utf8');
const muatBaru = isiMuat
  .replace(/const SDK_VERSI = '[^']*';/, `const SDK_VERSI = '${vSdk}';`)
  .replace(/const SDK_SRI = '[^']*';/, `const SDK_SRI = '${sri}';`);
if (!muatBaru.includes(sri) || !muatBaru.includes(`SDK_VERSI = '${vSdk}'`)) {
  console.error(`[sinkron-versi] konstanta SDK_VERSI/SDK_SRI tidak ditemukan di ${muat}`);
  process.exit(1);
}
if (muatBaru !== isiMuat) writeFileSync(muat, muatBaru);
console.log(`[sinkron-versi] SDK ${vSdk} ${sri}`);
console.log(`[sinkron-versi] toko-next ${vNext}, toko-html ${vHtml}`);
