/** Alur utama `create-bangunweb-toko` (tanpa I/O terminal langsung, supaya bisa diuji). */
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { API_BAWAAN, GalatCli, type KunciPublik, MitraKitApi, type TokoCli } from './api';
import { BANTUAN, GalatArgumen, type Template, uraiArgumen } from './args';
import { nodeCukup, pesanNodeLama } from './node';
import { deteksiPm, type PengelolaPaket, perintahJalan } from './pm';
import {
  alamatTokoProyek,
  bisaDitanam,
  folderBolehDipakai,
  namaPaket,
  pasangAplikasi,
  salinTemplate,
  sesuaikanPackageJson,
  tulisKonfigurasi,
} from './proyek';
import { VERSI } from './versi';

export const DOKUMENTASI = 'https://bangunweb.github.io/mitra-kit/';
export const PANEL_MITRA = 'https://bangunweb.com/akun/mitra';
/** Halaman panel Saluran → Website sendiri (kunci publik, alamat yang diizinkan). */
export const PANEL_WEBSITE = 'https://mitra.bangunweb.com/website';

export interface Pilihan<T> {
  value: T;
  label: string;
  hint?: string;
}

/** Antarmuka terminal (diimplementasikan @clack/prompts; tes memakai tiruan). `null` = pengguna membatalkan. */
export interface Antarmuka {
  interaktif: boolean;
  /** Tulis teks polos ke stdout (bantuan, versi). */
  cetak(t: string): void;
  intro(t: string): void;
  outro(t: string): void;
  info(t: string): void;
  warn(t: string): void;
  error(t: string): void;
  sukses(t: string): void;
  catatan(isi: string, judul?: string): void;
  text(o: {
    message: string;
    placeholder?: string;
    defaultValue?: string;
    validate?: (v: string) => string | undefined;
  }): Promise<string | null>;
  select<T>(o: { message: string; options: Pilihan<T>[]; initialValue?: T }): Promise<T | null>;
  confirm(o: { message: string; initialValue?: boolean; active?: string; inactive?: string }): Promise<boolean | null>;
  spinner(): { start(m: string): void; stop(m: string): void; error(m: string): void };
}

export interface Lingkungan {
  argv: string[];
  cwd: string;
  env: Record<string, string | undefined>;
  /** `process.versions.node` */
  versiNode: string;
  ui: Antarmuka;
  /** Folder berisi `next/` dan `html/`. */
  folderTemplate: string;
  fetch?: typeof fetch;
  /** Buka URL di browser (abaikan galat). */
  buka(url: string): void;
  /** Jalankan `<pm> install` di folder; `true` = berhasil. */
  pasang(pm: PengelolaPaket, dir: string): Promise<boolean>;
  tidur?: (ms: number) => Promise<void>;
}

const NAMA_TEMPLATE: Record<Template, string> = {
  next: 'Next.js (Vercel/Netlify/VPS)',
  html: 'HTML polos (tanpa build, cPanel/GitHub Pages)',
};

class Batal extends Error {}

function wajib<T>(v: T | null): T {
  if (v === null) throw new Batal();
  return v;
}

const hostDari = (u: string) => {
  try {
    return new URL(u).host;
  } catch {
    return u;
  }
};

/** Pilih toko: --store, satu-satunya, pilihan pengguna, atau (mode --yes) yang pertama sudah dibuka fiturnya. */
async function pilihToko(
  l: Lingkungan,
  daftar: TokoCli[],
  storeArg: number | undefined,
  yes: boolean,
): Promise<TokoCli> {
  if (storeArg !== undefined) {
    const t = daftar.find((x) => x.id === storeArg);
    if (!t) throw new GalatCli(`Toko #${storeArg} tidak ditemukan di akun ini.`, 'not_found', 404);
    return t;
  }
  if (daftar.length === 1) return daftar[0] as TokoCli;
  if (!l.ui.interaktif || yes) return daftar.find((x) => x.headless_enabled) ?? (daftar[0] as TokoCli);
  return wajib(
    await l.ui.select({
      message: 'Pilih toko yang disambungkan',
      options: daftar.map((t) => ({
        value: t,
        label: `${t.name} · ${hostDari(t.api_url)}`,
        hint: [
          t.status && t.status !== 'aktif' ? t.status : '',
          t.headless_enabled ? '' : 'Website sendiri belum dibuka',
        ]
          .filter(Boolean)
          .join(', '),
      })),
      initialValue: daftar.find((x) => x.headless_enabled),
    }),
  );
}

/** Login perangkat → pilih toko → kunci publik. `null` = lanjut mode contoh. */
async function sambungkan(
  l: Lingkungan,
  storeArg: number | undefined,
  yes: boolean,
  bukaBrowser: boolean,
): Promise<KunciPublik | null> {
  const api = new MitraKitApi(l.env.BANGUNWEB_MITRA_KIT_API || API_BAWAAN, l.fetch);
  const m = await api.mulai();
  l.ui.catatan(
    [
      `Buka alamat ini di browser dan setujui permintaan:`,
      '',
      `  ${m.verification_url}`,
      '',
      `Kode perangkat:  ${m.user_code}`,
    ].join('\n'),
    'Masuk ke akun BangunWeb',
  );
  if (bukaBrowser && l.ui.interaktif) l.buka(m.verification_url);
  const sp = l.ui.spinner();
  sp.start('Menunggu persetujuan di browser…');
  let token: string;
  try {
    const r = await api.tungguPersetujuan(m, l.tidur);
    token = r.token;
    sp.stop(`Tersambung${r.akun?.name || r.akun?.email ? ` sebagai ${r.akun.name || r.akun.email}` : ''}.`);
  } catch (e) {
    sp.error('Login belum berhasil.');
    throw e;
  }

  const daftar = await api.daftarToko(token);
  if (daftar.length === 0) {
    l.ui.warn(`Akun ini belum punya toko AI. Buat dulu di ${PANEL_MITRA}\nProyek dibuat dalam mode contoh.`);
    return null;
  }
  const toko = await pilihToko(l, daftar, storeArg, yes);
  l.ui.info(`Toko: ${toko.name} (${hostDari(toko.api_url)})`);
  const belumDibuka = 'Fitur Website sendiri belum dibuka untuk toko ini. Proyek dibuat dalam mode contoh.';
  if (!toko.headless_enabled) {
    l.ui.warn(belumDibuka);
    return null;
  }
  try {
    return { ...(await api.kunciPublik(token, toko.id)), name: toko.name };
  } catch (e) {
    if (e instanceof GalatCli && e.status === 403) {
      l.ui.warn(e.kode === 'api_disabled' ? belumDibuka : `${e.message}\nProyek dibuat dalam mode contoh.`);
      return null;
    }
    throw e;
  }
}

/** Alamat website yang dimuat aplikasi (Next.js dan website lain). Kosong = diisi nanti di aplikasi.json. */
async function alamatWebsite(l: Lingkungan, tanya: boolean): Promise<string> {
  const CONTOH = 'https://alamat-website-anda.com';
  if (!tanya) return CONTOH;
  const v = wajib(
    await l.ui.text({
      message: 'Alamat website Anda yang sudah online (kosongkan bila belum ada)',
      placeholder: 'https://tokosaya.com',
      validate: (x) =>
        !x.trim() || /^https:\/\/[^\s/]+\.[^\s]+$/.test(x.trim()) ? undefined : 'Harus diawali https://',
    }),
  );
  return v.trim() || CONTOH;
}

const LANGKAH_APLIKASI = [
  'Folder aplikasi/ siap. Isi aplikasi/aplikasi.json (nama, ID, versi, ikon), lalu pilih:',
  '  - tanpa memasang apa pun: unggah proyek ke GitHub, buka Actions > Aplikasi > Run workflow',
  '  - di komputer ini: cd aplikasi, npm ci, npm run cek, npm run android / npm run desktop',
  `Panduan: ${DOKUMENTASI}pemula/aplikasi`,
].join('\n');

/** `tambah-aplikasi [folder]`: pasang folder aplikasi/ ke website yang sudah ada. */
async function tambahAplikasi(l: Lingkungan, folder: string, tanya: boolean): Promise<number> {
  const dir = resolve(l.cwd, folder);
  if (!existsSync(dir)) {
    l.ui.error(`Folder "${folder}" tidak ada.`);
    return 1;
  }
  if (existsSync(join(dir, 'aplikasi'))) {
    l.ui.error('Folder "aplikasi" sudah ada di proyek ini. Hapus atau ganti namanya dulu bila ingin memasang ulang.');
    return 1;
  }
  const isi = bisaDitanam(dir) ? 'bawaan' : await alamatWebsite(l, tanya);
  const nama = tanya
    ? wajib(await l.ui.text({ message: 'Nama aplikasi', placeholder: 'Toko Saya', defaultValue: 'Toko Saya' }))
    : null;
  pasangAplikasi(join(l.folderTemplate, 'aplikasi'), dir, { nama, alamatToko: alamatTokoProyek(dir), isi });
  l.ui.catatan(LANGKAH_APLIKASI, 'Aplikasi Android & desktop');
  l.ui.outro('Selesai.');
  return 0;
}

/** Jalankan CLI; hasil = kode keluar. */
export async function jalankan(l: Lingkungan): Promise<number> {
  const { ui } = l;
  let a: ReturnType<typeof uraiArgumen>;
  try {
    a = uraiArgumen(l.argv);
  } catch (e) {
    if (e instanceof GalatArgumen) {
      ui.error(e.message);
      ui.info(BANTUAN);
      return 1;
    }
    throw e;
  }
  if (a.help) {
    ui.cetak(BANTUAN);
    return 0;
  }
  if (a.version) {
    ui.cetak(VERSI);
    return 0;
  }

  ui.intro(`create-bangunweb-toko ${VERSI}`);
  // Cadangan: index.ts sudah menolak Node lama sebelum @clack/prompts dimuat; di sini untuk lingkungan uji/tiruan.
  if (!nodeCukup(l.versiNode)) {
    ui.error(pesanNodeLama(l.versiNode));
    return 1;
  }
  const tanya = ui.interaktif && !a.yes;

  try {
    if (a.tambahAplikasi) return await tambahAplikasi(l, a.folder ?? '.', tanya);

    // 1. Folder
    let folder = a.folder;
    if (folder === undefined) {
      folder = tanya
        ? wajib(
            await ui.text({
              message: 'Nama folder proyek',
              placeholder: 'toko-saya',
              defaultValue: 'toko-saya',
              validate: (v) => {
                const f = (v || 'toko-saya').trim();
                return folderBolehDipakai(resolve(l.cwd, f)) ? undefined : `Folder "${f}" sudah ada dan tidak kosong.`;
              },
            }),
          ).trim() || 'toko-saya'
        : 'toko-saya';
    }
    const dir = resolve(l.cwd, folder);
    if (!folderBolehDipakai(dir)) {
      ui.error(`Folder "${folder}" sudah ada dan tidak kosong. Pilih nama lain.`);
      return 1;
    }

    // 2. Template
    const template: Template =
      a.template ??
      (tanya
        ? wajib(
            await ui.select<Template>({
              message: 'Pilih jenis website',
              options: [
                { value: 'next', label: NAMA_TEMPLATE.next, hint: 'disarankan' },
                { value: 'html', label: NAMA_TEMPLATE.html },
              ],
              initialValue: 'next',
            }),
          )
        : 'next');
    const sumber = join(l.folderTemplate, template);
    if (!existsSync(sumber)) {
      ui.error(
        `Template "${template}" tidak ada di paket ini (instalasi rusak). Coba: npx create-bangunweb-toko@latest`,
      );
      return 1;
    }

    // 3. Sambungkan ke toko
    let sambung = a.login;
    if (sambung && !ui.interaktif && a.store === undefined) {
      ui.info(
        'Terminal tidak interaktif: proyek dibuat dalam mode contoh (jalankan di terminal biasa untuk menyambungkan).',
      );
      sambung = false;
    } else if (sambung && tanya) {
      sambung = wajib(
        await ui.confirm({
          message: 'Sambungkan ke toko Anda sekarang?',
          active: 'Ya',
          inactive: 'Nanti',
          initialValue: true,
        }),
      );
    }
    let kunci: KunciPublik | null = null;
    if (sambung) {
      try {
        kunci = await sambungkan(l, a.store, a.yes, a.open);
      } catch (e) {
        if (e instanceof GalatCli) {
          ui.error(e.message);
          if (e.jaringan || e.kode === 'expired' || e.kode === 'denied') {
            ui.info('Tip: jalankan dengan --no-login untuk membuat proyek dalam mode contoh, lalu isi kunci nanti.');
          }
          return 1;
        }
        throw e;
      }
    }

    // 4. Salin template + konfigurasi
    salinTemplate(sumber, dir);
    sesuaikanPackageJson(dir, namaPaket(folder), VERSI);
    const berkasKonfig = tulisKonfigurasi(template, dir, kunci?.api_url ?? '', kunci?.publishable_key ?? '');
    ui.sukses(`Proyek dibuat di ${dir}`);
    ui.info(
      kunci
        ? `${relative(dir, berkasKonfig)} terisi (alamat ${hostDari(kunci.api_url)} + kunci publik).`
        : `${relative(dir, berkasKonfig)} dikosongkan: website berjalan dalam mode contoh.`,
    );

    // Aplikasi Android + desktop (opsional)
    const denganAplikasi =
      a.aplikasi ||
      (tanya &&
        wajib(
          await ui.confirm({
            message: 'Siapkan juga aplikasi Android & desktop?',
            active: 'Ya',
            inactive: 'Nanti',
            initialValue: false,
          }),
        ));
    if (denganAplikasi)
      pasangAplikasi(join(l.folderTemplate, 'aplikasi'), dir, {
        nama: kunci?.name,
        alamatToko: kunci?.api_url,
        isi: template === 'html' ? 'bawaan' : 'https://alamat-website-anda.com',
      });

    // 5. Pasang dependensi (Next)
    const pm = deteksiPm(l.env.npm_config_user_agent);
    let terpasang = template === 'html';
    if (template === 'next') {
      const mau = a.yes
        ? true
        : ui.interaktif
          ? wajib(await ui.confirm({ message: `Pasang dependensi sekarang (${pm} install)?`, initialValue: true }))
          : false;
      if (mau) {
        const sp = ui.spinner();
        sp.start(`Memasang dependensi dengan ${pm}…`);
        terpasang = await l.pasang(pm, dir);
        if (terpasang) sp.stop('Dependensi terpasang.');
        else sp.error(`Pemasangan gagal. Jalankan "${pm} install" sendiri di folder proyek.`);
      }
    }

    // 6. Langkah berikut
    const rel = relative(l.cwd, dir) || '.';
    const cd = /\s/.test(rel) ? `cd "${rel}"` : `cd ${rel}`;
    const langkah = [cd];
    if (!terpasang) langkah.push(`${pm} install`);
    langkah.push(template === 'next' ? perintahJalan(pm, 'dev') : 'npx serve -l 4173 .');
    const baris = [
      ...langkah.map((x) => `  ${x}`),
      '',
      template === 'next' ? 'Lalu buka http://localhost:3000' : 'Lalu buka http://localhost:4173',
      'Alamat localhost sudah otomatis diizinkan untuk pengembangan.',
    ];
    if (kunci) {
      baris.push(`Sesudah online, daftarkan alamat website di panel:\n  ${kunci.panel_url ?? PANEL_WEBSITE}`);
    } else {
      baris.push(
        template === 'next'
          ? 'Untuk menyambungkan nanti: isi NEXT_PUBLIC_TOKO_API_URL dan NEXT_PUBLIC_TOKO_KEY di .env.local'
          : 'Untuk menyambungkan nanti: isi apiUrl dan publishableKey di config.js',
        `(ambil dari panel mitra: Saluran > Website sendiri, ${PANEL_WEBSITE})`,
      );
    }
    ui.catatan(baris.join('\n'), 'Langkah berikut');
    if (denganAplikasi) ui.catatan(LANGKAH_APLIKASI, 'Aplikasi Android & desktop');
    ui.outro(`Dokumentasi: ${DOKUMENTASI}`);
    return 0;
  } catch (e) {
    if (e instanceof Batal) {
      ui.error('Dibatalkan.');
      return 1;
    }
    throw e;
  }
}
