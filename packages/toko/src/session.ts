import { isTokoError, TokoError } from './errors';
import type { Customer, SessionInfo, SessionResponse, StorageAdapter } from './types';
import { tidur } from './util';

/** Isi penyimpanan (satu kunci JSON). Token hanya hidup di sini dan di memori. */
export interface SesiTersimpan {
  access: string;
  refresh: string;
  /** Kedaluwarsa token akses (ms epoch). */
  expiresAt: number;
  customer: Customer;
}

/** Perbarui token bila sisa umur akses kurang dari ini. */
export const JEDA_SEGAR_MS = 60_000;

type Pendengar = (s: SessionInfo | null) => void;

interface KunciWeb {
  request<T>(name: string, cb: () => Promise<T>): Promise<T>;
}

/** Validasi bentuk data dari penyimpanan (bisa rusak / diubah manual). */
export function uraiSesi(teks: string | null): SesiTersimpan | null {
  if (!teks) return null;
  try {
    const o = JSON.parse(teks) as Partial<SesiTersimpan>;
    if (
      o &&
      typeof o.access === 'string' &&
      typeof o.refresh === 'string' &&
      typeof o.expiresAt === 'number' &&
      o.customer &&
      typeof o.customer === 'object'
    ) {
      return o as SesiTersimpan;
    }
  } catch {
    /* rusak → anggap tidak ada */
  }
  return null;
}

export function dariJawaban(s: SessionResponse, now = Date.now()): SesiTersimpan {
  return {
    access: s.access_token,
    refresh: s.refresh_token,
    expiresAt: now + Math.max(0, s.expires_in) * 1000,
    customer: s.customer,
  };
}

/**
 * Pengelola sesi pelanggan: cache memori + penyimpanan, refresh single-flight per instance dan antartab
 * (Web Locks bila ada), sinkron antartab lewat event `storage`.
 */
export class Sesi {
  private cache: SesiTersimpan | null = null;
  private readonly muat: Promise<void>;
  private sedangSegar: Promise<SesiTersimpan | null> | null = null;
  private readonly pendengar = new Set<Pendengar>();

  constructor(
    private readonly storage: StorageAdapter,
    readonly kunci: string,
    /** Tukar refresh token → sesi baru (POST /auth/refresh). */
    private readonly segarkanKeServer: (refreshToken: string) => Promise<SessionResponse>,
    private readonly locks: KunciWeb | null,
    pantauStorageLokal: boolean,
  ) {
    this.muat = (async () => {
      try {
        // Jangan timpa sesi yang sudah diisi (mis. login selesai sebelum storage async selesai dimuat).
        const s = uraiSesi(await this.storage.get(this.kunci));
        if (!this.cache) this.cache = s;
      } catch {
        /* storage gagal dibaca → tanpa sesi */
      }
    })();
    if (pantauStorageLokal && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', (e: StorageEvent) => {
        if (e.key !== this.kunci && e.key !== null) return;
        const baru = e.key === null ? null : uraiSesi(e.newValue);
        const lama = this.cache;
        this.cache = baru;
        if (lama?.access !== baru?.access || JSON.stringify(lama?.customer) !== JSON.stringify(baru?.customer)) {
          this.kabari();
        }
      });
    }
  }

  /** Tunggu sesi tersimpan selesai dimuat. */
  async siap(): Promise<SessionInfo | null> {
    await this.muat;
    return this.info();
  }

  info(): SessionInfo | null {
    return this.cache ? { customer: this.cache.customer, expiresAt: this.cache.expiresAt } : null;
  }

  dengar(cb: Pendengar): () => void {
    this.pendengar.add(cb);
    return () => {
      this.pendengar.delete(cb);
    };
  }

  private kabari(): void {
    const s = this.info();
    for (const cb of [...this.pendengar]) {
      try {
        cb(s);
      } catch {
        /* galat pendengar tidak boleh memutus SDK */
      }
    }
  }

  private async tulis(s: SesiTersimpan | null): Promise<void> {
    this.cache = s;
    try {
      if (s) await this.storage.set(this.kunci, JSON.stringify(s));
      else await this.storage.remove(this.kunci);
    } catch {
      /* gagal menyimpan: sesi tetap berlaku di memori tab ini */
    }
  }

  /** Simpan sesi baru dari jawaban /auth/*. */
  async pasang(j: SessionResponse): Promise<Customer> {
    await this.muat;
    await this.tulis(dariJawaban(j));
    this.kabari();
    return j.customer;
  }

  /** Perbarui data pelanggan dalam sesi (sesudah /me, verifikasi, dll.). */
  async perbaruiPelanggan(c: Customer): Promise<void> {
    await this.muat;
    if (!this.cache) return;
    await this.tulis({ ...this.cache, customer: c });
    this.kabari();
  }

  /** Hapus sesi lokal (tanpa jaringan). */
  async hapus(): Promise<void> {
    await this.muat;
    const ada = this.cache !== null;
    await this.tulis(null);
    if (ada) this.kabari();
  }

  /** Sesi untuk dipakai request: muat, perbarui bila hampir kedaluwarsa. `null` = belum masuk. */
  async untukRequest(): Promise<SesiTersimpan | null> {
    await this.muat;
    const s = this.cache;
    if (!s) return null;
    if (s.expiresAt - JEDA_SEGAR_MS > Date.now()) return s;
    try {
      return await this.segarkan(s.access);
    } catch (e) {
      // Gangguan jaringan saat refresh: coba pakai token lama selama belum benar-benar kedaluwarsa.
      if (isTokoError(e) && (e.code === 'network_error' || e.code === 'timeout') && s.expiresAt > Date.now()) return s;
      throw e;
    }
  }

  /**
   * Perbarui token. Single-flight per instance; antartab memakai Web Locks. `tokenBasi` = token akses yang
   * diketahui basi: bila penyimpanan sudah berisi token lain yang masih segar (tab lain sudah memperbarui), pakai itu.
   * Hasil `null` = sesi berakhir (sudah dihapus + pendengar dikabari).
   */
  segarkan(tokenBasi: string): Promise<SesiTersimpan | null> {
    if (!this.sedangSegar) {
      const kerja = () => this.segarkanSekali(tokenBasi);
      const p = this.locks ? this.locks.request(`${this.kunci}:refresh`, kerja) : kerja();
      this.sedangSegar = p.finally(() => {
        this.sedangSegar = null;
      });
    }
    return this.sedangSegar;
  }

  private async bacaUlang(): Promise<SesiTersimpan | null> {
    try {
      return uraiSesi(await this.storage.get(this.kunci));
    } catch {
      return this.cache;
    }
  }

  /** Pakai sesi dari penyimpanan bila sudah diganti tab lain dan masih segar. */
  private async adopsi(s: SesiTersimpan): Promise<SesiTersimpan> {
    const berubah = this.cache?.access !== s.access;
    this.cache = s;
    if (berubah) this.kabari();
    return s;
  }

  private async segarkanSekali(tokenBasi: string): Promise<SesiTersimpan | null> {
    let cur = await this.bacaUlang();
    if (!cur) {
      await this.hapus();
      return null;
    }
    if (cur.access !== tokenBasi && cur.expiresAt - JEDA_SEGAR_MS > Date.now()) return this.adopsi(cur);

    for (let coba = 0; coba < 2; coba++) {
      try {
        const j = await this.segarkanKeServer(cur.refresh);
        const baru = dariJawaban(j);
        await this.tulis(baru);
        this.kabari();
        return baru;
      } catch (e) {
        if (!isTokoError(e)) throw e;
        if (e.code === 'session_rotated' && coba === 0) {
          // Tab lain baru saja merotasi refresh token (browser tanpa Web Locks). Beri waktu tab itu menulis,
          // baca ulang penyimpanan; bila ada token baru pakai itu, bila refresh-nya berbeda ulangi SEKALI.
          await tidur(250);
          const lagi = await this.bacaUlang();
          if (lagi && lagi.refresh !== cur.refresh) {
            if (lagi.expiresAt - JEDA_SEGAR_MS > Date.now()) return this.adopsi(lagi);
            cur = lagi;
            continue;
          }
          await this.hapus();
          return null;
        }
        if (e.status === 401 || e.status === 400 || e.code === 'session_rotated') {
          await this.hapus();
          return null;
        }
        throw e; // jaringan / 5xx: sesi dipertahankan
      }
    }
    await this.hapus();
    return null;
  }
}

/** Galat standar saat endpoint pelanggan dipanggil tanpa sesi. */
export function galatBelumMasuk(): TokoError {
  return new TokoError('unauthorized', 'Silakan masuk terlebih dahulu.', { status: 401 });
}

/** Ambil `navigator.locks` bila tersedia. */
export function webLocks(): KunciWeb | null {
  const n = (globalThis as { navigator?: { locks?: KunciWeb } }).navigator;
  return n?.locks && typeof n.locks.request === 'function' ? n.locks : null;
}
