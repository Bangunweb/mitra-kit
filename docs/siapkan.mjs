// Siapkan berkas statis dokumentasi sebelum build:
// - openapi.yaml, llms.txt, llms-full.txt → public/
// - referensi API (Redoc statis) → public/api/index.html
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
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
