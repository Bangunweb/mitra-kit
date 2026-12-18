// INTI — jangan diedit. Pengambil teks dari src/tema/teks.ts: t('masuk.judul', { toko }).
import { TEKS } from '@/tema/teks';

type Isi = Record<string, string | number | null | undefined>;

function cari(jalur: string): unknown {
  let o: unknown = TEKS;
  for (const k of jalur.split('.')) {
    if (o && typeof o === 'object' && k in (o as Record<string, unknown>)) o = (o as Record<string, unknown>)[k];
    else return undefined;
  }
  return o;
}

/** Teks string dengan {kunci} diganti. Jalur tak dikenal → jalur itu sendiri (mudah ketahuan). */
export function t(jalur: string, isi?: Isi): string {
  const v = cari(jalur);
  if (typeof v !== 'string') return jalur;
  if (!isi) return v;
  return v.replace(/\{(\w+)\}/g, (m, k: string) => (isi[k] !== undefined && isi[k] !== null ? String(isi[k]) : m));
}

/** Teks berbentuk daftar/objek (mis. FAQ). */
export function tDaftar<T>(jalur: string): T[] {
  const v = cari(jalur);
  return Array.isArray(v) ? (v as T[]) : [];
}
