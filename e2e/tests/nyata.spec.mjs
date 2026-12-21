// Uji NYATA terhadap toko sungguhan (bukan mode contoh). Hanya jalan bila env diisi:
//   TOKO_NYATA_URL, TOKO_NYATA_PK            alamat API + kunci publik toko
//   AKUN_EMAIL, AKUN_SANDI                   akun uji TERVERIFIKASI (untuk tagihan + kunci)
//   EMAIL_BARU                               email @example.com baru untuk uji daftar (tidak dikirimi email)
//   DEMO_EMAIL, DEMO_SANDI, MODEL_HEMAT      akun bersaldo + model termurah untuk 1 pesan chat (opsional)
// HTML: config.js dicegat dan diisi kunci nyata. Next: build dengan NEXT_PUBLIC_TOKO_* lebih dulu.
// Aturan: tagihan TIDAK dibayar dan selalu dibatalkan; kunci API yang dibuat selalu dicabut.
import { expect, test } from '@playwright/test';
import { siapkan, tanpaMerekPusat, tanpaOverflow } from './bantu.mjs';

const E = process.env;
test.skip(!E.TOKO_NYATA_URL || !E.TOKO_NYATA_PK, 'TOKO_NYATA_URL/TOKO_NYATA_PK tidak diisi');

async function siapNyata(page, info) {
  const galat = await siapkan(page);
  if (info.project.metadata.starter === 'html') {
    await page.route('**/config.js', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: `window.TOKO_CONFIG = ${JSON.stringify({ apiUrl: E.TOKO_NYATA_URL, publishableKey: E.TOKO_NYATA_PK })};`,
      }),
    );
  }
  return galat;
}

async function masuk(page, email, sandi) {
  await page.goto('masuk/');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Sandi', { exact: true }).fill(sandi);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL(/dasbor\/?$/);
}

async function keluar(page) {
  await page.goto('dasbor/akun/');
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await expect(page).not.toHaveURL(/dasbor/);
}

test.describe.configure({ mode: 'serial' });

test('nyata: halaman publik memuat data toko', async ({ page }, info) => {
  const galat = await siapNyata(page, info);
  await page.goto('');
  await expect(page.getByText('Mode contoh')).toHaveCount(0);
  const toko = await (
    await fetch(`${E.TOKO_NYATA_URL}/toko/v1/store`, { headers: { 'X-Toko-Key': E.TOKO_NYATA_PK } })
  ).json();
  await expect(page.locator('.logo').first()).toContainText(toko.name);
  await expect(page.locator('.kode pre').first()).toContainText(toko.ai_base_url);
  await tanpaMerekPusat(page);
  await tanpaOverflow(page);
  await page.goto('harga/');
  // v1.1: tabel paket (PC) / daftar paket (HP).
  await expect(page.locator('.paket-tabel').first()).toBeVisible();
  await expect(page.getByRole('link', { name: /^Beli/ }).filter({ visible: true }).first()).toBeVisible();
  await page.goto('model/');
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await tanpaMerekPusat(page);
  await page.screenshot({ path: `hasil/nyata-${info.project.name}/beranda-harga.png`, fullPage: false });
  expect(galat).toEqual([]);
});

test('nyata: daftar akun baru → belum terverifikasi → tidak bisa beli', async ({ page }, info) => {
  test.skip(!E.EMAIL_BARU, 'EMAIL_BARU kosong');
  const galat = await siapNyata(page, info);
  const email = E.EMAIL_BARU.replace('@', `+${info.project.metadata.starter}@`);
  await page.goto('daftar/?dari=uji-e2e');
  await page.getByLabel('Nama').fill('Uji Mitra Kit');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Sandi', { exact: true }).fill('SandiUji-12345');
  await page.getByLabel('Ulangi sandi').fill('SandiUji-12345');
  await page.getByLabel(/Saya setuju/).check();
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page).toHaveURL(/verifikasi/);
  await expect(page.getByText(email)).toBeVisible();
  // Kode salah → galat dari server.
  await page.getByLabel('Kode verifikasi').fill('000000');
  await expect(page.locator('.isian-galat, .pesan-galat').first()).toBeVisible();
  // Beli saat belum verifikasi → pesan dari server (email_unverified).
  await page.goto('dasbor/isi-saldo/');
  await expect(page.getByText('Email belum diverifikasi.')).toBeVisible();
  await page.getByRole('button', { name: 'Bayar dengan QRIS' }).click();
  await expect(page.locator('.pesan-peringatan, .pesan-galat').last()).toBeVisible();
  await expect(page).toHaveURL(/isi-saldo/);
  await keluar(page);
  expect(galat.filter((g) => !/status of 4(03|22)/.test(g))).toEqual([]);
});

test('nyata: daftar yang jawabannya hilang diulang otomatis → tetap masuk', async ({ page }, info) => {
  test.skip(!E.EMAIL_BARU, 'EMAIL_BARU kosong');
  const galat = await siapNyata(page, info);
  const email = E.EMAIL_BARU.replace('@', `+hilang-${info.project.metadata.starter}@`);
  // Permintaan daftar PERTAMA sampai ke server (akun dibuat), tetapi jawabannya diputus sebelum ke browser.
  const status = [];
  await page.route('**/toko/v1/auth/register', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const res = await route.fetch();
    status.push(res.status());
    if (status.length === 1) return route.abort('failed');
    return route.fulfill({ response: res });
  });
  await page.goto('daftar/');
  await page.getByLabel('Nama').fill('Uji Mitra Kit');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Sandi', { exact: true }).fill('SandiUji-12345');
  await page.getByLabel('Ulangi sandi').fill('SandiUji-12345');
  await page.getByLabel(/Saya setuju/).check();
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page).toHaveURL(/verifikasi/);
  await expect(page.getByText(email)).toBeVisible();
  // Dua-duanya 201: yang kedua = daftar ulang sah (sesi), bukan 409 email_taken.
  expect(status).toEqual([201, 201]);
  await keluar(page);
  expect(galat.filter((g) => !/ERR_FAILED|net::|Failed to (fetch|load)|status of 403/.test(g))).toEqual([]);
});

test('nyata: tagihan QRIS tampil lalu dibatalkan; kunci dibuat lalu dicabut', async ({ page }, info) => {
  test.skip(!E.AKUN_EMAIL, 'AKUN_EMAIL kosong');
  const galat = await siapNyata(page, info);
  await masuk(page, E.AKUN_EMAIL, E.AKUN_SANDI);
  await page.goto('dasbor/isi-saldo/');
  await page.locator('.paket-pilih').first().click();
  await page.getByRole('button', { name: 'Bayar dengan QRIS' }).click();
  await expect(page).toHaveURL(/tagihan/);
  const qr = page.locator('[data-uji="qr"]');
  await expect(qr).toBeVisible();
  await expect.poll(() => qr.evaluate((img) => img.naturalWidth)).toBeGreaterThan(100);
  await tanpaOverflow(page);
  await page.screenshot({ path: `hasil/nyata-${info.project.name}/tagihan.png`, fullPage: true });
  await page.getByRole('button', { name: 'Batalkan tagihan' }).click();
  await page.getByRole('button', { name: 'Ya, batalkan' }).click();
  await expect(page.locator('[data-uji="status-cancelled"]')).toBeVisible();

  await page.goto('dasbor/kunci/');
  await page.getByRole('button', { name: 'Buat kunci' }).first().click();
  await page.getByLabel('Nama kunci').fill(`Uji E2E ${info.project.name}`);
  await page.locator('dialog').getByRole('button', { name: 'Buat kunci' }).click();
  await expect(page.locator('[data-uji="kunci-baru"]')).toContainText(/\S{20,}/);
  const baris = page.locator('[data-uji="daftar-kunci"] tr', { hasText: `Uji E2E ${info.project.name}` });
  await baris.getByRole('button', { name: 'Cabut' }).click();
  await page.getByRole('button', { name: 'Ya, cabut' }).click();
  await expect(baris).toHaveCount(0);
  await keluar(page);
  expect(galat).toEqual([]);
});

test('nyata: chat streaming satu pesan (akun bersaldo) lalu kunci chat dicabut', async ({ page }, info) => {
  test.skip(!E.DEMO_EMAIL || !E.MODEL_HEMAT, 'DEMO_EMAIL/MODEL_HEMAT kosong');
  const galat = await siapNyata(page, info);
  await masuk(page, E.DEMO_EMAIL, E.DEMO_SANDI);
  await page.goto('dasbor/chat/');
  await page.locator('#pilih-model').selectOption(E.MODEL_HEMAT);
  await page.getByRole('button', { name: 'Hapus percakapan' }).click();
  await page.getByRole('textbox', { name: 'Tulis pesan' }).fill('Balas dengan satu kata saja: halo');
  await page.getByRole('textbox', { name: 'Tulis pesan' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Kirim' })).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.pesan-galat')).toHaveCount(0);
  await expect(page.locator('.pesan-chat-ai .md').last()).not.toBeEmpty();
  await page.screenshot({ path: `hasil/nyata-${info.project.name}/chat.png`, fullPage: false });
  // Bersihkan: cabut kunci "Chat website".
  await page.goto('dasbor/kunci/');
  const baris = page.locator('[data-uji="daftar-kunci"] li', { hasText: 'Chat website' });
  await expect(baris.first()).toBeVisible();
  while ((await baris.count()) > 0) {
    await baris.first().getByRole('button', { name: 'Cabut' }).click();
    await page.getByRole('button', { name: 'Ya, cabut' }).click();
    await expect(page.getByText('Kunci dicabut.')).toBeVisible();
    await page.waitForTimeout(500);
  }
  await keluar(page);
  expect(galat).toEqual([]);
});
