import type { Model, Package, ServiceCatalog, ServicePrice, Store } from '../types';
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
  features: { google_login: true, custom_amount: true, coupons: true, referral: true, service_orders: true },
  balance_unit: 'rupiah',
  payment_fee_percent: DEMO_BIAYA_PERSEN,
  promotions: { banners: [], popup: null, signup_bonus: null, topup_bonuses: [], events: true },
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

const hg = (price: number, x: Partial<ServicePrice> = {}): ServicePrice => ({
  price,
  fee: biaya(price),
  total: price + biaya(price),
  ...x,
});
const vps = (plan: string, cpu: number, gb: number, disk_gb: number, b: number, popular = false) => ({
  plan,
  cpu,
  ram: `${gb} GB`,
  disk_gb,
  traffic: '1 TB',
  popular,
  available: true,
  prices: Object.fromEntries(
    (
      [
        ['monthly', 1, 1],
        ['quarterly', 3, 2.9],
        ['yearly', 12, 11],
      ] as const
    ).map(([p, months, x]) => [p, hg(Math.round((b * x) / 1000) * 1000, { months, available: true })]),
  ),
});
const hosting = (plan: string, name: string, description: string, disk_gb: number, b: number, features: string[]) => ({
  plan,
  name,
  description,
  disk_gb,
  features,
  prices: Object.fromEntries([1, 3, 6, 12].map((n) => [n, hg(b * n, { months: n })])),
});
const tld = (t: string, a: number, b: number) => ({ tld: t, register: hg(a), renew: hg(b), popular: true });

/** Katalog layanan contoh. */
export const demoServices: ServiceCatalog = {
  currency: 'IDR',
  payment_fee_percent: DEMO_BIAYA_PERSEN,
  types: ['vps', 'domain', 'hosting', 'gpu', 'studio'],
  portal_url: null,
  vps: {
    locations: [
      {
        id: 'ap-jakarta',
        name: 'Jakarta',
        plans: [vps('jkt-2-2', 2, 2, 40, 95_000), vps('jkt-2-4', 2, 4, 60, 165_000, true)],
      },
      { id: 'ap-singapore', name: 'Singapura', plans: [vps('sgp-2-4', 2, 4, 60, 175_000)] },
    ],
  },
  domain: {
    max_years: 5,
    tlds: [tld('com', 185_000, 260_000), tld('id', 250_000, 250_000), tld('my.id', 15_000, 32_000)],
  },
  hosting: {
    plans: [
      hosting('web', 'Hosting Web', 'Website statis dan PHP', 2, 11_000, ['SSL gratis', 'Database MySQL']),
      hosting('pro', 'Hosting Pro', 'Website dan aplikasi Node.js', 5, 29_000, ['Semua fitur Web', 'Aplikasi Node.js']),
    ],
  },
  gpu: {
    max_hours: 720,
    cards: [
      {
        gpu: 'rtx-4090',
        name: 'RTX 4090',
        vram_gb: 24,
        count: 1,
        popular: true,
        prices: { 1: hg(10_000), 4: hg(31_000), 24: hg(170_000) },
      },
    ],
    templates: [
      { template: 'kosong', name: 'Server kosong', description: 'SSH root', min_vram_gb: 0 },
      { template: 'gambar', name: 'Gambar AI', description: 'ComfyUI', min_vram_gb: 12 },
    ],
  },
  studio: {
    billing: 'balance',
    tools: [
      { tool: 'gambar', name: 'Gambar AI', description: 'Foto produk dan poster', from_price: 150 },
      { tool: 'suara', name: 'Suara AI', description: 'Narasi dan sulih suara', from_price: 650 },
    ],
  },
};

export const demoCustomAmount = { min: 5_000, max: 5_000_000, step: 1_000 };

/** Kupon contoh: potongan 10% untuk semua paket. */
export const DEMO_KUPON = 'HEMAT10';

/** Logo contoh (lobe-icons, MIT) lewat jsDelivr. Toko sungguhan mengirim logo dari domainnya sendiri. */
const LOGO = 'https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.107.0/icons/';
type Teks = [
  id: string,
  name: string,
  provider: string,
  nama: string,
  logo: string,
  i: number,
  o: number,
  ctx?: number,
];
const teks = ([id, name, provider, nama, logo, i, o, ctx]: Teks, beli = false): Model => ({
  id,
  name,
  family: nama,
  kind: 'text',
  input_per_million: i,
  output_per_million: o,
  context: ctx ?? null,
  requires_purchase: beli,
  provider,
  provider_name: nama,
  logo: LOGO + logo,
  logo_mono: logo === 'openai.svg' || logo === 'grok.svg' || logo === 'kimi.svg',
});

/**
 * Model contoh. Teks: harga per 1 juta token. Gambar, musik, suara, video: harga per satuan `price` + `unit_label`.
 * Field v1.1 (provider, logo, media) ikut agar tampilan contoh sama dengan toko sungguhan.
 */
export const demoModels: Model[] = [
  teks(['gpt-5-mini', 'GPT-5 mini', 'openai', 'OpenAI', 'openai.svg', 4_500, 36_000, 400_000]),
  teks(
    ['claude-sonnet-4-6', 'Claude Sonnet 4.6', 'claude', 'Claude', 'claude-color.svg', 54_000, 270_000, 200_000],
    true,
  ),
  teks(['gemini-3-flash', 'Gemini 3 Flash', 'google', 'Google', 'gemini-color.svg', 5_000, 40_000, 1_000_000]),
  teks(['deepseek-v4-flash', 'DeepSeek V4 Flash', 'deepseek', 'DeepSeek', 'deepseek-color.svg', 2_000, 8_000, 128_000]),
  teks(['qwen3-max', 'Qwen3 Max', 'qwen', 'Qwen', 'qwen-color.svg', 9_000, 36_000, 256_000]),
  teks(['kimi-k2', 'Kimi K2', 'kimi', 'Kimi', 'kimi.svg', 6_000, 25_000, 256_000]),
  teks(['glm-5', 'GLM 5', 'glm', 'GLM', 'zhipu-color.svg', 5_500, 22_000, 200_000]),
  teks(['grok-4-fast', 'Grok 4 Fast', 'grok', 'xAI Grok', 'grok.svg', 3_200, 8_000, 2_000_000]),
  {
    id: 'gemini-3-flash-image',
    name: 'Gemini 3 Flash Image',
    family: 'Google',
    kind: 'image',
    input_per_million: null,
    output_per_million: null,
    context: null,
    price: 650,
    unit: 'gambar',
    unit_label: 'per gambar',
    requires_purchase: false,
    provider: 'google',
    provider_name: 'Google',
    logo: `${LOGO}gemini-color.svg`,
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
    provider: 'suno',
    provider_name: 'Suno',
    logo: `${LOGO}suno.svg`,
    logo_mono: true,
    media: { songs_per_request: 2, formats: ['mp3'] },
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
    provider: 'elevenlabs',
    provider_name: 'ElevenLabs',
    logo: `${LOGO}elevenlabs.svg`,
    logo_mono: true,
    media: {
      voices_count: 2,
      voices: [
        { id: 'rani', name: 'Rani' },
        { id: 'bayu', name: 'Bayu' },
      ],
      max_characters: 5_000,
      language: 'multi',
    },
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
    provider: 'google',
    provider_name: 'Google',
    logo: `${LOGO}google-color.svg`,
    media: { duration_seconds: 8, aspect_ratios: ['16:9', '9:16'], resolutions: ['720p'], image_input: 'opsional' },
  },
  {
    id: 'text-embedding-3-small',
    name: 'Text Embedding 3 Small',
    family: 'OpenAI',
    kind: 'embedding',
    input_per_million: 360,
    output_per_million: null,
    context: 8_192,
    requires_purchase: false,
    provider: 'openai',
    provider_name: 'OpenAI',
    logo: `${LOGO}openai.svg`,
    logo_mono: true,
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
