import type { StorageAdapter } from './types';

/** Penyimpanan di memori (bawaan di server / SSR, atau bila localStorage diblokir). */
export function memoryStorage(): StorageAdapter {
  const isi = new Map<string, string>();
  return {
    get: (k) => (isi.has(k) ? (isi.get(k) as string) : null),
    set: (k, v) => {
      isi.set(k, v);
    },
    remove: (k) => {
      isi.delete(k);
    },
  };
}

/** Ambil `window.localStorage`/`sessionStorage` dengan aman (bisa melempar di mode privat / iframe sandbox). */
export function webStorage(jenis: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const s = window[jenis];
    if (!s) return null;
    const uji = '__bwtoko_uji__';
    s.setItem(uji, '1');
    s.removeItem(uji);
    return s;
  } catch {
    return null;
  }
}

/** Bungkus Web Storage menjadi StorageAdapter; galat kuota/akses diabaikan (sesi tetap di memori). */
export function dariWebStorage(s: Storage): StorageAdapter {
  return {
    get: (k) => {
      try {
        return s.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        s.setItem(k, v);
      } catch {
        /* kuota penuh / diblokir: abaikan */
      }
    },
    remove: (k) => {
      try {
        s.removeItem(k);
      } catch {
        /* abaikan */
      }
    },
  };
}

export interface StorageTerpilih {
  adapter: StorageAdapter;
  /** `true` bila adapter = localStorage bawaan (event `storage` antartab bisa dipakai). */
  lokal: boolean;
}

/** Pilih penyimpanan sesi sesuai opsi; bawaan 'local' di browser, 'memory' di server. */
export function pilihStorage(opsi: 'local' | 'session' | 'memory' | StorageAdapter | undefined): StorageTerpilih {
  if (opsi && typeof opsi === 'object') return { adapter: opsi, lokal: false };
  const mau = opsi ?? (typeof window !== 'undefined' ? 'local' : 'memory');
  if (mau === 'local') {
    const s = webStorage('localStorage');
    if (s) return { adapter: dariWebStorage(s), lokal: true };
  } else if (mau === 'session') {
    const s = webStorage('sessionStorage');
    if (s) return { adapter: dariWebStorage(s), lokal: false };
  }
  return { adapter: memoryStorage(), lokal: false };
}
