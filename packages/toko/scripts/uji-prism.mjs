// Nyalakan Prism mock dari openapi.yaml, jalankan test/prism.test.ts, lalu matikan Prism.
// Pemakaian: pnpm --filter @bangunweb/toko test:prism   (butuh akses npm registry untuk npx pertama kali)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('../../..', import.meta.url));
const PORT = process.env.PRISM_PORT ?? '4010';
const prism = spawn('npx', ['-y', '@stoplight/prism-cli@5', 'mock', '-p', PORT, '-h', '127.0.0.1', 'openapi.yaml'], {
  cwd: akar,
  stdio: ['ignore', 'pipe', 'inherit'],
});
const siap = new Promise((ok, gagal) => {
  const t = setTimeout(() => gagal(new Error('Prism tidak menyala dalam 120 detik')), 120_000);
  prism.stdout.on('data', (d) => {
    if (String(d).includes('Prism is listening')) {
      clearTimeout(t);
      ok();
    }
  });
  prism.on('exit', (k) => gagal(new Error(`Prism berhenti (kode ${k})`)));
});
let kode = 1;
try {
  await siap;
  kode = await new Promise((ok) => {
    const v = spawn('npx', ['vitest', 'run', 'test/prism.test.ts'], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdio: 'inherit',
      env: { ...process.env, PRISM_URL: `http://127.0.0.1:${PORT}` },
    });
    v.on('exit', (k) => ok(k ?? 1));
  });
} catch (e) {
  console.error(String(e));
} finally {
  prism.kill('SIGTERM');
}
process.exit(kode);
