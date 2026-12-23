// Layanan (v1.3) di mode contoh: katalog → masuk → pesan → QR → lunas → Layanan saya → sandi, daya, perpanjang.
import { expect, test } from '@playwright/test';
import { foto, siapkan, tanpaMerekPusat, tanpaOverflow } from './bantu.mjs';

const form = (page) => page.locator('[data-uji=form-layanan]');
const total = (page) => page.locator('[data-uji=total]');

async function masuk(page) {
  await page.locator('input[type=email]').fill('uji@contoh.id');
  await page.locator('input[type=password]').fill('rahasia123');
  await page.locator('form button[type=submit]').click();
}

test('semua jenis layanan tampil rapi', async ({ page }, info) => {
  const galat = await siapkan(page);
  await page.goto('layanan/');
  await expect(page.locator('h1').first()).toHaveText('Layanan');
  for (const j of ['vps', 'domain', 'hosting', 'gpu', 'studio']) {
    await page.locator(`[data-jenis=${j}]`).click();
    await expect(page.locator('[data-uji=panel-layanan] table').first()).toContainText('Rp');
    await tanpaOverflow(page);
    await tanpaMerekPusat(page);
    await foto(page, info, `layanan-${j}`);
  }
  expect(galat).toEqual([]);
});

test('pesan VPS sebagai tamu sampai dikelola di dasbor', async ({ page }, info) => {
  const galat = await siapkan(page);
  await page.goto('layanan/');
  await page.locator('.layanan-pilih button', { hasText: '3 bulan' }).click();
  await page.locator('[data-paket="jkt-2-4"] button').click();
  await expect(page).toHaveURL(/masuk/);
  await masuk(page);
  // Kembali dengan pilihan yang sama.
  await expect(form(page).locator('h2')).toContainText('Jakarta 2 vCPU / 4 GB');
  await expect(form(page).locator('.filter button[aria-pressed=true]')).toHaveText('3 bulan');
  const harga = await form(page).locator('.rincian strong').innerText();
  await form(page).locator('button[type=submit]').click();
  await expect(total(page)).toHaveText(harga);
  await expect(page.locator('[data-uji=status-paid]')).toContainText('sedang disiapkan', { timeout: 30_000 });
  await page.locator('[data-uji=status-paid] .tombol-utama').click();
  const kartu = page.locator('[data-layanan^=vps]');
  await expect(kartu).toContainText('203.0.113.10');
  await tanpaOverflow(page);
  await foto(page, info, 'layanan-saya');
  await kartu.getByRole('button', { name: 'Atur sandi' }).click();
  await page.locator('#ly-sandi').fill('Kuat123!Sekali');
  await page.locator('dialog[open] button[type=submit]').click();
  await expect(kartu.locator('.pesan-peringatan')).toHaveCount(0);
  await kartu.getByRole('button', { name: 'Matikan' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Matikan' }).click();
  await expect(kartu.locator('.status-stopped')).toBeVisible();
  await kartu.getByRole('button', { name: 'Perpanjang' }).click();
  await expect(form(page).locator('.filter button')).toHaveText(['1 bulan', '3 bulan', '1 tahun']);
  await form(page).locator('button[type=submit]').click();
  await expect(total(page)).toContainText('Rp');
  await expect(page.locator('.rincian').first()).toContainText('Perpanjang VPS Jakarta');
  expect(galat).toEqual([]);
});

test('domain, hosting, dan GPU: isian salah terlihat, lalu tagihan dibuat', async ({ page }, info) => {
  const galat = await siapkan(page);
  await page.goto(`masuk/?ke=${encodeURIComponent('layanan/?jenis=domain')}`);
  await masuk(page);
  await page.locator('#ly-cari').fill('tokoanda.com');
  await page.keyboard.press('Enter');
  await page.locator('[data-domain="tokoanda.com"] button').click();
  await page.locator('#ly-first_name').fill('');
  await form(page).locator('button[type=submit]').click();
  await expect(form(page).locator('.isian-galat:visible').first()).toHaveText('Wajib diisi.');
  await foto(page, info, 'layanan-domain-form');
  const isi = {
    first_name: 'Budi',
    last_name: 'Santoso',
    phone: '081234567890',
    address: 'Jl. Mawar 1',
    city: 'Bandung',
    state: 'Jawa Barat',
    postal_code: '40111',
  };
  for (const [k, v] of Object.entries(isi)) await page.locator(`#ly-${k}`).fill(v);
  await form(page).locator('button[type=submit]').click();
  await expect(total(page)).toContainText('Rp');

  await page.goto('layanan/?jenis=hosting');
  await page.locator('[data-paket=web] button').click();
  await page.locator('#ly-nama').fill('x');
  await form(page).locator('button[type=submit]').click();
  await expect(form(page).locator('.isian-galat:visible')).toBeVisible();
  await page.locator('#ly-nama').fill('tokoanda');
  await form(page).locator('button[type=submit]').click();
  await expect(total(page)).toContainText('Rp');

  await page.goto('layanan/?jenis=gpu');
  await page.locator('[data-paket^=rtx] button').click();
  await form(page).locator('button[type=submit]').click();
  await expect(total(page)).toContainText('Rp');

  await page.goto('dasbor/riwayat/');
  await expect(page.locator('table')).toContainText('Domain tokoanda.com');
  await expect(page.locator('table')).toContainText('Hosting Web');
  await tanpaOverflow(page);
  expect(galat).toEqual([]);
});

test('tamu yang harus mendaftar dulu tetap kembali ke pilihannya', async ({ page }) => {
  const galat = await siapkan(page);
  await page.goto('layanan/');
  await page.locator('.layanan-pilih button', { hasText: '3 bulan' }).click();
  await page.locator('[data-paket="jkt-2-4"] button').click();
  await expect(page).toHaveURL(/masuk/);
  await page.locator('.auth-kaki a').click();
  await expect(page).toHaveURL(/daftar/);
  await page.getByLabel('Nama').fill('Pelanggan Baru');
  await page.getByLabel('Email').fill('baru@contoh.test');
  await page.getByLabel('Sandi', { exact: true }).fill('sandi-uji-123');
  await page.getByLabel('Ulangi sandi').fill('sandi-uji-123');
  await page.getByLabel(/Saya setuju/).check();
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page).toHaveURL(/verifikasi/);
  await page.getByLabel('Kode verifikasi').fill('123456');
  await expect(form(page).locator('h2')).toContainText('Jakarta 2 vCPU / 4 GB');
  await expect(form(page).locator('.filter button[aria-pressed=true]')).toHaveText('3 bulan');
  expect(galat).toEqual([]);
});

test('?ke= di daftar dan verifikasi tidak bisa membuka situs lain', async ({ page }) => {
  await siapkan(page);
  await page.goto('daftar/?ke=https%3A%2F%2Fjahat.test%2F');
  await expect(page.locator('.auth-kaki a')).toHaveAttribute('href', /\/masuk\/?$/);
  await page.goto('daftar/?ke=%2F%2Fjahat.test');
  await expect(page.locator('.auth-kaki a')).toHaveAttribute('href', /\/masuk\/?$/);
});

test('kunci pesanan: tetap saat belum pasti gagal, baru saat ditolak atau pilihan berubah', async ({ page }, info) => {
  test.skip(info.project.metadata.starter !== 'html', 'memakai fungsi global starter HTML');
  await siapkan(page);
  await page.goto('layanan/');
  await expect(page.locator('[data-uji=panel-layanan] table').first()).toBeVisible();
  await page.evaluate(() => {
    window.kunciUji = [];
    const status = [undefined, 409, 503, 422, 503, 503];
    const harga = { price: 1000, fee: 10, total: 1010 };
    const create = async (i) => {
      window.kunciUji.push(i.idempotencyKey);
      throw Object.assign(new Error('x'), { code: 'internal', status: status[window.kunciUji.length - 1] });
    };
    Layanan.dialogPesan(
      { toko: { orders: { create } } },
      {
        judul: 'Uji',
        ambil: () => ({ type: 'vps', plan: 'a' }),
        pilihan: [
          { label: '1 bulan', harga, kirim: { period: 'monthly' } },
          { label: '1 tahun', harga, kirim: { period: 'yearly' } },
        ],
      },
    );
  });
  const kirim = async (n) => {
    await form(page).locator('button[type=submit]').click();
    await expect.poll(() => page.evaluate(() => window.kunciUji.length)).toBe(n);
    await expect(form(page).locator('button[type=submit]')).toBeEnabled();
  };
  for (let n = 1; n <= 5; n++) await kirim(n);
  await form(page).locator('.filter button', { hasText: '1 tahun' }).click();
  await kirim(6);
  const k = await page.evaluate(() => window.kunciUji);
  expect(k[1]).toBe(k[0]); // jaringan putus
  expect(k[2]).toBe(k[0]); // 409 sedang diproses
  expect(k[3]).toBe(k[0]); // 503
  expect(k[4]).not.toBe(k[0]); // sesudah 422
  expect(k[5]).not.toBe(k[4]); // pilihan berubah
});
