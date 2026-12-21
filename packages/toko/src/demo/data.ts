import type { Model, Package, Store } from '../types';
import { rupiah } from '../util';

/** Alamat palsu mode contoh (`.invalid` tidak pernah bisa di-resolve, jadi tak ada request keluar). */
export const DEMO_API_URL = 'https://toko-contoh.invalid';
export const DEMO_AI_BASE = `${DEMO_API_URL}/v1`;

/** Kode verifikasi email di mode contoh. */
export const DEMO_KODE_VERIFIKASI = '123456';
/** Isi QR palsu (bukan QRIS sungguhan). */
export const DEMO_QRIS = 'CONTOH-BUKAN-QRIS';
/** Pesanan contoh otomatis lunas sesudah selang ini. */
export const DEMO_LUNAS_MS = 15_000;
/** Biaya QRIS contoh (persen). */
export const DEMO_BIAYA_PERSEN = 0.7;
/** Nilai saldo: 1 Rupiah = 10 token (hanya contoh). */
export const TOKEN_PER_RUPIAH = 10;

export const demoStore: Store = {
  name: 'Toko Contoh',
  tagline: 'Akses AI terbaik, bayar sesuai pemakaian.',
  description: 'Ini data contoh. Isi kunci publik toko Anda untuk menampilkan data toko sungguhan.',
  logo_url: null,
  color: '#1f4fd8',
  currency: 'IDR',
  ai_base_url: DEMO_AI_BASE,
  site_url: null,
  contact: {
    email: 'halo@contoh.invalid',
    whatsapp_url: null,
    telegram_url: null,
    telegram_bot: null,
  },
  features: { google_login: true, custom_amount: true, coupons: true, referral: true },
  balance_unit: 'rupiah',
  payment_fee_percent: DEMO_BIAYA_PERSEN,
};

export function biaya(harga: number): number {
  return Math.ceil((harga * DEMO_BIAYA_PERSEN) / 100);
}

function paket(slug: string, name: string, price: number, bonusPersen: number, badge: string | null): Package {
  const fee = biaya(price);
  const nilai = Math.round(price * (1 + bonusPersen / 100));
  const tokens = nilai * TOKEN_PER_RUPIAH;
  return {
    slug,
    name,
    badge,
    price,
    fee,
    total: price + fee,
    tokens,
    bonus_tokens: tokens - price * TOKEN_PER_RUPIAH,
    balance_value: nilai,
    display_value: rupiah(nilai),
  };
}

export const demoPackages: Package[] = [
  paket('coba-10', 'Paket Coba', 10_000, 0, null),
  paket('hemat-50', 'Paket Hemat', 50_000, 10, 'Populer'),
  paket('pro-100', 'Paket Pro', 100_000, 15, null),
  paket('bisnis-250', 'Paket Bisnis', 250_000, 20, 'Paling hemat'),
];

export const demoCustomAmount = { min: 5_000, max: 5_000_000, step: 1_000 };

/** Kupon contoh: potongan 10% untuk semua paket. */
export const DEMO_KUPON = 'HEMAT10';

/** Model media (musik, suara, video): harga per satuan `price` + `unit_label`, tanpa harga per token. */
export const demoModels: Model[] = [
  {
    id: 'deepseek-v4-flash',
    name: 'DeepSeek V4 Flash',
    family: 'deepseek',
    kind: 'text',
    input_per_million: 2_000,
    output_per_million: 8_000,
    context: 128_000,
    requires_purchase: false,
  },
  {
    id: 'qwen3-max',
    name: 'Qwen3 Max',
    family: 'qwen',
    kind: 'text',
    input_per_million: 9_000,
    output_per_million: 36_000,
    context: 256_000,
    requires_purchase: false,
  },
  {
    id: 'gpt-5-mini',
    name: 'GPT-5 mini',
    family: 'openai',
    kind: 'text',
    input_per_million: 4_500,
    output_per_million: 36_000,
    context: 400_000,
    requires_purchase: false,
  },
  {
    id: 'claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6',
    family: 'anthropic',
    kind: 'text',
    input_per_million: 54_000,
    output_per_million: 270_000,
    context: 200_000,
    requires_purchase: true,
  },
  {
    id: 'gemini-3-flash-image',
    name: 'Gemini 3 Flash Image',
    family: 'google',
    kind: 'image',
    input_per_million: 5_000,
    output_per_million: 540_000,
    context: 32_000,
    requires_purchase: false,
  },
  {
    id: 'suno-v5',
    name: 'Suno v5',
    kind: 'audio',
    category: 'music',
    price: 6_500,
    unit: 'permintaan',
    unit_label: 'per permintaan',
    endpoint: '/v1/music/generations',
  },
  {
    id: 'eleven-v4',
    name: 'ElevenLabs v4',
    kind: 'audio',
    category: 'speech',
    price: 10_900,
    unit: 'seribu_karakter',
    unit_label: 'per 1.000 karakter',
    endpoint: '/v1/audio/speech',
  },
  {
    id: 'veo-3.1-fast',
    name: 'Veo 3.1 Fast',
    kind: 'video',
    category: 'video',
    price: 16_000,
    unit: 'video',
    unit_label: 'per video',
    endpoint: '/v1/videos/generations',
  },
  {
    id: 'text-embedding-3-small',
    name: 'Text Embedding 3 Small',
    family: 'openai',
    kind: 'embedding',
    input_per_million: 360,
    output_per_million: null,
    context: 8_192,
    requires_purchase: false,
  },
];

/** Jawaban chat contoh, dialirkan kata per kata. */
export const DEMO_JAWABAN_CHAT =
  'Halo! Ini jawaban contoh dari mode contoh. Setelah kunci publik toko diisi, pesan Anda dijawab model AI sungguhan ' +
  'dan saldo terpotong sesuai pemakaian.';

/** Gambar QR contoh (SVG data URI) bertuliskan "CONTOH": bisa dipakai langsung di `<img>`. */
let qrMemo: string | null = null;
export function demoQrGambar(): string {
  if (qrMemo) return qrMemo;
  // Pola kotak sederhana mirip QR (bukan QR yang bisa dipindai), dengan pita tulisan CONTOH.
  const sel: string[] = [];
  let benih = 7;
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 25; x++) {
      const pojok = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
      if (pojok) continue;
      benih = (benih * 1103515245 + 12345) & 0x7fffffff;
      if (benih % 3 === 0) sel.push(`M${x + 2} ${y + 2}h1v1h-1z`);
    }
  }
  const penanda = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#111"/>`;
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 29 29" width="290" height="290" shape-rendering="crispEdges">' +
    '<rect width="29" height="29" fill="#fff"/>' +
    `<path fill="#111" d="${sel.join('')}"/>` +
    penanda(2, 2) +
    penanda(20, 2) +
    penanda(2, 20) +
    '<rect x="3" y="11.5" width="23" height="6" fill="#fff" stroke="#111" stroke-width="0.4"/>' +
    '<text x="14.5" y="16" font-family="Arial,Helvetica,sans-serif" font-size="4.2" font-weight="700" text-anchor="middle" fill="#111">CONTOH</text>' +
    '</svg>';
  qrMemo = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return qrMemo;
}
