// Gabungkan halaman docs/profesional/*.md menjadi llms-full.txt (untuk agen AI). Pakai: node scripts/llms-full.mjs [--cek]
import { readFileSync, writeFileSync } from 'node:fs';

const URUTAN = [
  'mulai-cepat',
  'sdk',
  'mode-contoh',
  'sesi-dan-keamanan',
  'google-login',
  'pembayaran-qris',
  'layanan',
  'studio',
  'chat-ai-streaming',
  'media',
  'webhook',
  'server-side',
  'tanpa-sdk',
  'api-pemilik-toko',
  'api-referensi',
  'galat',
  'tampilan-v1-1',
  'pembaruan-template',
  'versi-dan-kompatibilitas',
];
const bagian = URUTAN.map((n) => {
  const isi = readFileSync(`docs/profesional/${n}.md`, 'utf8')
    .replace(/^::: ?code-group\n|^:::\n/gm, '')
    .replace(/^::: ?(tip|info|warning|details)(.*)$/gm, '> $2')
    .replace(/!\[[^\]]*\]\([^)]*\)\n?/g, '')
    .replace(/ \{#[\w-]+\}$/gm, '');
  return `<!-- https://bangunweb.github.io/mitra-kit/profesional/${n} -->\n${isi.trim()}\n`;
});
const hasil = `# BangunWeb Mitra Kit — dokumentasi Profesional lengkap\n\n${bagian.join('\n---\n\n')}`;
if (process.argv.includes('--cek')) {
  if (readFileSync('llms-full.txt', 'utf8') !== hasil) {
    console.error('[llms-full] llms-full.txt belum diperbarui: jalankan node scripts/llms-full.mjs');
    process.exit(1);
  }
} else writeFileSync('llms-full.txt', hasil);
console.log('[llms-full] OK');
