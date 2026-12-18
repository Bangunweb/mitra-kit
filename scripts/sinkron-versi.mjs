// Sesudah `changeset version`: tulis versi starter ke berkas yang dibaca template dan workflow pembaruan.
//   starters/next/src/inti/versi.ts, starters/next/.mitra-kit-version
//   starters/html/inti/versi.js,     starters/html/.mitra-kit-version
// Juga salin build SDK terbaru ke starters/html/inti/vendor (cadangan bila CDN gagal).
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
console.log(`[sinkron-versi] toko-next ${vNext}, toko-html ${vHtml}`);
