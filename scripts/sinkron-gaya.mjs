// Pemelihara: salin gaya starter HTML (sumber) ke starter Next agar tampilan keduanya sama.
// starters/html/tema/gaya.css → starters/next/src/tema/tokens.css (token) + gaya.css (komponen).
// Pakai: node scripts/sinkron-gaya.mjs [--cek]   (--cek: gagal bila hasil berbeda, untuk CI)
import { readFileSync, writeFileSync } from 'node:fs';

const sumber = readFileSync('starters/html/tema/gaya.css', 'utf8');
const batas = sumber.indexOf('/* ===== 2. DASAR');
if (batas < 0) throw new Error('Penanda "/* ===== 2. DASAR" tidak ditemukan di gaya.css HTML');

const token = sumber
  .slice(0, batas)
  .replace(
    /^\/\*[\s\S]*?\*\//,
    '/*\n * Token tampilan (MILIK ANDA — bebas diubah, tidak disentuh pembaruan otomatis).\n * --warna-merek diisi otomatis dari warna toko di panel. Komponen ada di gaya.css.\n */',
  )
  .replace('--font-ui: "Plus Jakarta Sans",', '--font-ui: var(--font-jakarta, "Plus Jakarta Sans"),')
  .replace('--font-judul: "Newsreader",', '--font-judul: var(--font-newsreader, "Newsreader"),');
if (!token.includes('var(--font-jakarta') || !token.includes('var(--font-newsreader')) {
  throw new Error('Baris --font-ui/--font-judul di gaya.css HTML berubah: perbarui pola di sinkron-gaya.mjs');
}
const komponen = `/*\n * Komponen tampilan (MILIK ANDA). Kelas sama dengan starter HTML agar mudah dipindah.\n */\n\n${sumber.slice(batas)}`;

const target = {
  'starters/next/src/tema/tokens.css': token,
  'starters/next/src/tema/gaya.css': komponen,
};
let beda = 0;
for (const [berkas, isi] of Object.entries(target)) {
  if (process.argv.includes('--cek')) {
    if (readFileSync(berkas, 'utf8') !== isi) {
      console.error(`[sinkron-gaya] ${berkas} tidak sama dengan starters/html/tema/gaya.css`);
      beda++;
    }
  } else writeFileSync(berkas, isi);
}
if (beda) process.exit(1);
console.log('[sinkron-gaya] OK');
