// Cek anggaran ukuran bundel IIFE (≤ 18 KB gzip) — dipakai CI.
// v1.3: batas naik 15 → 18 KB karena SDK + mode contoh kini mencakup layanan (VPS, domain, hosting, GPU, Studio).
// v1.1: batas naik 14 → 15 KB karena data mode contoh kini membawa 13 model lengkap (penyedia, logo, info media)
// supaya website contoh menampilkan etalase/detail model yang sama dengan toko sungguhan. Kode SDK sendiri tidak membesar.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BATAS = 18 * 1024;
const berkas = new URL('../dist/toko.global.js', import.meta.url);
const isi = readFileSync(berkas);
const gz = gzipSync(isi, { level: 9 }).length;
const kb = (n) => `${(n / 1024).toFixed(2)} KB`;
console.log(`toko.global.js: ${kb(isi.length)} mentah, ${kb(gz)} gzip (batas ${kb(BATAS)})`);
if (gz > BATAS) {
  console.error('Melebihi anggaran ukuran.');
  process.exit(1);
}
