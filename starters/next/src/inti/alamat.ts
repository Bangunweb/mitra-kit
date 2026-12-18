// INTI — jangan diedit. Alamat aman: ?ke= hanya jalur di situs ini (cegah open redirect), URL luar hanya http(s)/mailto/tg.

/** 'dasbor/kunci' atau '/dasbor/kunci' → '/dasbor/kunci'; URL/skema lain → cadangan. */
export function jalurAman(ke: string | null | undefined, cadangan = '/dasbor'): string {
  if (!ke) return cadangan;
  if (/^[a-z][a-z0-9+.-]*:/i.test(ke) || ke.startsWith('//') || ke.includes('\\')) return cadangan;
  return ke.startsWith('/') ? ke : `/${ke}`;
}

export function urlAman(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const x = new URL(u);
    return ['https:', 'http:', 'mailto:', 'tg:'].includes(x.protocol) ? x.href : null;
  } catch {
    return null;
  }
}

/** Warna merek sah (#rrggbb) + warna teks kontras di atasnya. */
export function warnaMerek(warna?: string | null): { merek: string; teks: string } | null {
  if (!warna || !/^#[0-9a-f]{6}$/i.test(warna)) return null;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(warna.slice(i, i + 2), 16) / 255);
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return { merek: warna, teks: L > 0.45 ? '#0e1726' : '#ffffff' };
}

/** Bot Telegram toko → tautan t.me (username divalidasi). */
export function tautanBot(nama?: string | null): string | null {
  return nama && /^[A-Za-z0-9_]{3,64}$/.test(nama) ? `https://t.me/${nama}` : null;
}
