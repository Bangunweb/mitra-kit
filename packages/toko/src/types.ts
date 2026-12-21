import type { components } from './openapi';

type Skema = components['schemas'];

/** Info publik toko (`GET /store`). */
export type Store = Skema['Store'];
/** Satu paket saldo. */
export type Package = Skema['Package'];
/** Daftar paket + nominal bebas + status kupon (`GET /packages`). */
export type PackageList = Skema['PackageList'];
/** Batas nominal bebas; `null` = tidak tersedia. */
export type CustomAmount = Skema['CustomAmount'];
/** Model AI di etalase toko. */
export type Model = Skema['Model'];
/** Jenis model AI. */
export type ModelKind = NonNullable<Model['kind']>;
/** Kategori model media (harga per satuan): musik, suara (TTS), video. */
export type ModelCategory = NonNullable<Model['category']>;
/** Hasil cek kupon. */
export type CouponResult = Skema['CouponResult'];
/** Pelanggan yang sedang masuk. */
export type Customer = Skema['Customer'];
/** Saldo pelanggan. */
export type Balance = Skema['Balance'];
/** Ringkasan pemakaian AI. */
export type Usage = Skema['Usage'];
/** Kunci API pelanggan (tersamar). */
export type ApiKey = Skema['ApiKey'];
/** Kunci API baru; `secret` hanya muncul sekali. */
export type ApiKeyCreated = Skema['ApiKeyCreated'];
/** Pesanan / tagihan QRIS. */
export type Order = Skema['Order'];
/** Status pesanan. */
export type OrderStatus = Order['status'];
/** Data pembayaran (hanya ada saat pesanan `pending`). */
export type OrderPayment = NonNullable<Order['payment']>;
/** Jawaban sesi dari `/auth/*` (dipakai internal; token tidak pernah diberikan ke kode aplikasi). */
export type SessionResponse = Skema['Session'];
/** Bentuk galat server. */
export type ApiErrorBody = Skema['Error'];
/** Peristiwa webhook (untuk server mitra yang menerima webhook). */
export type WebhookEvent = Skema['WebhookEvent'];
/** Toko di Mitra CLI. */
export type CliStore = Skema['CliStore'];

/** Pesan chat untuk `ai.chatStream`. */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Sesi yang terlihat aplikasi (tanpa token). */
export interface SessionInfo {
  customer: Customer;
  /** Waktu kedaluwarsa token akses (ms epoch). SDK memperbarui otomatis sebelum waktu ini. */
  expiresAt: number;
}

/** Penyimpanan sesi kustom (mis. cookie, IndexedDB, SecureStore). Boleh sinkron atau async. */
export interface StorageAdapter {
  get(key: string): string | null | Promise<string | null>;
  set(key: string, value: string): void | Promise<void>;
  remove(key: string): void | Promise<void>;
}
