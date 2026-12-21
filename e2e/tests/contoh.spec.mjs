// Mode contoh (tanpa kunci toko): semua halaman + alur daftar → verifikasi → isi saldo → QR → lunas → kunci → chat.
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { foto, jalur, siapkan, tanpaMerekPusat, tanpaOverflow } from './bantu.mjs';

test.describe('mode contoh', () => {
  test('halaman publik tampil tanpa galat', async ({ page }, info) => {
    const galat = await siapkan(page);
    for (const [nama, judul] of [
      ['', null],
      ['harga/', 'Harga'],
      ['model/', 'Model'],
      ['model/?id=deepseek-v4-flash', 'DeepSeek V4 Flash'],
      ['panduan/', 'Panduan mulai cepat'],
      ['masuk/', 'Masuk'],
      ['daftar/', 'Buat akun'],
      ['lupa-sandi/', 'Lupa sandi'],
      ['atur-sandi/', 'Atur sandi baru'],
      ['syarat/', 'Syarat layanan'],
      ['privasi/', 'Kebijakan privasi'],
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
      // Tidak ada teks lepas langsung di <body> (mis. "null" dari replaceChildren di halaman auth).
      const teksLepas = await page.evaluate(() =>
        [...document.body.childNodes]
          .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
          .map((n) => n.textContent.trim()),
      );
      expect(teksLepas, nama || 'beranda').toEqual([]);
      await foto(page, info, nama.replace(/\/$/, '').replace(/[^a-z0-9-]+/gi, '-') || 'beranda');
    }
    // Beranda memuat data contoh: paket dan contoh kode.
    await page.goto('');
    await expect(page.locator('footer a[href$="syarat/"], footer a[href$="/syarat"]').first()).toBeVisible();
    await expect(page.getByText('Toko Contoh').first()).toBeVisible();
    await expect(page.locator('.kode pre').first()).toContainText('toko-contoh.invalid/v1');
    // v1.1: etalase berlogo, kisi penyedia, kalkulator.
    await expect(page.locator('.kisi-penyedia a').first()).toBeVisible();
    await expect(page.locator('#kalkulator .besar')).toContainText('Rp');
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
    await expect(page.getByRole('heading', { name: 'Halo, Pelanggan' })).toBeVisible();
    await expect(page.locator('[data-uji="saldo"]')).toBeVisible();
    await tanpaOverflow(page);
    await foto(page, info, 'dasbor');
    // Dasbor v1.1 tanpa kaki situs: sidebar/nav bawah. Tautan syarat & privasi tetap ada di kaki halaman publik.
    await expect(page.locator('.nav-bawah, .das-sisi').filter({ visible: true }).first()).toBeVisible();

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
    await page.getByRole('button', { name: 'Buat kunci' }).first().click();
    await page.getByLabel('Nama kunci').fill('Laptop uji');
    await page.locator('dialog').getByRole('button', { name: 'Buat kunci' }).click();
    await expect(page.locator('[data-uji="kunci-baru"]')).toBeVisible();
    await foto(page, info, 'kunci-baru');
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

    // Perkiraan hari saldo di mode contoh masuk akal (bukan ribuan hari).
    await page.goto('dasbor/');
    const perkiraan = await page
      .getByText(/Cukup (untuk sekitar|±)/)
      .first()
      .textContent();
    const hari = Number((perkiraan || '').replace(/\./g, '').match(/(\d+)\s*hari/)?.[1]);
    expect(hari, perkiraan || '').toBeGreaterThan(0);
    expect(hari, perkiraan || '').toBeLessThan(60);

    // Pemakaian & akun.
    await page.goto('dasbor/pemakaian/');
    await expect(page.getByRole('heading', { name: 'Pemakaian', exact: true })).toBeVisible();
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

    // Keluar → dasbor tidak bisa dibuka; kunci chat dicabut dan jejak chat dihapus dari perangkat.
    const kunciChatSebelum = await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('toko-chat:')),
    );
    expect(kunciChatSebelum.length).toBe(1);
    await page.goto('dasbor/akun/');
    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await expect(page).not.toHaveURL(/dasbor/);
    const sisa = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('toko-chat')));
    expect(sisa).toEqual([]);
    const kunciAktif = await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) {
        try {
          const s = JSON.parse(localStorage.getItem(k) || 'null');
          if (s && Array.isArray(s.keys) && Array.isArray(s.users))
            return s.keys.filter((x) => x.name === 'Chat website' && !x.dicabut).length;
        } catch {}
      }
      return -1;
    });
    expect(kunciAktif).toBe(0);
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
    // Sudah masuk: ?ke= berisi tab/baris baru/garis miring terbalik tetap di situs ini (open redirect).
    const asal = new URL(page.url()).origin;
    for (const ke of [
      '%2F%09%2Fevil.example%2Fcuri',
      '%2F%0A%2Fevil.example%2F',
      '%2F%0D%2Fevil.example%2F',
      '%09%2F%2Fevil.example%2F',
      '%2F%5Cevil.example%2F',
      '%2F%2F%2Fevil.example%2F',
      'dasbor%2F..%2F..%2F%2Fevil.example%2F',
      '%2F%E2%80%A8%2Fevil.example%2F',
    ]) {
      await page.goto(`masuk/?ke=${ke}`);
      await expect(page).toHaveURL(/dasbor/);
      expect(new URL(page.url()).origin, ke).toBe(asal);
    }
    expect(galat).toEqual([]);
  });

  test('keluar dari semua perangkat mencabut kunci chat perangkat lain', async ({ page }) => {
    const galat = await siapkan(page);
    await page.goto('masuk/');
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click();
    // Tunggu jalur benar-benar /dasbor/ (bukan hanya ?ke=dasbor di halaman masuk) supaya goto berikutnya tidak
    // bentrok dengan pengalihan location.replace dari halaman masuk (net::ERR_ABORTED).
    await page.waitForURL((u) => /\/dasbor\/?$/.test(u.pathname));
    await page.waitForLoadState('load');
    // Meniru kunci chat milik perangkat lain: ada di server dengan nama kunci chat, tetapi rahasianya tidak
    // tersimpan di perangkat ini (akun Google contoh bersaldo 0, jadi chat sungguhan tidak bisa dibuka di sini).
    await page.goto('dasbor/kunci/');
    await page.getByRole('button', { name: 'Buat kunci' }).first().click();
    await page.getByLabel('Nama kunci').fill('Chat website');
    await page.locator('dialog').getByRole('button', { name: 'Buat kunci' }).click();
    await expect(page.locator('[data-uji="kunci-baru"]')).toBeVisible();
    expect(await jumlahKunciChatAktif(page)).toBe(1);
    expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('toko-chat:')))).toBe(false);
    await page.goto('dasbor/akun/');
    await page.getByRole('button', { name: 'Keluar dari semua perangkat' }).click();
    await expect(page).not.toHaveURL(/dasbor/);
    expect(await jumlahKunciChatAktif(page)).toBe(0);
    expect(galat).toEqual([]);
  });
});

/** Jumlah kunci "Chat website" yang belum dicabut di data mode contoh (localStorage). */
function jumlahKunciChatAktif(page) {
  return page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      try {
        const s = JSON.parse(localStorage.getItem(k) || 'null');
        if (s && Array.isArray(s.keys) && Array.isArray(s.users))
          return s.keys.filter((x) => x.name === 'Chat website' && !x.dicabut).length;
      } catch {}
    }
    return -1;
  });
}

test('index.html dibuka langsung dari disk → petunjuk unggah ke hosting, bukan "Toko sedang disiapkan" (HTML)', async ({
  page,
}, info) => {
  test.skip(info.project.metadata.starter !== 'html', 'khusus starter HTML');
  // Salinan starter dengan config.js terisi (seperti ZIP dari panel), dibuka lewat file://.
  const dir = mkdtempSync(join(tmpdir(), 'toko-file-'));
  try {
    cpSync(fileURLToPath(new URL('../../starters/html/', import.meta.url)), dir, { recursive: true });
    writeFileSync(
      join(dir, 'config.js'),
      'window.TOKO_CONFIG = { apiUrl: "https://toko-uji.invalid", publishableKey: "pk_live_ujiberkas000000000000" };\n',
    );
    await siapkan(page);
    await page.goto(pathToFileURL(join(dir, 'masuk', 'index.html')).href);
    await expect(page.getByText('Website ini dibuka langsung dari komputer')).toBeVisible();
    await expect(page.getByText('npx serve -l 4173 .', { exact: false })).toBeVisible();
    await expect(page.getByText('Toko sedang disiapkan')).toHaveCount(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('SDK cadangan lokal bila CDN gagal (HTML)', async ({ page }, info) => {
  test.skip(info.project.metadata.starter !== 'html', 'khusus starter HTML');
  await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto('harga/');
  await expect(page.getByRole('heading', { name: 'Harga', exact: true })).toBeVisible();
  await expect(page.getByText('Paket Hemat').filter({ visible: true }).first()).toBeVisible();
});

test('CDN menggantung → halaman tetap tampil ≤ 8 detik dengan SDK lokal (HTML)', async ({ page }, info) => {
  test.skip(info.project.metadata.starter !== 'html', 'khusus starter HTML');
  // Permintaan ke jsDelivr tidak pernah dijawab (meniru CDN yang menggantung, bukan gagal cepat).
  await page.route('https://cdn.jsdelivr.net/**', () => {});
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  const mulai = Date.now();
  await page.goto('harga/', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { name: 'Harga', exact: true })).toBeVisible({ timeout: 8_000 });
  await expect(page.getByText('Paket Hemat').filter({ visible: true }).first()).toBeVisible({
    timeout: 8_000 - (Date.now() - mulai),
  });
  expect(await page.evaluate(() => typeof window.BangunWebToko?.createToko)).toBe('function');
});

test('menu HP: tombol Daftar memakai teks tombol utama (warna merek gelap)', async ({ page }, info) => {
  test.skip(!info.project.name.endsWith('-hp'), 'khusus layar HP');
  await siapkan(page);
  await page.goto('');
  await page.addStyleTag({ content: ':root { --warna-merek: #0b1f3a !important; }' });
  await page.locator('.tombol-menu').click();
  const daftar = page.locator('.menu-hp .tombol-utama');
  await expect(daftar).toBeVisible();
  // Teks harus mengikuti --t-tinta tombol utama (putih), bukan warna tautan menu (--tinta, gelap).
  expect(await daftar.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
});
