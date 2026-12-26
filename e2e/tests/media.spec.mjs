// Lagu, video & suara (v1.6): buat lagu, suara, video di mode contoh; hasil tetap ada sesudah muat ulang;
// detail model media punya tombol "Buat … sekarang"; keluar menghapus jejak media. Kedua starter, HP & PC.
import { expect, test } from '@playwright/test';
import { foto, siapkan, tanpaOverflow } from './bantu.mjs';

test('media: buat lagu, suara, video', async ({ page }, info) => {
  test.slow();
  const next = info.project.name.startsWith('next');
  const galat = await siapkan(page);
  // Saldo cepat lewat kode hadiah (tanpa menunggu QR 15 detik).
  await page.goto(next ? 'masuk?ke=/dasbor/hadiah' : 'masuk/?ke=dasbor/hadiah/');
  await page.getByRole('button', { name: /Google/ }).click();
  await page.waitForURL(/hadiah/);
  await page.getByLabel('Punya kode hadiah?').fill('hadiah10');
  await page.getByRole('button', { name: 'Tukar kode' }).click();
  await expect(page.locator('[data-uji="saldo-atas"]')).not.toHaveText('Rp0');

  await page.goto(next ? 'dasbor/media' : 'dasbor/media/');
  await expect(page.getByRole('heading', { name: 'Lagu, video & suara' })).toBeVisible();
  await expect(page.getByText('Belum ada hasil')).toBeVisible();
  await expect(page.getByRole('radio').first()).toHaveAttribute('aria-checked', 'true');

  // Musik: wajib gaya → 2 lagu.
  await page.getByRole('button', { name: 'Buat lagu' }).click();
  await expect(page.getByText('Isi gaya musik dulu.')).toBeVisible();
  await page.getByRole('button', { name: 'Dangdut' }).click();
  await page.getByRole('button', { name: 'Buat lagu' }).click();
  await expect(page.locator('.media-item audio')).toHaveCount(2, { timeout: 20_000 });
  await tanpaOverflow(page);
  await foto(page, info, 'media-musik');

  // Suara: perkiraan biaya ikut jumlah karakter.
  await page.getByRole('tab', { name: /Suara/ }).click();
  await page.getByRole('textbox', { name: 'Teks' }).fill('Selamat datang di toko kami.');
  await expect(page.locator('.media-biaya small')).toContainText('28 karakter');
  await page.getByRole('button', { name: 'Buat suara' }).click();
  await expect(page.locator('.media-item audio')).toHaveCount(3, { timeout: 20_000 });

  // Video: diproses di latar, selesai ±6 detik (mode contoh).
  await page.getByRole('tab', { name: /Video/ }).click();
  await page.getByRole('textbox', { name: 'Adegan' }).fill('Senja di atas gunung, kamera bergerak pelan.');
  await page.getByRole('button', { name: 'Buat video' }).click();
  await expect(page.locator('.media-item-proses')).toBeVisible();
  await expect(page.locator('.media-item-video .media-layar')).toBeVisible({ timeout: 40_000 });
  await tanpaOverflow(page);
  await foto(page, info, 'media-video');

  // Muat ulang: hasil tetap ada (IndexedDB), tab video tetap terpilih (?jenis=).
  await page.reload();
  await expect(page.locator('.media-item')).toHaveCount(4);
  await expect(page.getByRole('tab', { name: /Video/ })).toHaveAttribute('aria-selected', 'true');

  // Pakai lagi: isi formulir dari hasil lagu.
  await page
    .locator('.media-item')
    .filter({ hasText: 'Lagu contoh 1' })
    .getByRole('button', { name: 'Pakai lagi' })
    .click();
  await expect(page.getByRole('tab', { name: /Musik/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('textbox', { name: 'Gaya musik' })).toHaveValue('dangdut');

  // Detail model media → tombol buat langsung.
  await page.goto(next ? 'model' : 'model/');
  const idVideo = await page.evaluate(async () => {
    const t = window.BangunWebToko?.createToko?.({ storage: 'memory' });
    const m = t ? await t.store.models({ kind: 'video' }) : [];
    return m[0]?.id || 'veo-3.1-fast';
  });
  await page.goto(next ? `model/${idVideo}` : `model/?id=${idVideo}`);
  const buat = page.getByRole('link', { name: 'Buat video sekarang' }).filter({ visible: true }).first();
  await expect(buat).toHaveAttribute('href', /dasbor\/media\/?\?model=/);

  // Keluar → jejak media hilang dari perangkat.
  await page.goto(next ? 'dasbor/akun' : 'dasbor/akun/');
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page).not.toHaveURL(/dasbor/);
  const sisa = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('toko-media')));
  expect(sisa).toEqual([]);
  expect(galat).toEqual([]);
});
