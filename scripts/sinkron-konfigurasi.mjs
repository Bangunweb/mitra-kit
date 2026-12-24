// Pemelihara: logika pengaturan mitra (tema) satu sumber untuk kedua starter.
//   starters/html/inti/konfigurasi.js → starters/next/src/inti/konfigurasi.js (modul ES; tipe di konfigurasi.d.ts)
// Pakai: node scripts/sinkron-konfigurasi.mjs [--cek]
import { readFileSync, writeFileSync } from 'node:fs';

const TUJUAN = 'starters/next/src/inti/konfigurasi.js';
let s = readFileSync('starters/html/inti/konfigurasi.js', 'utf8');
function ganti(dari, ke) {
  const n = s.replace(dari, ke);
  if (n === s) throw new Error(`[sinkron-konfigurasi] pola tidak ditemukan: ${dari}`);
  s = n;
}
ganti(/^\(\(\) => \{\n {2}const TEMA = window\.TOKO_TEMA \|\| \{\};\n/m, () =>
  [
    "import * as berkasTeks from '../tema/teks';",
    '',
    '// Situs dari template lama belum punya tema/tema.ts: tanpa pengaturan, tampilan seperti semula.',
    'const TEMA = { ...berkasTeks }.TEMA || {};',
    '',
  ].join('\n'),
);
ganti(
  /^ {2}const keAlamat = .*$/m,
  '  const keAlamat = (u) => (/^(https?:|\\/)/.test(u) ? u : `/${u}`); // berkas di folder public/',
);
ganti(
  /^ {2}const diAplikasi = .*$/m,
  "  const diAplikasi = () => typeof window !== 'undefined' && !!window.TOKO_APLIKASI;",
);
ganti(/^ {2}const tujuan = [\s\S]*?;\n(?= {2}const |\n)/m, "  const tujuan = (x) => x?.url || x?.path || '';\n");
ganti('tema/tema.js: ${t}', 'src/tema/tema.ts: ${t}');
ganti(/^ {2}window\.Konfigurasi = \{/m, 'export const Konfigurasi = {');
ganti(/^\}\)\(\);\s*$/m, '');
s = s
  .replaceAll('tema/tema.js', 'src/tema/tema.ts')
  .replaceAll('src/src/', 'src/')
  .replace(
    'Tiga baris khusus starter HTML (diganti scripts/sinkron-konfigurasi.mjs untuk Next.js).',
    'Dibangkitkan dari starter HTML (scripts/sinkron-konfigurasi.mjs).',
  );
s = `${s.replace(/^ {2}/gm, '').trimEnd()}\n`;
if (process.argv.includes('--cek')) {
  if (readFileSync(TUJUAN, 'utf8') !== s) {
    console.error(`[sinkron-konfigurasi] ${TUJUAN} tidak sama (jalankan node scripts/sinkron-konfigurasi.mjs)`);
    process.exit(1);
  }
} else writeFileSync(TUJUAN, s);
console.log('[sinkron-konfigurasi] OK');
