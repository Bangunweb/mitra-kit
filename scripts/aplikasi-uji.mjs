// Isi aplikasi.json proyek uji untuk CI (.github/workflows/aplikasi.yml).   node scripts/aplikasi-uji.mjs <folder proyek>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const p = join(process.argv[2], 'aplikasi/aplikasi.json');
const k = JSON.parse(readFileSync(p, 'utf8'));
writeFileSync(p, `${JSON.stringify({ ...k, nama: 'Toko Uji & Kawan', id: 'com.uji.toko' }, null, 2)}\n`);
