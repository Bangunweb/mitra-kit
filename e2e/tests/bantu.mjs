// Alat bantu uji: jalur per starter, pengumpul galat konsol, cek overflow, screenshot.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';

const SDK_LOKAL = fileURLToPath(new URL('../../packages/toko/dist/toko.global.js', import.meta.url));
// Versi persis diambil dari inti/muat.js (SDK_VERSI), jadi pola mencocokkan versi apa pun.
export const SDK_CDN = /^https:\/\/cdn\.jsdelivr\.net\/npm\/@bangunweb\/toko@[^/]+\/dist\/toko\.global\.js$/;

/** Jalur halaman: HTML memakai ?id=, Next memakai /[id]. */
export function jalur(starter, nama, id) {
  if (nama === 'tagihan') return starter === 'html' ? `dasbor/tagihan/?id=${id}` : `dasbor/tagihan/${id}`;
  return nama;
}

/**
 * Siapkan halaman: kumpulkan galat konsol + galat JS. Untuk starter HTML, permintaan ke jsDelivr dilayani
 * dengan build SDK lokal (meniru keadaan sesudah npm terbit), kecuali opsi cdnAsli.
 */
export async function siapkan(page, opsi = {}) {
  const galat = [];
  page.on('console', (m) => {
    if (m.type() === 'error') galat.push(m.text());
  });
  page.on('pageerror', (e) => galat.push(`pageerror: ${e.message}`));
  if (!opsi.cdnAsli) {
    await page.route(SDK_CDN, (r) =>
      r.fulfill({ status: 200, contentType: 'application/javascript', body: readFileSync(SDK_LOKAL, 'utf8') }),
    );
  }
  // Font Google tidak ikut diuji (jaringan CI bisa lambat): balas kosong.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  return galat;
}

/** Tidak ada geser horizontal di halaman. */
export async function tanpaOverflow(page) {
  const { lebar, viewport } = await page.evaluate(() => ({
    lebar: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(lebar, `overflow horizontal di ${page.url()}`).toBeLessThanOrEqual(viewport);
}

/** Tidak ada kata BangunWeb yang terlihat pelanggan (white-label). */
export async function tanpaMerekPusat(page) {
  const teks = await page.evaluate(() => document.body.textContent + document.title);
  expect(teks.toLowerCase()).not.toContain('bangunweb');
}

export async function foto(page, info, nama) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: `hasil/${info.project.name}/${nama}.png`, fullPage: true });
}
