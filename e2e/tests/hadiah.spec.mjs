// Halaman Hadiah (v1.5): ambil hadiah, check-in, kode salah/benar, saldo bertambah. Mode contoh, kedua starter.
import { expect, test } from '@playwright/test';

test('hadiah: ambil, check-in, tukar kode', async ({ page }, info) => {
  const next = info.project.name.startsWith('next');
  await page.goto(next ? 'masuk?ke=/dasbor/hadiah' : 'masuk/?ke=dasbor/hadiah/');
  await page.getByRole('button', { name: /Google/ }).click();
  await page.waitForURL(/hadiah/);
  const saldo = page.locator('[data-uji="saldo-atas"]');

  await page.getByRole('button', { name: 'Ambil', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sudah diambil' })).toBeDisabled();
  await page.getByRole('button', { name: 'Check-in hari ini' }).click();
  await expect(page.getByRole('button', { name: 'Kembali besok' })).toBeDisabled();

  await page.getByLabel('Punya kode hadiah?').fill('NGAWUR');
  await page.getByRole('button', { name: 'Tukar kode' }).click();
  await expect(page.getByText('Kode tidak ditemukan', { exact: false })).toBeVisible();
  await page.getByLabel('Punya kode hadiah?').fill('hadiah10');
  await page.getByRole('button', { name: 'Tukar kode' }).click();
  await expect(saldo).toHaveText('Rp3.000');
  await expect(page.locator('.rincian .baris')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
