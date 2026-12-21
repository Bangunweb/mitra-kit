// Pemelihara: salin teks tema (milik mitra) menjadi teks bawaan di inti (ikut pembaruan otomatis).
// Tujuannya: rilis baru yang menambah kunci teks tetap tampil benar di situs mitra yang tema/teks-nya versi lama,
// karena t() jatuh ke teks bawaan sebelum menampilkan jalur mentah.
//   starters/next/src/tema/teks.ts → starters/next/src/inti/teks-bawaan.ts
//   starters/html/tema/teks.js     → starters/html/inti/teks-bawaan.js
//   starters/html/tema/ikon.js     → starters/html/inti/ikon-bawaan.js (v1.1)
// Pakai: node scripts/sinkron-teks.mjs [--cek]   (--cek: gagal bila hasil berbeda, untuk CI)
import { readFileSync, writeFileSync } from 'node:fs';

const KEPALA =
  '/*\n * INTI — jangan diedit (dibuat otomatis oleh scripts/sinkron-teks.mjs dari tema/teks).\n' +
  ' * Teks bawaan: dipakai bila kunci tidak ada di tema/teks milik Anda (mis. sesudah pembaruan template).\n' +
  ' * Untuk mengubah teks, edit tema/teks, bukan berkas ini.\n */\n';

function buat(sumber, dari, ke) {
  const isi = readFileSync(sumber, 'utf8');
  const i = isi.indexOf(dari);
  if (i < 0) throw new Error(`[sinkron-teks] "${dari}" tidak ditemukan di ${sumber}`);
  return KEPALA + ke + isi.slice(i + dari.length);
}

const target = {
  'starters/next/src/inti/teks-bawaan.ts': buat(
    'starters/next/src/tema/teks.ts',
    'export const TEKS = ',
    'export const TEKS_BAWAAN = ',
  ),
  'starters/html/inti/teks-bawaan.js': buat('starters/html/tema/teks.js', 'window.TEKS = ', 'window.TEKS_BAWAAN = '),
  // Ikon bawaan HTML (v1.1): ikon baru dari rilis berikut tetap tampil walau tema/ikon.js milik mitra versi lama.
  'starters/html/inti/ikon-bawaan.js': buat(
    'starters/html/tema/ikon.js',
    'window.TOKO_IKON = ',
    'window.TOKO_IKON_BAWAAN = ',
  )
    .replace(/\n\/\* Logo Google[\s\S]*$/, '')
    .replace('Teks bawaan: dipakai bila kunci', 'Ikon bawaan: dipakai bila nama ikon')
    .replace('tema/teks milik Anda', 'tema/ikon.js milik Anda')
    .replace('Untuk mengubah teks, edit tema/teks', 'Untuk mengubah ikon, edit tema/ikon.js'),
};
let beda = 0;
for (const [berkas, isi] of Object.entries(target)) {
  if (process.argv.includes('--cek')) {
    let lama = '';
    try {
      lama = readFileSync(berkas, 'utf8');
    } catch {
      /* belum ada */
    }
    if (lama !== isi) {
      console.error(`[sinkron-teks] ${berkas} tidak sama dengan tema/teks (jalankan node scripts/sinkron-teks.mjs)`);
      beda++;
    }
  } else writeFileSync(berkas, isi);
}
if (beda) process.exit(1);
console.log('[sinkron-teks] OK');
