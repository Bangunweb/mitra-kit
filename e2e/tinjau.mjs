// Alat tinjau cepat: screenshot halaman (HP 390 & PC 1440) + catat galat konsol & overflow.
// Pakai: node tinjau.mjs <baseURL> <folder-keluar> [jalur...]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base, keluar, ...jalur] = process.argv.slice(2);
mkdirSync(keluar, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [nama, lebar, tinggi] of [
  ['hp', 390, 844],
  ['pc', 1440, 900],
]) {
  const ctx = await browser.newContext({
    viewport: { width: lebar, height: tinggi },
    deviceScaleFactor: nama === 'hp' ? 2 : 1,
  });
  const page = await ctx.newPage();
  const galat = [];
  page.on('console', (m) => m.type() === 'error' && galat.push(m.text()));
  page.on('pageerror', (e) => galat.push(String(e)));
  for (const j of jalur.length ? jalur : ['']) {
    galat.length = 0;
    await page.goto(base + j, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const lebarDok = await page.evaluate(() => document.documentElement.scrollWidth);
    const berkas = `${keluar}/${nama}-${(j || 'beranda').replace(/[/?=&]+/g, '_')}.png`;
    await page.screenshot({ path: berkas, fullPage: true });
    console.log(
      `${nama} ${j || '/'} lebar=${lebarDok}${lebarDok > lebar ? ' OVERFLOW' : ''} galat=${galat.length ? JSON.stringify(galat) : 0}`,
    );
  }
  await ctx.close();
}
await browser.close();
