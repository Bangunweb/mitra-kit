// Siapkan berkas statis dokumentasi sebelum build:
// - openapi.yaml, llms.txt, llms-full.txt → public/
// - referensi API (Redoc statis) → public/api/index.html, lalu dirapikan:
//   * tautan menu hasil render server (href="/auth") menuju akar domain github.io (404 bagi crawler) → "#/auth";
//   * tautan tetap "Dokumentasi Mitra Kit" untuk kembali ke docs.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = dirname(fileURLToPath(import.meta.url));
const akar = join(docs, '..');
const pub = join(docs, 'public');
mkdirSync(join(pub, 'api'), { recursive: true });
for (const f of ['openapi.yaml', 'llms.txt', 'llms-full.txt']) {
  if (existsSync(join(akar, f))) copyFileSync(join(akar, f), join(pub, f));
}
const redocly = join(akar, 'node_modules', '.bin', 'redocly');
try {
  execFileSync(
    redocly,
    [
      'build-docs',
      join(akar, 'openapi.yaml'),
      '-o',
      join(pub, 'api', 'index.html'),
      '--title',
      'Storefront API — Mitra Kit',
    ],
    {
      stdio: 'inherit',
      cwd: akar,
    },
  );
} catch (e) {
  console.error('[siapkan] Gagal membuat referensi API (redocly):', e.message);
  process.exit(1);
}

const berkasApi = join(pub, 'api', 'index.html');
const KEMBALI =
  '<a href="../" class="mk-kembali" style="position:fixed;left:12px;bottom:12px;z-index:1000;' +
  'padding:8px 12px;border-radius:8px;background:#0e1726;color:#fff;font:600 13px/1.2 system-ui,sans-serif;' +
  'text-decoration:none;box-shadow:0 4px 14px rgb(0 0 0 / 20%)">&larr; Dokumentasi Mitra Kit</a>';
let html = readFileSync(berkasApi, 'utf8').replace(/href="\/(?!\/)([^"]*)"/g, 'href="#/$1"');
if (!html.includes('class="mk-kembali"')) html = html.replace('</body>', `${KEMBALI}\n</body>`);
writeFileSync(berkasApi, html);
