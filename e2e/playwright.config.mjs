// Uji E2E starter. Proyek: html-* (npx serve :4173) dan next-* (next start :3000), masing-masing HP 390 & PC 1440.
// Mode contoh berjalan tanpa server toko. Mode nyata (tests/nyata.spec.mjs) hanya bila TOKO_NYATA_URL + TOKO_NYATA_PK diisi.
import { defineConfig } from '@playwright/test';

const HTML = process.env.HTML_URL || 'http://localhost:4173';
const NEXT = process.env.NEXT_URL || 'http://localhost:3000';
const chrome = process.env.CHROME ? { launchOptions: { executablePath: process.env.CHROME } } : {};
const hp = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const pc = { viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'laporan' }]],
  use: { trace: 'retain-on-failure', locale: 'id-ID', timezoneId: 'Asia/Jakarta', ...chrome },
  projects: [
    { name: 'html-hp', use: { ...hp, baseURL: `${HTML}/` }, metadata: { starter: 'html' } },
    { name: 'html-pc', use: { ...pc, baseURL: `${HTML}/` }, metadata: { starter: 'html' } },
    { name: 'next-hp', use: { ...hp, baseURL: `${NEXT}/` }, metadata: { starter: 'next' } },
    { name: 'next-pc', use: { ...pc, baseURL: `${NEXT}/` }, metadata: { starter: 'next' } },
  ],
  webServer: process.env.TANPA_SERVER
    ? undefined
    : [
        {
          command: 'node ./node_modules/serve/build/main.js -l 4173 ../starters/html',
          url: `${HTML}/`,
          reuseExistingServer: true,
          timeout: 30_000,
        },
        {
          command: 'pnpm --dir ../starters/next start -p 3000',
          url: `${NEXT}/`,
          reuseExistingServer: true,
          timeout: 60_000,
        },
      ],
});
