// Pemelihara: salin gaya starter HTML (sumber) ke starter Next agar tampilan keduanya sama (v1.1).
//   starters/html/inti/dasar.css → starters/next/src/inti/dasar.css   (gaya dasar, ikut pembaruan otomatis)
//   starters/html/inti/font/*    → starters/next/src/inti/font/*      (huruf self-host, OFL)
//   starters/html/tema/gaya.css  → starters/next/src/tema/gaya.css    (token milik mitra)
// Pakai: node scripts/sinkron-gaya.mjs [--cek]   (--cek: gagal bila hasil berbeda, untuk CI)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const target = {
  'starters/next/src/inti/dasar.css': readFileSync('starters/html/inti/dasar.css', 'utf8').replace(
    'Ubah tampilan lewat tema/gaya.css',
    'Ubah tampilan lewat src/tema/gaya.css',
  ),
  'starters/next/src/tema/gaya.css': readFileSync('starters/html/tema/gaya.css', 'utf8').replace(
    'Tema gelap mengikuti setelan perangkat. Paksa selalu terang dengan <html data-tema="terang">.',
    'Tema gelap mengikuti setelan perangkat. Paksa selalu terang: tambahkan data-tema="terang" pada <html> di src/app/layout.tsx.',
  ),
};
mkdirSync('starters/next/src/inti/font', { recursive: true });
for (const f of readdirSync('starters/html/inti/font')) {
  target[`starters/next/src/inti/font/${f}`] = readFileSync(`starters/html/inti/font/${f}`);
}

let beda = 0;
for (const [berkas, isi] of Object.entries(target)) {
  if (process.argv.includes('--cek')) {
    const lama = existsSync(berkas) ? readFileSync(berkas) : Buffer.alloc(0);
    if (!lama.equals(Buffer.isBuffer(isi) ? isi : Buffer.from(isi))) {
      console.error(`[sinkron-gaya] ${berkas} tidak sama dengan starter HTML (jalankan node scripts/sinkron-gaya.mjs)`);
      beda++;
    }
  } else writeFileSync(berkas, isi);
}
if (beda) process.exit(1);
console.log('[sinkron-gaya] OK');
