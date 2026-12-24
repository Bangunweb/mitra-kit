import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MitraKitApi } from '../src/api';
import { jalankan } from '../src/main';
import { nodeCukup } from '../src/node';
import { apiTiruan, lingkungan, uiTiruan } from './bantu';

const START = {
  device_code: 'dev-123',
  user_code: 'ABCD-2345',
  verification_url: 'https://bangunweb.com/akun/sambung?code=ABCD-2345&dari=mitra-kit',
  interval: 3,
  expires_in: 600,
};
const TOKO6 = {
  id: 6,
  name: 'SumberAI',
  api_url: 'https://sumberai.web.id',
  status: 'aktif',
  headless_enabled: true,
  mode: 'tema',
  has_publishable_key: true,
  panel_url: 'https://mitra.bangunweb.com/website',
};
const TOKO9 = { id: 9, name: 'Toko Lain', api_url: 'https://lain.bangunweb.com', headless_enabled: false };

function apiNormal(stores = [TOKO6, TOKO9], pollPending = 2) {
  let n = 0;
  return apiTiruan({
    'POST /device/start': (b) => {
      expect((b as { client: string }).client).toMatch(/^create-bangunweb-toko /);
      return { body: START };
    },
    'POST /device/poll': (b) => {
      expect(b).toEqual({ device_code: 'dev-123' });
      return ++n <= pollPending
        ? { body: { status: 'pending' } }
        : {
            body: {
              status: 'ok',
              access_token: '12|tokenCLI',
              expires_in: 3600,
              account: { name: 'Admin', email: 'a@b.co' },
            },
          };
    },
    'GET /stores': (_b, h) => {
      expect(h.get('Authorization')).toBe('Bearer 12|tokenCLI');
      return { body: { stores } };
    },
    'POST /stores/6/publishable-key': (_b, h) => {
      expect(h.get('Authorization')).toBe('Bearer 12|tokenCLI');
      return {
        body: { api_url: 'https://sumberai.web.id', publishable_key: 'pk_live_SUMBER', panel_url: TOKO6.panel_url },
      };
    },
  });
}

describe('alur CLI', () => {
  it('--help dan --version', async () => {
    const ui = uiTiruan();
    expect(await jalankan(lingkungan({ ui, argv: ['--help'] }))).toBe(0);
    expect(ui.log.join('\n')).toContain('--template');
    expect(await jalankan(lingkungan({ ui, argv: ['-v'] }))).toBe(0);
    expect(ui.log.at(-1)).toMatch(/^cetak:\d+\.\d+\.\d+$/);
  });

  it('argumen salah → kode 1 + bantuan', async () => {
    const ui = uiTiruan();
    expect(await jalankan(lingkungan({ ui, argv: ['--template', 'vue'] }))).toBe(1);
    expect(ui.log[0]).toMatch(/^error:Template harus/);
  });

  it('Node terlalu lama (18 / 20.11) → kode 1 dengan pesan 20.12', async () => {
    for (const v of ['16.20.0', '18.20.4', '20.9.0', '20.11.1']) {
      const ui = uiTiruan([], true);
      expect(await jalankan(lingkungan({ ui, versiNode: v, argv: ['toko-lama', '--no-login', '--yes'] }))).toBe(1);
      expect(ui.log.join('\n')).toContain('Node.js 20.12');
    }
  });

  it('nodeCukup: batas 20.12', () => {
    expect(nodeCukup('20.11.9')).toBe(false);
    expect(nodeCukup('20.12.0')).toBe(true);
    expect(nodeCukup('21.0.0')).toBe(true);
    expect(nodeCukup('22.12.0')).toBe(true);
    expect(nodeCukup('18.20.4')).toBe(false);
  });

  it('--no-login --yes: proyek Next mode contoh, env kosong, dependensi dipasang dengan pm yang dipakai', async () => {
    const ui = uiTiruan([], true);
    const l = lingkungan({
      ui,
      argv: ['toko-ku', '--no-login', '--yes'],
      env: { npm_config_user_agent: 'pnpm/9.15.9' },
    });
    expect(await jalankan(l)).toBe(0);
    const dir = join(l.cwd, 'toko-ku');
    const env = readFileSync(join(dir, '.env.local'), 'utf8');
    expect(env).toContain('NEXT_PUBLIC_TOKO_API_URL=\n');
    expect(env).toContain('NEXT_PUBLIC_TOKO_KEY=\n');
    expect(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name).toBe('toko-ku');
    expect(l.dipasang).toEqual([`pnpm:${dir}`]);
    expect(ui.ditanya).toEqual([]);
    const teks = ui.log.join('\n');
    expect(teks).toContain('pnpm dev');
    expect(teks).toContain('mode contoh');
    expect(teks).not.toContain('pnpm install'); // sudah dipasang
  });

  it('interaktif penuh: folder → template html → sambungkan → pilih toko #6 → config.js terisi', async () => {
    const api = apiNormal();
    const ui = uiTiruan([
      'toko-html', // folder
      'html', // template
      true, // sambungkan
      (opsi: { value: { id: number }; hint?: string }[]) => {
        expect(opsi.map((o) => o.value.id)).toEqual([6, 9]);
        expect(opsi[1]!.hint).toContain('belum dibuka');
        return opsi[0]!.value;
      },
      false, // aplikasi Android & desktop
    ]);
    const l = lingkungan({ ui, fetch: api.f });
    expect(await jalankan(l)).toBe(0);
    const isi = readFileSync(join(l.cwd, 'toko-html', 'config.js'), 'utf8');
    expect(isi).toContain("apiUrl: 'https://sumberai.web.id'");
    expect(isi).toContain("publishableKey: 'pk_live_SUMBER'");
    expect(l.dibuka).toEqual([START.verification_url]);
    const teks = ui.log.join('\n');
    expect(teks).toContain('ABCD-2345');
    expect(teks).toContain('Tersambung sebagai Admin');
    expect(teks).toContain('npx serve -l 4173 .');
    expect(teks).toContain('http://localhost:4173');
    expect(teks).toContain(TOKO6.panel_url);
    expect(l.dipasang).toEqual([]); // HTML tanpa install
    // token CLI tidak pernah ditulis ke disk
    expect(isi).not.toContain('tokenCLI');
    expect(api.calls.filter((c) => c.path === '/device/poll').length).toBe(3);
  });

  it('--store 6 --template next --yes: .env.local berisi alamat + pk', async () => {
    const api = apiNormal();
    const ui = uiTiruan([]);
    const l = lingkungan({
      ui,
      fetch: api.f,
      argv: ['uji', '--template', 'next', '--store', '6', '--yes', '--no-open'],
    });
    expect(await jalankan(l)).toBe(0);
    const env = readFileSync(join(l.cwd, 'uji', '.env.local'), 'utf8');
    expect(env).toContain('NEXT_PUBLIC_TOKO_API_URL=https://sumberai.web.id\n');
    expect(env).toContain('NEXT_PUBLIC_TOKO_KEY=pk_live_SUMBER\n');
    expect(l.dibuka).toEqual([]);
    expect(readFileSync(join(l.cwd, 'uji', '.env.local'), 'utf8')).not.toContain('tokenCLI');
  });

  it('toko belum dibuka fiturnya → mode contoh dengan pesan', async () => {
    const api = apiNormal([TOKO9]);
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: api.f, argv: ['a', '-t', 'next', '-y'] });
    expect(await jalankan(l)).toBe(0);
    expect(ui.log.join('\n')).toContain(
      'Fitur Website sendiri belum dibuka untuk toko ini. Proyek dibuat dalam mode contoh.',
    );
    expect(readFileSync(join(l.cwd, 'a', '.env.local'), 'utf8')).toContain('NEXT_PUBLIC_TOKO_KEY=\n');
    expect(api.calls.some((c) => c.path.includes('publishable-key'))).toBe(false);
  });

  it('akun tanpa toko → pesan buat toko + mode contoh', async () => {
    const api = apiNormal([]);
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: api.f, argv: ['b', '-t', 'html', '-y'] });
    expect(await jalankan(l)).toBe(0);
    expect(ui.log.join('\n')).toContain('Akun ini belum punya toko AI. Buat dulu di https://bangunweb.com/akun/mitra');
  });

  it('publishable-key 403 api_disabled → mode contoh', async () => {
    const api = apiTiruan({
      'POST /device/start': () => ({ body: START }),
      'POST /device/poll': () => ({ body: { status: 'ok', access_token: 't' } }),
      'GET /stores': () => ({ body: { stores: [TOKO6] } }),
      'POST /stores/6/publishable-key': () => ({
        status: 403,
        body: { error: { code: 'api_disabled', message: 'Fitur Website sendiri belum dibuka untuk toko ini.' } },
      }),
    });
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: api.f, argv: ['c', '-t', 'html', '-y'] });
    expect(await jalankan(l)).toBe(0);
    expect(ui.log.join('\n')).toContain('mode contoh');
  });

  it('--store yang bukan milik akun → kode 1', async () => {
    const api = apiNormal();
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: api.f, argv: ['d', '-t', 'html', '-y', '--store', '77'] });
    expect(await jalankan(l)).toBe(1);
    expect(ui.log.join('\n')).toContain('Toko #77 tidak ditemukan');
    expect(existsSync(join(l.cwd, 'd'))).toBe(false);
  });

  it('ditolak di browser → kode 1 + saran --no-login; folder tidak dibuat', async () => {
    const api = apiTiruan({
      'POST /device/start': () => ({ body: START }),
      'POST /device/poll': () => ({ status: 403, body: { error: { code: 'denied', message: 'x' } } }),
    });
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: api.f, argv: ['e', '-t', 'next', '-y'] });
    expect(await jalankan(l)).toBe(1);
    const teks = ui.log.join('\n');
    expect(teks).toContain('Permintaan login ditolak di browser.');
    expect(teks).toContain('--no-login');
    expect(existsSync(join(l.cwd, 'e'))).toBe(false);
  });

  it('jaringan mati → pesan jelas + saran --no-login', async () => {
    const f = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, fetch: f, argv: ['f', '-t', 'next', '-y'] });
    expect(await jalankan(l)).toBe(1);
    expect(ui.log.join('\n')).toMatch(/Tidak dapat terhubung ke bangunweb\.com.*--no-login/s);
  });

  it('BANGUNWEB_MITRA_KIT_API mengganti alamat API (untuk uji)', async () => {
    const urls: string[] = [];
    const f = (async (u: RequestInfo | URL) => {
      urls.push(String(u));
      throw new TypeError('x');
    }) as typeof fetch;
    const ui = uiTiruan([]);
    await jalankan(
      lingkungan({
        ui,
        fetch: f,
        argv: ['g', '-y'],
        env: { BANGUNWEB_MITRA_KIT_API: 'http://127.0.0.1:9/api/mitra-kit/v1' },
      }),
    );
    expect(urls[0]).toBe('http://127.0.0.1:9/api/mitra-kit/v1/device/start');
  });

  it('terminal tidak interaktif tanpa --store → mode contoh tanpa login', async () => {
    const api = apiNormal();
    const ui = uiTiruan([], false);
    const l = lingkungan({ ui, fetch: api.f, argv: ['h', '-t', 'html'] });
    expect(await jalankan(l)).toBe(0);
    expect(api.calls.length).toBe(0);
    expect(ui.log.join('\n')).toContain('tidak interaktif');
  });

  it('--aplikasi: folder aplikasi + workflow terpasang, nama dan ID dari toko', async () => {
    const l = lingkungan({
      ui: uiTiruan(),
      argv: ['web', '-t', 'html', '-s', '6', '-y', '--aplikasi'],
      fetch: apiNormal().f,
    });
    expect(await jalankan(l)).toBe(0);
    const d = join(l.cwd, 'web');
    expect(JSON.parse(readFileSync(join(d, 'aplikasi/aplikasi.json'), 'utf8'))).toEqual({
      nama: 'SumberAI',
      id: 'id.web.sumberai',
      isi: 'bawaan',
    });
    expect(existsSync(join(d, '.github/workflows/aplikasi.yml'))).toBe(true);
    expect(existsSync(join(d, 'aplikasi/.gitignore'))).toBe(true);
    expect(existsSync(join(d, 'aplikasi/package-lock.json'))).toBe(true);
    expect(existsSync(join(d, 'aplikasi/github'))).toBe(false);
    // tambah-aplikasi di proyek yang sudah punya foldernya: ditolak, tidak menimpa
    const dua = lingkungan({ ui: uiTiruan(), argv: ['tambah-aplikasi', d, '-y'] });
    expect(await jalankan(dua)).toBe(1);
  });

  it('tambah-aplikasi: proyek Next lama memakai alamat website', async () => {
    const l = lingkungan({ argv: ['tambah-aplikasi'], ui: uiTiruan(['https://tokosaya.com', 'Toko Keren']) });
    mkdirSync(l.cwd, { recursive: true });
    writeFileSync(join(l.cwd, '.env.local'), 'NEXT_PUBLIC_TOKO_API_URL=https://keren.my.id\n');
    expect(await jalankan(l)).toBe(0);
    expect(JSON.parse(readFileSync(join(l.cwd, 'aplikasi/aplikasi.json'), 'utf8'))).toEqual({
      nama: 'Toko Keren',
      id: 'id.my.keren',
      isi: 'https://tokosaya.com',
    });
  });

  it('folder sudah berisi → kode 1', async () => {
    const ui = uiTiruan([]);
    const l = lingkungan({ ui, argv: ['ada', '--no-login', '-y'] });
    mkdirSync(join(l.cwd, 'ada'));
    writeFileSync(join(l.cwd, 'ada', 'x'), '1');
    expect(await jalankan(l)).toBe(1);
    expect(ui.log.join('\n')).toContain('sudah ada dan tidak kosong');
  });

  it('batal (Ctrl+C) di pertanyaan → kode 1, tanpa berkas', async () => {
    const ui = uiTiruan([null]);
    const l = lingkungan({ ui });
    expect(await jalankan(l)).toBe(1);
    expect(ui.log.at(-1)).toBe('error:Dibatalkan.');
  });

  it('pemasangan gagal tidak fatal; langkah menyertakan install', async () => {
    const ui = uiTiruan(['p', 'next', false, false, true]);
    const l = lingkungan({ ui, pasang: async () => false });
    expect(await jalankan(l)).toBe(0);
    const teks = ui.log.join('\n');
    expect(teks).toContain('Pemasangan gagal');
    expect(teks).toContain('npm install');
    expect(teks).toContain('npm run dev');
  });
});

describe('MitraKitApi.tungguPersetujuan', () => {
  it('429 memperlambat, gangguan jaringan sesaat ditoleransi', async () => {
    let n = 0;
    const jeda: number[] = [];
    const f = (async () => {
      n++;
      if (n === 1) return new Response('{"message":"Too Many Attempts."}', { status: 429 });
      if (n === 2) throw new TypeError('putus');
      if (n === 3) return new Response('{"status":"pending"}', { status: 200 });
      if (n === 4) return new Response('Bad Gateway', { status: 502 });
      return new Response('{"status":"ok","access_token":"tk"}', { status: 200 });
    }) as typeof fetch;
    const api = new MitraKitApi('https://x.test/api/mitra-kit/v1', f);
    const r = await api.tungguPersetujuan(START, async (ms) => {
      jeda.push(ms);
    });
    expect(r.token).toBe('tk');
    expect(jeda).toEqual([3000, 5000, 5000, 5000, 5000]);
  });

  it('kedaluwarsa (410) dan batas waktu lokal', async () => {
    const f410 = (async () =>
      new Response('{"error":{"code":"expired","message":"x"}}', { status: 410 })) as typeof fetch;
    await expect(
      new MitraKitApi('https://x.test', f410).tungguPersetujuan(START, async () => {}),
    ).rejects.toMatchObject({
      kode: 'expired',
    });
    let t = 0;
    const fPending = (async () => new Response('{"status":"pending"}')) as typeof fetch;
    await expect(
      new MitraKitApi('https://x.test', fPending).tungguPersetujuan(
        { ...START, expires_in: 30 },
        async (ms) => {
          t += ms;
        },
        () => t,
      ),
    ).rejects.toMatchObject({ kode: 'expired' });
  });
});
