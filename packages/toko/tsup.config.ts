import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const define = { __TOKO_VERSION__: JSON.stringify(version) };

export default defineConfig([
  {
    // Paket npm: ESM + CJS + d.ts
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    outExtension: ({ format }) => ({ js: format === 'esm' ? '.mjs' : '.cjs' }),
    dts: true,
    sourcemap: true,
    clean: true,
    target: 'es2020',
    treeshake: true,
    define,
  },
  {
    // Untuk <script src="https://cdn.jsdelivr.net/npm/@bangunweb/toko/dist/toko.global.js"> → window.BangunWebToko
    entry: { toko: 'src/index.ts' },
    format: ['iife'],
    globalName: 'BangunWebToko',
    outExtension: () => ({ js: '.global.js' }),
    minify: true,
    sourcemap: true,
    target: 'es2020',
    define,
  },
]);
