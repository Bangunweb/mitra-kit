export type Template = 'next' | 'html';

export interface Argumen {
  folder?: string;
  template?: Template;
  store?: number;
  login: boolean;
  yes: boolean;
  help: boolean;
  version: boolean;
  open: boolean;
  /** Pasang folder aplikasi/ (Android + desktop). */
  aplikasi: boolean;
  /** `tambah-aplikasi`: hanya pasang folder aplikasi/ ke proyek yang sudah ada. */
  tambahAplikasi: boolean;
}

export class GalatArgumen extends Error {}

/** Urai argumen baris perintah (tanpa dependensi). */
export function uraiArgumen(argv: string[]): Argumen {
  const a: Argumen = {
    login: true,
    yes: false,
    help: false,
    version: false,
    open: true,
    aplikasi: false,
    tambahAplikasi: false,
  };
  if (argv[0] === 'tambah-aplikasi') {
    a.tambahAplikasi = true;
    a.aplikasi = true;
    argv = argv.slice(1);
  }
  const nilai = (i: number, nama: string): string => {
    const v = argv[i];
    if (v === undefined || v.startsWith('-')) throw new GalatArgumen(`Opsi ${nama} perlu nilai.`);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    const [kunci, sisip] =
      arg.startsWith('--') && arg.includes('=')
        ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)]
        : [arg, undefined];
    const ambil = (nama: string) => (sisip !== undefined ? sisip : nilai(++i, nama));
    switch (kunci) {
      case '--template':
      case '-t': {
        const t = ambil('--template');
        if (t !== 'next' && t !== 'html') throw new GalatArgumen('Template harus "next" atau "html".');
        a.template = t;
        break;
      }
      case '--store':
      case '-s': {
        const s = Number(ambil('--store'));
        if (!Number.isInteger(s) || s <= 0) throw new GalatArgumen('--store harus nomor toko (angka).');
        a.store = s;
        break;
      }
      case '--no-login':
        a.login = false;
        break;
      case '--aplikasi':
        a.aplikasi = true;
        break;
      case '--no-open':
        a.open = false;
        break;
      case '--yes':
      case '-y':
        a.yes = true;
        break;
      case '--help':
      case '-h':
        a.help = true;
        break;
      case '--version':
      case '-v':
        a.version = true;
        break;
      default:
        if (kunci.startsWith('-')) throw new GalatArgumen(`Opsi tidak dikenal: ${kunci}`);
        if (a.folder !== undefined) throw new GalatArgumen(`Terlalu banyak argumen: ${kunci}`);
        a.folder = kunci;
    }
  }
  return a;
}

export const BANTUAN = `Pemakaian:
  npx create-bangunweb-toko@latest [folder] [opsi]
  npx create-bangunweb-toko@latest tambah-aplikasi [folder]   Tambah aplikasi Android + desktop ke website yang sudah ada

Opsi:
  -t, --template <next|html>  Next.js (Vercel/Netlify/VPS) atau HTML polos (tanpa build)
  -s, --store <id>            Nomor toko yang disambungkan (lewati pilihan)
      --no-login              Jangan sambungkan sekarang (proyek berjalan dalam mode contoh)
  -y, --yes                   Pakai jawaban bawaan untuk semua pertanyaan
      --aplikasi              Sekalian siapkan folder aplikasi Android + desktop
      --no-open               Jangan buka browser otomatis saat login
  -h, --help                  Tampilkan bantuan ini
  -v, --version               Tampilkan versi

Dokumentasi: https://bangunweb.github.io/mitra-kit/`;
