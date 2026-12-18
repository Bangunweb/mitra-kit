// Mode contoh (tanpa kunci toko): semua halaman + alur daftar → verifikasi → isi saldo → QR → lunas → kunci → chat.
import { expect, test } from '@playwright/test';
import { foto, jalur, siapkan, tanpaMerekPusat, tanpaOverflow } from './bantu.mjs';

test.describe('mode contoh', () => {
  test('halaman publik tampil tanpa galat', async ({ page }, info) => {
    const galat = await siapkan(page);
    for (const [nama, judul] of [
      ['', null],
      ['harga/', 'Harga'],
      ['model/', 'Model AI'],
      ['masuk/', 'Masuk'],
      ['daftar/', 'Buat akun'],
      ['lupa-sandi/', 'Lupa sandi'],
      ['atur-sandi/', 'Atur sandi baru'],
      ['halaman-tidak-ada/', 'Halaman tidak ditemukan'],
    ]) {
      const r = await page.goto(nama);
      await expect(page.locator('h1').first()).toBeVisible();
      if (nama.startsWith('halaman-tidak-ada')) {
        // Status 404 untuk dokumennya sendiri memang diharapkan (dicatat browser sebagai galat sumber daya).
        expect(r?.status()).toBe(404);
        const i = galat.findIndex((g) => g.includes('404'));
        if (i >= 0) galat.splice(i, 1);
      }
      if (judul) await expect(page.locator('h1').first()).toHaveText(judul);
      await expect(page.getByText('Mode contoh: data bukan sungguhan')).toBeVisible();
      await tanpaOverflow(page);
      await tanpaMerekPusat(page);
      await foto(page, info, nama.replace(/\/$/, '') || 'beranda');
    }
    // Beranda memuat data contoh: paket dan contoh kode.
    await page.goto('');
    await expect(page.getByText('Toko Contoh').first()).toBeVisible();
    await expect(page.locator('.kode pre')).toContainText('toko-contoh.invalid/v1');
    // Dasbor tanpa sesi → dialihkan ke masuk dengan ?ke=
    await page.goto('dasbor/kunci/');
    await expect(page).toHaveURL(/masuk\/?\?ke=(%2F)?dasbor%2Fkunci/);
    expect(galat).toEqual([]);
  });

  test('alur pelanggan lengkap', async ({ page }, info) => {
    test.slow();
    const starter = info.project.metadata.starter;
    const galat = await siapkan(page);
    await page.goto('daftar/?ref=TEMAN1&dari=uji');
    await expect(page.getByText('Anda diundang dengan kode TEMAN1')).toBeVisible();
    await page.getByLabel('Nama').fill('Pelanggan Uji');
    await page.getByLabel('Email').fill('uji@contoh.test');
    await page.getByLabel('Sandi', { exact: true }).fill('sandi-uji-123');
    await page.getByLabel('Ulangi sandi').fill('sandi-uji-1234');
    await page.getByRole('button', { name: 'Buat akun' }).click();
    await expect(page.getByText('Kedua sandi tidak sama.')).toBeVisible();
    await expect(page.getByText('Centang persetujuan dulu.')).toBeVisible();
    await page.getByLabel('Ulangi sandi').fill('sandi-uji-123');
    await page.getByLabel(/Saya setuju/).check();
    await page.getByRole('button', { name: 'Buat akun' }).click();

    await expect(page).toHaveURL(/verifikasi/);
    await expect(page.getByText('uji@contoh.test')).toBeVisible();
    await foto(page, info, 'verifikasi');
    await page.getByLabel('Kode verifikasi').fill('123456');
    await expect(page).toHaveURL(/dasbor\/?$/);
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan Uji' })).toBeVisible();
    await expect(page.locator('[data-uji="saldo"]')).toBeVisible();
    await tanpaOverflow(page);
    await foto(page, info, 'dasbor');

    // Isi saldo → tagihan QR → lunas otomatis (mode contoh: 15 detik).
    await page.goto('dasbor/isi-saldo/?paket=hemat-50');
    await expect(page.locator('[aria-pressed="true"][data-slug="hemat-50"]')).toBeVisible();
    await page.getByLabel('Kode kupon').fill('HEMAT10');
    await page.getByRole('button', { name: 'Pakai' }).click();
    await expect(page.getByText(/Kupon berlaku/)).toBeVisible();
    await tanpaOverflow(page);
    await foto(page, info, 'isi-saldo');
    await page.getByRole('button', { name: 'Bayar dengan QRIS' }).click();
    await expect(page).toHaveURL(/tagihan/);
    await expect(page.locator('[data-uji="qr"]')).toBeVisible();
    await expect(page.getByText('Menunggu pembayaran')).toBeVisible();
    await tanpaOverflow(page);
    await foto(page, info, 'tagihan');
    await expect(page.locator('[data-uji="status-paid"]')).toBeVisible({ timeout: 40_000 });
    await expect(page.getByRole('heading', { name: 'Pembayaran berhasil' })).toBeVisible();
    await foto(page, info, 'tagihan-lunas');

    // Riwayat berisi pesanan lunas.
    await page.goto('dasbor/riwayat/');
    await expect(page.getByText('Lunas').first()).toBeVisible();
    await foto(page, info, 'riwayat');

    // Kunci API: buat → tampil sekali → daftar.
    await page.goto('dasbor/kunci/');
    await page.getByLabel('Nama kunci').fill('Laptop uji');
    await page.getByRole('button', { name: 'Buat kunci' }).click();
    await expect(page.locator('[data-uji="kunci-baru"]')).toBeVisible();
    await foto(page, info, 'kunci-baru');
    await page.getByRole('button', { name: 'Sudah saya simpan' }).click();
    await expect(page.locator('[data-uji="daftar-kunci"]')).toContainText('Laptop uji');
    await tanpaOverflow(page);
    await foto(page, info, 'kunci');

    // Chat AI: jawaban contoh mengalir.
    await page.goto('dasbor/chat/');
    await page.getByRole('textbox', { name: 'Tulis pesan' }).fill('Halo, apa kabar?');
    await page.getByRole('textbox', { name: 'Tulis pesan' }).press('Enter');
    await expect(page.locator('.pesan-chat-ai').last()).toContainText('jawaban contoh', { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Kirim' })).toBeVisible({ timeout: 30_000 });
    await tanpaOverflow(page);
    await foto(page, info, 'chat');

    // Pemakaian & akun.
    await page.goto('dasbor/pemakaian/');
    await expect(page.getByRole('heading', { name: 'Pemakaian' })).toBeVisible();
    await page.getByRole('button', { name: '30 hari' }).click();
    await tanpaOverflow(page);
    await foto(page, info, 'pemakaian');
    await page.goto('dasbor/akun/');
    await page.getByLabel('Nama').fill('Pelanggan Baru');
    await page.getByRole('button', { name: 'Simpan nama' }).click();
    await expect(page.getByText('Nama disimpan.')).toBeVisible();
    await tanpaOverflow(page);
    await foto(page, info, 'akun');

    // Tagihan lain lalu dibatalkan.
    await page.goto('dasbor/isi-saldo/');
    await page.getByRole('button', { name: 'Bayar dengan QRIS' }).click();
    await expect(page).toHaveURL(/tagihan/);
    await page.getByRole('button', { name: 'Batalkan tagihan' }).click();
    await page.getByRole('button', { name: 'Ya, batalkan' }).click();
    await expect(page.locator('[data-uji="status-cancelled"]')).toBeVisible();

    // Keluar → dasbor tidak bisa dibuka.
    await page.goto('dasbor/akun/');
    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await expect(page).not.toHaveURL(/dasbor/);
    await page.goto('dasbor/');
    await expect(page).toHaveURL(/masuk/);
    void starter;
    void jalur;
    expect(galat).toEqual([]);
  });

  test('masuk dengan Google (mode contoh) dan ?ke=', async ({ page }) => {
    const galat = await siapkan(page);
    await page.goto('masuk/?ke=dasbor%2Fpemakaian%2F');
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click();
    await expect(page).toHaveURL(/dasbor\/pemakaian/);
    // ?ke= ke situs lain ditolak (open redirect).
    await page.goto('dasbor/akun/');
    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await page.goto('masuk/?ke=https%3A%2F%2Fevil.example%2F');
    await page.getByLabel('Email').fill('a@contoh.test');
    await page.getByLabel('Sandi', { exact: true }).fill('sandi-uji-123');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/dasbor\/?$/);
    expect(galat).toEqual([]);
  });
});

test('SDK cadangan lokal bila CDN gagal (HTML)', async ({ page }, info) => {
  test.skip(info.project.metadata.starter !== 'html', 'khusus starter HTML');
  await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto('harga/');
  await expect(page.getByRole('heading', { name: 'Harga' })).toBeVisible();
  await expect(page.getByText('Paket Hemat').first()).toBeVisible();
});
