// Pemelihara: membuat gambar untuk README dan dokumentasi (docs/public/gambar/).
// Butuh starter HTML di :4173 dan starter Next (mode contoh) di :3000.
// Toko nyata (opsional): FOTO_API_URL + FOTO_PK → beranda/harga/model dengan data toko sungguhan.
// Pakai: node foto.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const KELUAR = new URL('../docs/public/gambar/', import.meta.url).pathname;
mkdirSync(KELUAR, { recursive: true });
const HTML = process.env.HTML_URL || 'http://localhost:4173/';
const NEXT = process.env.NEXT_URL || 'http://localhost:3000/';
// --font-render-hinting=none: tanpa ini Chromium headless di Linux membulatkan lebar huruf, sehingga gambar HP tampak
// renggang per huruf dan spasi antarkata seolah hilang (tidak terjadi di browser pengguna).
const browser = await chromium.launch({
  args: ['--font-render-hinting=none'],
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
});

async function konteks(lebar, tinggi, skala = 1) {
  return browser.newContext({ viewport: { width: lebar, height: tinggi }, deviceScaleFactor: skala, locale: 'id-ID' });
}
const PC = [1440, 900, 1];
const HP = [390, 844, 2];

// 1) Toko nyata lewat starter HTML (config.js dicegat).
if (process.env.FOTO_API_URL && process.env.FOTO_PK) {
  for (const [nama, ukuran] of [
    ['pc', PC],
    ['hp', HP],
  ]) {
    const ctx = await konteks(...ukuran);
    const page = await ctx.newPage();
    await page.route('**/config.js', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: `window.TOKO_CONFIG=${JSON.stringify({ apiUrl: process.env.FOTO_API_URL, publishableKey: process.env.FOTO_PK })};`,
      }),
    );
    for (const j of ['', 'harga/', 'model/']) {
      await page.goto(HTML + j, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${KELUAR}nyata-${(j || 'beranda').replace(/\/$/, '')}-${nama}.png` });
    }
    await ctx.close();
  }
}

// 2) Alur pelanggan di starter Next mode contoh.
for (const [nama, ukuran] of [
  ['pc', PC],
  ['hp', HP],
]) {
  const ctx = await konteks(...ukuran);
  const page = await ctx.newPage();
  const foto = async (berkas, penuh = false) => {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${KELUAR}${berkas}-${nama}.png`, fullPage: penuh });
  };
  await page.goto(NEXT);
  await foto('contoh-beranda');
  await page.goto(`${NEXT}masuk`);
  await foto('contoh-masuk');
  await page.getByLabel('Email').fill('budi@contoh.test');
  await page.getByLabel('Sandi', { exact: true }).fill('sandi-contoh-1');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await page.waitForURL(/dasbor/);
  // Isi saldo sekali agar dasbor berisi.
  await page.goto(`${NEXT}dasbor/isi-saldo?paket=hemat-50`);
  await page.getByRole('button', { name: 'Bayar dengan QRIS' }).waitFor();
  await foto('contoh-isi-saldo');
  await page.getByRole('button', { name: 'Bayar dengan QRIS' }).click();
  await page.waitForURL(/tagihan/);
  await page.locator('[data-uji="qr"]').waitFor();
  await foto('contoh-tagihan');
  await page.locator('[data-uji="status-paid"]').waitFor({ timeout: 40_000 });
  await page.goto(`${NEXT}dasbor/chat`);
  await page.getByRole('textbox', { name: 'Tulis pesan' }).fill('Jelaskan singkat apa itu API.');
  await page.getByRole('textbox', { name: 'Tulis pesan' }).press('Enter');
  await page.getByRole('button', { name: 'Kirim' }).waitFor({ timeout: 30_000 });
  await foto('contoh-chat');
  await page.goto(`${NEXT}dasbor`);
  await page.locator('[data-uji="saldo"]').waitFor();
  await foto('contoh-dasbor');
  await page.goto(`${NEXT}dasbor/kunci`);
  await page.locator('.kode').waitFor();
  await foto('contoh-kunci');
  await ctx.close();
}
await browser.close();
console.log('Gambar tersimpan di', KELUAR);
