import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GalatArgumen, uraiArgumen } from '../src/args';
import { deteksiPm, perintahJalan } from '../src/pm';
import {
  alamatTokoProyek,
  folderBolehDipakai,
  idAplikasi,
  namaPaket,
  salinTemplate,
  sesuaikanPackageJson,
  tulisConfigHtml,
  tulisEnvNext,
} from '../src/proyek';
import { templateTiruan, tmp } from './bantu';

describe('argumen', () => {
  it('bawaan', () => {
    expect(uraiArgumen([])).toEqual({
      login: true,
      yes: false,
      help: false,
      version: false,
      open: true,
      aplikasi: false,
      tambahAplikasi: false,
    });
    expect(uraiArgumen(['tambah-aplikasi', 'web'])).toMatchObject({ tambahAplikasi: true, folder: 'web' });
    expect(uraiArgumen(['x', '--aplikasi'])).toMatchObject({ aplikasi: true, tambahAplikasi: false });
  });
  it('lengkap, termasuk bentuk --opsi=nilai', () => {
    expect(uraiArgumen(['toko-ku', '--template', 'html', '--store=6', '--no-login', '-y', '--no-open'])).toMatchObject({
      folder: 'toko-ku',
      template: 'html',
      store: 6,
      login: false,
      yes: true,
      open: false,
    });
    expect(uraiArgumen(['-t', 'next', '-s', '12'])).toMatchObject({ template: 'next', store: 12 });
  });
  it('galat jelas', () => {
    expect(() => uraiArgumen(['--template', 'vue'])).toThrow(GalatArgumen);
    expect(() => uraiArgumen(['--store', 'abc'])).toThrow(/nomor toko/);
    expect(() => uraiArgumen(['--template'])).toThrow(/perlu nilai/);
    expect(() => uraiArgumen(['--apa'])).toThrow(/tidak dikenal/);
    expect(() => uraiArgumen(['a', 'b'])).toThrow(/Terlalu banyak/);
  });
});

describe('pengelola paket', () => {
  it.each([
    ['pnpm/9.15.9 npm/? node/v22.12.0 linux x64', 'pnpm'],
    ['yarn/4.5.0 npm/? node/v22', 'yarn'],
    ['bun/1.2.0 npm/? node/v22', 'bun'],
    ['npm/10.9.0 node/v22.12.0', 'npm'],
    [undefined, 'npm'],
  ])('%s → %s', (ua, pm) => {
    expect(deteksiPm(ua)).toBe(pm);
  });
  it('perintah dev', () => {
    expect(perintahJalan('npm', 'dev')).toBe('npm run dev');
    expect(perintahJalan('pnpm', 'dev')).toBe('pnpm dev');
    expect(perintahJalan('yarn', 'dev')).toBe('yarn dev');
    expect(perintahJalan('bun', 'dev')).toBe('bun run dev');
  });
});

describe('proyek', () => {
  it('folderBolehDipakai', () => {
    const d = tmp();
    expect(folderBolehDipakai(join(d, 'baru'))).toBe(true);
    mkdirSync(join(d, 'kosong', '.git'), { recursive: true });
    expect(folderBolehDipakai(join(d, 'kosong'))).toBe(true);
    mkdirSync(join(d, 'isi'));
    writeFileSync(join(d, 'isi', 'a.txt'), 'x');
    expect(folderBolehDipakai(join(d, 'isi'))).toBe(false);
    expect(folderBolehDipakai(join(d, 'isi', 'a.txt'))).toBe(false);
  });

  it('idAplikasi: sah untuk Android dan desktop', () => {
    expect(idAplikasi('https://sumberai.web.id')).toBe('id.web.sumberai');
    expect(idAplikasi('https://www.k40-service.com/')).toBe('com.k40service');
    expect(idAplikasi('https://9router.my.id')).toBe('id.my.t9router');
    expect(idAplikasi('https://app.toko.id')).toBe('id.toko.app.toko');
    expect(idAplikasi('bukan alamat')).toBeNull();
  });

  it('alamatTokoProyek: config.js bawaan CLI, dari ZIP panel (JSON), dan mode contoh', () => {
    const d = tmp();
    const isi = (x: string) => writeFileSync(join(d, 'config.js'), x);
    isi("/* apiUrl: 'https://komentar.id' */ window.TOKO_CONFIG = { apiUrl: 'https://a.id', publishableKey: '' };");
    expect(alamatTokoProyek(d)).toBe('https://a.id');
    isi('window.TOKO_CONFIG = {\n    "apiUrl": "https://b.web.id",\n    "publishableKey": "pk_live_x"\n};');
    expect(alamatTokoProyek(d)).toBe('https://b.web.id');
    isi("window.TOKO_CONFIG = { apiUrl: '', publishableKey: '' };");
    expect(alamatTokoProyek(d)).toBeNull();
  });

  it('namaPaket', () => {
    expect(namaPaket('/x/Toko Saya!')).toBe('toko-saya');
    expect(namaPaket('.rahasia')).toBe('rahasia');
    expect(namaPaket('___')).toBe('toko-saya');
  });

  it('salinTemplate: lewati node_modules/.next/.env.local, _gitignore → .gitignore', () => {
    const t = templateTiruan();
    const d = join(tmp(), 'proyek');
    salinTemplate(join(t, 'next'), d);
    expect(existsSync(join(d, 'src', 'inti', 'toko.ts'))).toBe(true);
    expect(existsSync(join(d, '.gitignore'))).toBe(true);
    expect(existsSync(join(d, '_gitignore'))).toBe(false);
    expect(existsSync(join(d, '.env.example'))).toBe(true);
    expect(existsSync(join(d, '.env.local'))).toBe(false);
    expect(existsSync(join(d, 'node_modules'))).toBe(false);
    expect(existsSync(join(d, '.next'))).toBe(false);
  });

  it('sesuaikanPackageJson: nama + workspace → ^versi', () => {
    const t = templateTiruan();
    const d = join(tmp(), 'p');
    salinTemplate(join(t, 'next'), d);
    sesuaikanPackageJson(d, 'toko-ku', '1.2.3');
    const pkg = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'));
    expect(pkg).toMatchObject({ name: 'toko-ku', private: true, version: '0.1.0' });
    expect(pkg.dependencies).toEqual({ '@bangunweb/toko': '^1.2.3', next: '^16.0.0' });
  });

  it('tulisEnvNext', () => {
    const d = tmp();
    tulisEnvNext(d, 'https://sumberai.web.id', 'pk_live_abc\n');
    const isi = readFileSync(join(d, '.env.local'), 'utf8');
    expect(isi).toContain('NEXT_PUBLIC_TOKO_API_URL=https://sumberai.web.id\n');
    expect(isi).toContain('NEXT_PUBLIC_TOKO_KEY=pk_live_abc\n');
  });

  it('tulisConfigHtml: ganti nilai, komentar template dipertahankan', () => {
    const t = templateTiruan();
    const d = join(tmp(), 'h');
    salinTemplate(join(t, 'html'), d);
    tulisConfigHtml(d, 'https://sumberai.web.id', "pk_live_a'b");
    const isi = readFileSync(join(d, 'config.js'), 'utf8');
    expect(isi).toContain('// Isi dari panel mitra.');
    expect(isi).toContain("apiUrl: 'https://sumberai.web.id'");
    expect(isi).toContain("publishableKey: 'pk_live_a\\'b', // pk_live_…");
    // tetap JS yang sah
    const w: { TOKO_CONFIG?: { apiUrl: string; publishableKey: string } } = {};
    new Function('window', isi)(w);
    expect(w.TOKO_CONFIG).toEqual({ apiUrl: 'https://sumberai.web.id', publishableKey: "pk_live_a'b" });
  });

  it('tulisConfigHtml: tanpa config.js → berkas baru yang sah', () => {
    const d = tmp();
    tulisConfigHtml(d, '', '');
    const w: { TOKO_CONFIG?: unknown } = {};
    new Function('window', readFileSync(join(d, 'config.js'), 'utf8'))(w);
    expect(w.TOKO_CONFIG).toEqual({ apiUrl: '', publishableKey: '' });
  });
});
