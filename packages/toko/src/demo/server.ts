/**
 * Backend MODE CONTOH: `fetch` tiruan yang menjawab seperti Storefront API `/toko/v1` + gerbang AI `/v1`,
 * seluruhnya di browser (memori + localStorage `bwtoko-demo:*`). Tidak ada request jaringan sungguhan.
 * Bentuk jawaban diuji terhadap `openapi.yaml` (test/kontrak.test.ts).
 */
import type { ApiKey, Balance, Customer, Order, SessionResponse, Usage } from '../types';
import { acak, rupiah } from '../util';
import {
  biaya,
  DEMO_AI_BASE,
  DEMO_API_URL,
  DEMO_BIAYA_PERSEN,
  DEMO_JAWABAN_CHAT,
  DEMO_KODE_VERIFIKASI,
  DEMO_KUPON,
  DEMO_LUNAS_MS,
  DEMO_QRIS,
  demoCustomAmount,
  demoModels,
  demoPackages,
  demoQrGambar,
  demoStore,
  TOKEN_PER_RUPIAH,
} from './data';

const KUNCI_STATE = 'bwtoko-demo:state';
const MASA_AKSES_S = 3600;
const MASA_TAGIHAN_MS = 30 * 60_000;
const GRACE_ROTASI_MS = 30_000;
const TOKEN_PER_CHAT = 300;
/**
 * Perkiraan "cukup untuk N hari" di mode contoh. Chat contoh hanya memakai 300 token, jadi perkiraan murni dari
 * pemakaian akan menghasilkan ribuan hari. Mode contoh menganggap pelanggan menghabiskan saldo yang dibeli dalam
 * 30 hari terakhir dalam ±18 hari (pemakaian contoh yang wajar), kecuali pemakaian sungguhan lebih besar.
 */
const HARI_HABIS_CONTOH = 18;

interface PenggunaD {
  id: number;
  name: string;
  email: string;
  verified: boolean;
  google: boolean;
  tokens: number;
  purchased: boolean;
  ref: string;
  created: number;
  salah: number;
}
interface SesiD {
  access: string;
  refresh: string;
  uid: number;
  fam: string;
  exp: number;
  /** waktu refresh token ini dirotasi (null = masih berlaku) */
  diganti: number | null;
  dicabut: boolean;
}
interface KunciD {
  id: number;
  uid: number;
  name: string;
  secret: string;
  limit: number | null;
  used: number;
  last: number | null;
  created: number;
  dicabut: boolean;
}
interface PesananD {
  id: number;
  uid: number;
  pkg: string | null;
  tokens: number;
  value: number;
  price: number;
  fee: number;
  coupon: string | null;
  status: Order['status'];
  created: number;
  paid: number | null;
  idem: string | null;
}
interface PakaiD {
  uid: number;
  t: number;
  model: string;
  tokens: number;
}
interface StateD {
  seq: number;
  users: PenggunaD[];
  sessions: SesiD[];
  keys: KunciD[];
  orders: PesananD[];
  usage: PakaiD[];
}

/** Penyimpanan sinkron untuk state contoh. */
export interface SimpanSinkron {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

function stateKosong(): StateD {
  return { seq: 100, users: [], sessions: [], keys: [], orders: [], usage: [] };
}

const iso = (t: number) => new Date(t).toISOString();

class GalatD {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly message: string,
    readonly fields?: Record<string, string>,
  ) {}
}

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  if (status === 204 || status === 202) return new Response(null, { status, headers: { 'X-Request-Id': acak(16) } });
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Request-Id': acak(16), ...extra },
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface BackendContoh {
  fetch: typeof fetch;
  /** Masuk Google versi contoh: langsung jadi "Pengguna Contoh". */
  masukGoogle(): SessionResponse;
  /** Hapus semua data contoh (untuk tes / tombol "mulai ulang"). */
  reset(): void;
}

/** Buat backend contoh. `simpan` = localStorage (bawaan) atau null (memori saja). */
export function buatBackendContoh(simpan: SimpanSinkron | null): BackendContoh {
  let memori: StateD | null = null;

  const baca = (): StateD => {
    if (simpan) {
      try {
        const t = simpan.getItem(KUNCI_STATE);
        if (t) {
          const s = JSON.parse(t) as StateD;
          if (s && Array.isArray(s.users)) return s;
        }
      } catch {
        /* rusak → mulai baru */
      }
      return stateKosong();
    }
    memori ??= stateKosong();
    return memori;
  };
  const tulis = (s: StateD) => {
    // Pangkas data lama supaya localStorage tidak membengkak.
    s.sessions = s.sessions.filter((x) => !x.dicabut && x.exp > Date.now() - 31 * 86_400_000).slice(-50);
    s.usage = s.usage.filter((u) => u.t > Date.now() - 91 * 86_400_000).slice(-500);
    s.orders = s.orders.slice(-100);
    if (simpan) {
      try {
        simpan.setItem(KUNCI_STATE, JSON.stringify(s));
      } catch {
        memori = s;
      }
    } else memori = s;
  };

  const idBaru = (s: StateD) => ++s.seq;

  // ---------- bentuk jawaban ----------
  const saldo = (s: StateD, u: PenggunaD): Balance => {
    const pakai7 = s.usage
      .filter((x) => x.uid === u.id && x.t > Date.now() - 7 * 86_400_000)
      .reduce((a, x) => a + x.tokens, 0);
    const beli30 = s.orders
      .filter((o) => o.uid === u.id && o.status === 'paid' && (o.paid ?? o.created) > Date.now() - 30 * 86_400_000)
      .reduce((a, o) => a + o.tokens, 0);
    const harian = Math.max(pakai7 / 7, beli30 / HARI_HABIS_CONTOH);
    const rp = Math.floor(u.tokens / TOKEN_PER_RUPIAH);
    return {
      tokens: u.tokens,
      rupiah: rp,
      display: rupiah(rp),
      // Sama dengan server asli: dibatasi 366 (= lebih dari setahun).
      days_left: pakai7 > 0 && harian > 0 ? Math.min(Math.round(u.tokens / harian), 366) : null,
    };
  };
  const pelanggan = (s: StateD, u: PenggunaD): Customer => ({
    id: u.id,
    name: u.name,
    email: u.email,
    email_verified: u.verified,
    has_purchased: u.purchased,
    referral_code: u.ref,
    referral_url: null,
    google_linked: u.google,
    balance: saldo(s, u),
    created_at: iso(u.created),
  });
  const bentukKunci = (k: KunciD): ApiKey => ({
    id: k.id,
    name: k.name,
    masked: `sk-…${k.secret.slice(-4)}`,
    tokens_used: k.used,
    token_limit: k.limit,
    last_used_at: k.last ? iso(k.last) : null,
    created_at: iso(k.created),
  });
  const bentukPesanan = (o: PesananD): Order => {
    const pending = o.status === 'pending';
    return {
      id: o.id,
      status: o.status,
      package: o.pkg,
      tokens: o.tokens,
      display_value: rupiah(o.value),
      price: o.price,
      fee: o.fee,
      total: o.price + o.fee,
      coupon: o.coupon,
      created_at: iso(o.created),
      expires_at: iso(o.created + MASA_TAGIHAN_MS),
      paid_at: o.paid ? iso(o.paid) : null,
      payment: pending
        ? {
            method: 'qris',
            qris_string: DEMO_QRIS,
            qris_svg: null,
            qris_png_url: demoQrGambar(),
            qris_expires_at: iso(o.created + MASA_TAGIHAN_MS),
            merchant_name: demoStore.name,
            nmid: null,
            // Host .invalid: halaman ini tidak ada. Template menyembunyikan tombolnya di mode contoh (toko.isDemo).
            fallback_url: `${DEMO_API_URL}/bayar/${o.id}`,
          }
        : null,
    };
  };

  /** Pesanan contoh lunas otomatis 15 dtk sesudah dibuat (dihitung saat dibaca, tanpa timer; tak pernah kedaluwarsa). */
  const majukanPesanan = (s: StateD): boolean => {
    let ubah = false;
    const now = Date.now();
    for (const o of s.orders) {
      if (o.status !== 'pending') continue;
      if (now - o.created >= DEMO_LUNAS_MS) {
        o.status = 'paid';
        o.paid = o.created + DEMO_LUNAS_MS;
        const u = s.users.find((x) => x.id === o.uid);
        if (u) {
          u.tokens += o.tokens;
          u.purchased = true;
        }
        ubah = true;
      }
    }
    return ubah;
  };

  const buatSesi = (s: StateD, u: PenggunaD, fam = acak(12)): SessionResponse => {
    const sesi: SesiD = {
      access: `ct_contoh_${acak(32)}`,
      refresh: `rt_contoh_${acak(40)}`,
      uid: u.id,
      fam,
      exp: Date.now() + MASA_AKSES_S * 1000,
      diganti: null,
      dicabut: false,
    };
    s.sessions.push(sesi);
    return {
      access_token: sesi.access,
      refresh_token: sesi.refresh,
      expires_in: MASA_AKSES_S,
      customer: pelanggan(s, u),
    };
  };

  const penggunaBaru = (s: StateD, name: string, email: string, verified: boolean, google = false): PenggunaD => {
    const u: PenggunaD = {
      id: idBaru(s),
      name,
      email,
      verified,
      google,
      tokens: 0,
      purchased: false,
      ref: acak(8).toUpperCase().replace(/[-_]/g, 'X'),
      created: Date.now(),
      salah: 0,
    };
    s.users.push(u);
    return u;
  };

  const wajibMasuk = (s: StateD, h: Headers): PenggunaD => {
    const m = /^Bearer\s+(\S+)$/i.exec(h.get('Authorization') ?? '');
    const ses = m ? s.sessions.find((x) => x.access === m[1]) : undefined;
    if (!ses || ses.dicabut || ses.exp <= Date.now())
      throw new GalatD(401, 'unauthorized', 'Sesi berakhir. Silakan masuk lagi.');
    const u = s.users.find((x) => x.id === ses.uid);
    if (!u) throw new GalatD(401, 'unauthorized', 'Sesi berakhir. Silakan masuk lagi.');
    return u;
  };
  const sesiDari = (s: StateD, h: Headers): SesiD | undefined => {
    const m = /^Bearer\s+(\S+)$/i.exec(h.get('Authorization') ?? '');
    return m ? s.sessions.find((x) => x.access === m[1]) : undefined;
  };

  const wajibVerifikasi = (u: PenggunaD) => {
    if (!u.verified)
      throw new GalatD(403, 'email_unverified', `Konfirmasi email dulu. Mode contoh: kode ${DEMO_KODE_VERIFIKASI}.`);
  };

  const cekIsian = (cek: Record<string, string | null>) => {
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(cek)) if (v) fields[k] = v;
    const pertama = Object.values(fields)[0];
    if (pertama) throw new GalatD(422, 'invalid_request', pertama, fields);
  };

  const hitungKupon = (kode: string | undefined, slug: string) => {
    const p = demoPackages.find((x) => x.slug === slug);
    if (!p) return { p: undefined, valid: false, pesan: 'Paket tidak ditemukan.' };
    if (!kode) return { p, valid: false, pesan: null };
    if (kode.trim().toUpperCase() !== DEMO_KUPON)
      return { p, valid: false, pesan: `Kupon tidak berlaku. Mode contoh: pakai ${DEMO_KUPON}.` };
    const price = Math.round(p.price * 0.9);
    return { p, valid: true, pesan: null, price };
  };

  // ---------- rute ----------
  async function tangani(
    method: string,
    path: string,
    q: URLSearchParams,
    h: Headers,
    body: unknown,
  ): Promise<Response> {
    const s = baca();
    if (majukanPesanan(s)) tulis(s);
    const b = (body ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const rute = `${method} ${path}`;
    let m: RegExpExecArray | null;

    switch (rute) {
      case 'GET /store':
        return json(200, demoStore);
      case 'GET /packages':
        return json(200, { packages: demoPackages, custom_amount: demoCustomAmount, coupons_enabled: true });
      case 'GET /models': {
        const kind = q.get('kind');
        return json(200, { models: kind ? demoModels.filter((x) => x.kind === kind) : demoModels });
      }
      case 'POST /coupons/check': {
        const code = str(b.code);
        const pkg = str(b.package);
        cekIsian({ code: code ? null : 'Kode kupon wajib diisi.', package: pkg ? null : 'Paket wajib dipilih.' });
        const k = hitungKupon(code, pkg);
        if (!k.p)
          throw new GalatD(422, 'invalid_request', 'Paket tidak ditemukan.', { package: 'Paket tidak ditemukan.' });
        if (!k.valid || k.price === undefined) return json(200, { valid: false, message: k.pesan });
        const fee = biaya(k.price);
        return json(200, {
          valid: true,
          message: null,
          price: k.price,
          fee,
          total: k.price + fee,
          bonus_tokens: k.p.bonus_tokens ?? 0,
        });
      }
      case 'POST /auth/register': {
        const name = str(b.name);
        const email = str(b.email).toLowerCase();
        const pw = typeof b.password === 'string' ? b.password : '';
        cekIsian({
          name: name.length < 2 || name.length > 60 ? 'Nama 2–60 karakter.' : null,
          email: !EMAIL_RE.test(email) || email.length > 120 ? 'Email tidak valid.' : null,
          password: pw.length < 8 || pw.length > 100 ? 'Sandi minimal 8 karakter.' : null,
        });
        if (s.users.some((u) => u.email === email))
          throw new GalatD(409, 'email_taken', 'Email sudah terdaftar. Silakan masuk.', {
            email: 'Email sudah terdaftar.',
          });
        const u = penggunaBaru(s, name, email, false);
        const j = buatSesi(s, u);
        tulis(s);
        return json(201, j);
      }
      case 'POST /auth/login': {
        const email = str(b.email).toLowerCase();
        const pw = typeof b.password === 'string' ? b.password : '';
        if (!EMAIL_RE.test(email) || pw.length < 8)
          throw new GalatD(
            401,
            'invalid_credentials',
            'Email atau sandi salah. (Mode contoh: sandi apa pun minimal 8 karakter.)',
          );
        // Mode contoh: email apa pun bisa masuk (akun dibuat otomatis, sudah terverifikasi).
        const u =
          s.users.find((x) => x.email === email) ?? penggunaBaru(s, email.split('@')[0] || 'Pelanggan', email, true);
        const j = buatSesi(s, u);
        tulis(s);
        return json(200, j);
      }
      case 'POST /auth/exchange':
        throw new GalatD(400, 'invalid_code', 'Kode masuk tidak berlaku. Coba masuk lagi.');
      case 'POST /auth/refresh': {
        const rt = str(b.refresh_token);
        const ses = s.sessions.find((x) => x.refresh === rt);
        if (!ses || ses.dicabut) throw new GalatD(401, 'unauthorized', 'Sesi berakhir. Silakan masuk lagi.');
        if (ses.diganti !== null) {
          if (Date.now() - ses.diganti <= GRACE_ROTASI_MS)
            throw new GalatD(401, 'session_rotated', 'Sesi baru saja diperbarui. Muat ulang sesi tersimpan.');
          for (const x of s.sessions) if (x.fam === ses.fam) x.dicabut = true;
          tulis(s);
          throw new GalatD(401, 'unauthorized', 'Sesi berakhir. Silakan masuk lagi.');
        }
        const u = s.users.find((x) => x.id === ses.uid);
        if (!u) throw new GalatD(401, 'unauthorized', 'Sesi berakhir. Silakan masuk lagi.');
        ses.diganti = Date.now();
        ses.exp = Math.min(ses.exp, Date.now()); // token akses lama ikut berakhir
        const j = buatSesi(s, u, ses.fam);
        tulis(s);
        return json(200, j);
      }
      case 'POST /auth/logout': {
        const u = wajibMasuk(s, h);
        const ses = sesiDari(s, h);
        for (const x of s.sessions) {
          if (b.all === true ? x.uid === u.id : x.fam === ses?.fam) x.dicabut = true;
        }
        tulis(s);
        return json(204, null);
      }
      case 'POST /auth/password/forgot':
        cekIsian({ email: EMAIL_RE.test(str(b.email)) ? null : 'Email tidak valid.' });
        return json(202, null);
      case 'POST /auth/password/reset': {
        const token = str(b.token);
        const pw = typeof b.password === 'string' ? b.password : '';
        cekIsian({ password: pw.length < 8 || pw.length > 100 ? 'Sandi minimal 8 karakter.' : null });
        // Token contoh: "<id pelanggan>.<apa saja>" (format asli: base64url(uid).token).
        const uid = Number(token.split('.')[0]);
        const u = s.users.find((x) => x.id === uid);
        if (!u || token.length < 3)
          throw new GalatD(400, 'invalid_token', 'Tautan atur sandi tidak berlaku atau sudah kedaluwarsa.');
        u.verified = true;
        for (const x of s.sessions) if (x.uid === u.id) x.dicabut = true;
        const j = buatSesi(s, u);
        tulis(s);
        return json(200, j);
      }
      case 'POST /auth/email/verify': {
        const u = wajibMasuk(s, h);
        const code = str(b.code);
        if (u.verified) return json(200, pelanggan(s, u));
        if (code !== DEMO_KODE_VERIFIKASI) {
          u.salah++;
          tulis(s);
          throw new GalatD(422, 'invalid_code', `Kode salah. Mode contoh: kode ${DEMO_KODE_VERIFIKASI}.`, {
            code: 'Kode salah.',
          });
        }
        u.verified = true;
        u.salah = 0;
        tulis(s);
        return json(200, pelanggan(s, u));
      }
      case 'POST /auth/email/resend': {
        const u = wajibMasuk(s, h);
        if (u.verified) throw new GalatD(409, 'already_verified', 'Email sudah terverifikasi.');
        return json(202, null);
      }
      case 'GET /me':
        return json(200, pelanggan(s, wajibMasuk(s, h)));
      case 'PATCH /me': {
        const u = wajibMasuk(s, h);
        const name = str(b.name);
        cekIsian({ name: name.length < 2 || name.length > 60 ? 'Nama 2–60 karakter.' : null });
        u.name = name;
        tulis(s);
        return json(200, pelanggan(s, u));
      }
      case 'GET /me/usage': {
        const u = wajibMasuk(s, h);
        const days = Math.min(90, Math.max(1, Number(q.get('days')) || 7));
        const awal = Date.now() - days * 86_400_000;
        const milik = s.usage.filter((x) => x.uid === u.id && x.t > awal);
        const perHari = new Map<string, number>();
        for (let i = days - 1; i >= 0; i--) perHari.set(iso(Date.now() - i * 86_400_000).slice(0, 10), 0);
        const perModel = new Map<string, { tokens: number; requests: number }>();
        for (const x of milik) {
          const d = iso(x.t).slice(0, 10);
          perHari.set(d, (perHari.get(d) ?? 0) + x.tokens);
          const pm = perModel.get(x.model) ?? { tokens: 0, requests: 0 };
          pm.tokens += x.tokens;
          pm.requests++;
          perModel.set(x.model, pm);
        }
        const tokens = milik.reduce((a, x) => a + x.tokens, 0);
        const rp = (t: number) => Math.floor(t / TOKEN_PER_RUPIAH);
        const usage: Usage = {
          days,
          requests: milik.length,
          tokens,
          display: rupiah(rp(tokens)),
          rupiah: rp(tokens),
          by_day: [...perHari].map(([date, t]) => ({ date, tokens: t, rupiah: rp(t), display: rupiah(rp(t)) })),
          by_model: [...perModel].map(([model, v]) => ({
            model,
            name: demoModels.find((m) => m.id === model)?.name ?? null,
            ...v,
            rupiah: rp(v.tokens),
            display: rupiah(rp(v.tokens)),
          })),
        };
        return json(200, usage);
      }
      case 'GET /me/keys': {
        const u = wajibMasuk(s, h);
        return json(200, { keys: s.keys.filter((k) => k.uid === u.id && !k.dicabut).map(bentukKunci) });
      }
      case 'POST /me/keys': {
        const u = wajibMasuk(s, h);
        wajibVerifikasi(u);
        const name = str(b.name) || 'Kunci baru';
        const limit = b.token_limit === undefined || b.token_limit === null ? null : Number(b.token_limit);
        cekIsian({
          name: name.length > 60 ? 'Nama kunci maksimal 60 karakter.' : null,
          token_limit:
            limit !== null && (!Number.isInteger(limit) || limit < 1) ? 'Batas token harus angka ≥ 1.' : null,
        });
        if (s.keys.filter((k) => k.uid === u.id && !k.dicabut).length >= 50)
          throw new GalatD(422, 'invalid_request', 'Maksimal 50 kunci aktif.');
        const k: KunciD = {
          id: idBaru(s),
          uid: u.id,
          name,
          secret: `sk-contoh-${acak(40)}`,
          limit,
          used: 0,
          last: null,
          created: Date.now(),
          dicabut: false,
        };
        s.keys.push(k);
        tulis(s);
        return json(201, { ...bentukKunci(k), secret: k.secret });
      }
      case 'GET /me/orders': {
        const u = wajibMasuk(s, h);
        const limit = Math.min(100, Math.max(1, Number(q.get('limit')) || 20));
        const before = Number(q.get('before')) || Number.POSITIVE_INFINITY;
        const semua = s.orders.filter((o) => o.uid === u.id && o.id < before).sort((a, c) => c.id - a.id);
        return json(200, { orders: semua.slice(0, limit).map(bentukPesanan), has_more: semua.length > limit });
      }
      case 'POST /me/orders': {
        const u = wajibMasuk(s, h);
        wajibVerifikasi(u);
        const idem = h.get('Idempotency-Key');
        if (idem) {
          const lama = s.orders.find((o) => o.uid === u.id && o.idem === idem);
          if (lama) return json(200, bentukPesanan(lama));
        }
        const pkg = str(b.package);
        const amount = b.amount === undefined || b.amount === null ? null : Number(b.amount);
        const kupon = str(b.coupon) || null;
        let o: PesananD;
        if (pkg) {
          const k = hitungKupon(kupon ?? undefined, pkg);
          if (!k.p)
            throw new GalatD(422, 'invalid_request', 'Paket tidak ditemukan.', { package: 'Paket tidak ditemukan.' });
          if (kupon && !k.valid)
            throw new GalatD(422, 'invalid_request', k.pesan ?? 'Kupon tidak berlaku.', { coupon: k.pesan ?? '' });
          const sama = s.orders.find(
            (x) =>
              x.uid === u.id &&
              x.pkg === pkg &&
              x.status === 'pending' &&
              x.coupon === kupon &&
              Date.now() - x.created < MASA_TAGIHAN_MS,
          );
          if (sama) return json(200, bentukPesanan(sama));
          const price = k.valid && k.price !== undefined ? k.price : k.p.price;
          o = {
            id: idBaru(s),
            uid: u.id,
            pkg,
            tokens: k.p.tokens,
            value: k.p.balance_value ?? Math.floor(k.p.tokens / TOKEN_PER_RUPIAH),
            price,
            fee: biaya(price),
            coupon: k.valid ? DEMO_KUPON : null,
            status: 'pending',
            created: Date.now(),
            paid: null,
            idem,
          };
        } else if (amount !== null) {
          const { min, max, step } = demoCustomAmount;
          cekIsian({
            amount:
              !Number.isInteger(amount) || amount < min || amount > max || amount % step !== 0
                ? `Nominal ${rupiah(min)}–${rupiah(max)}, kelipatan ${rupiah(step)}.`
                : null,
            coupon: kupon ? 'Kupon hanya untuk paket.' : null,
          });
          o = {
            id: idBaru(s),
            uid: u.id,
            pkg: null,
            tokens: amount * TOKEN_PER_RUPIAH,
            value: amount,
            price: amount,
            fee: biaya(amount),
            coupon: null,
            status: 'pending',
            created: Date.now(),
            paid: null,
            idem,
          };
        } else {
          throw new GalatD(422, 'invalid_request', 'Pilih paket atau isi nominal.', {
            package: 'Pilih paket atau isi nominal.',
          });
        }
        s.orders.push(o);
        tulis(s);
        return json(201, bentukPesanan(o));
      }
    }

    m = /^(GET|DELETE) \/me\/orders\/(\d+)$/.exec(rute);
    if (m) {
      const u = wajibMasuk(s, h);
      const o = s.orders.find((x) => x.id === Number(m?.[2]) && x.uid === u.id);
      if (!o) throw new GalatD(404, 'not_found', 'Pesanan tidak ditemukan.');
      if (m[1] === 'GET') return json(200, bentukPesanan(o));
      if (o.status !== 'pending') throw new GalatD(409, 'conflict', 'Pesanan ini tidak bisa dibatalkan.');
      o.status = 'cancelled';
      tulis(s);
      return json(204, null);
    }
    m = /^DELETE \/me\/keys\/(\d+)$/.exec(rute);
    if (m) {
      const u = wajibMasuk(s, h);
      const k = s.keys.find((x) => x.id === Number(m?.[1]) && x.uid === u.id && !x.dicabut);
      if (!k) throw new GalatD(404, 'not_found', 'Kunci tidak ditemukan.');
      k.dicabut = true;
      tulis(s);
      return json(204, null);
    }
    throw new GalatD(404, 'not_found', 'Alamat API tidak ditemukan.');
  }

  /** Gerbang AI contoh: `POST /v1/chat/completions` (stream SSE kata per kata). */
  function chat(h: Headers, body: unknown, signal?: AbortSignal | null): Response {
    const gagal = (status: number, code: string, message: string) =>
      new Response(JSON.stringify({ error: { message, type: code, code } }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    const s = baca();
    const m = /^Bearer\s+(\S+)$/i.exec(h.get('Authorization') ?? '');
    const k = m ? s.keys.find((x) => x.secret === m[1] && !x.dicabut) : undefined;
    if (!k) return gagal(401, 'invalid_key', 'Kunci API tidak valid atau sudah dicabut.');
    const u = s.users.find((x) => x.id === k.uid);
    if (!u) return gagal(401, 'invalid_key', 'Kunci API tidak valid atau sudah dicabut.');
    const b = (body ?? {}) as { model?: unknown; stream?: unknown };
    const model = typeof b.model === 'string' ? b.model : '';
    if (!demoModels.some((x) => x.id === model))
      return gagal(404, 'model_not_found', `Model ${model || '(kosong)'} tidak tersedia.`);
    if (u.tokens < TOKEN_PER_CHAT) return gagal(402, 'insufficient_balance', 'Saldo tidak cukup. Isi saldo dulu.');
    if (k.limit !== null && k.used + TOKEN_PER_CHAT > k.limit)
      return gagal(429, 'key_limit_reached', 'Batas token kunci ini sudah habis.');
    u.tokens -= TOKEN_PER_CHAT;
    k.used += TOKEN_PER_CHAT;
    k.last = Date.now();
    s.usage.push({ uid: u.id, t: Date.now(), model, tokens: TOKEN_PER_CHAT });
    tulis(s);

    const kata = DEMO_JAWABAN_CHAT.split(/(?<= )/);
    const enc = new TextEncoder();
    const id = `chatcmpl-contoh-${acak(12)}`;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stream = new ReadableStream<Uint8Array>({
      start(ctl) {
        let i = 0;
        const kirim = () => {
          if (signal?.aborted) return;
          if (i < kata.length) {
            const potong = {
              id,
              object: 'chat.completion.chunk',
              model,
              choices: [{ index: 0, delta: { content: kata[i++] } }],
            };
            ctl.enqueue(enc.encode(`data: ${JSON.stringify(potong)}\n\n`));
            timer = setTimeout(kirim, 35);
          } else {
            ctl.enqueue(enc.encode('data: [DONE]\n\n'));
            ctl.close();
          }
        };
        signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            try {
              ctl.error(signal.reason);
            } catch {
              /* sudah ditutup */
            }
          },
          { once: true },
        );
        kirim();
      },
      cancel() {
        clearTimeout(timer);
      },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }

  const fetchContoh = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const method = (init?.method ?? 'GET').toUpperCase();
    const h = new Headers(init?.headers);
    if (init?.signal?.aborted) throw init.signal.reason;
    let body: unknown;
    if (typeof init?.body === 'string' && init.body) {
      try {
        body = JSON.parse(init.body);
      } catch {
        return json(422, { error: { code: 'invalid_request', message: 'Isi permintaan bukan JSON.' } });
      }
    }
    if (url.origin !== DEMO_API_URL) {
      return json(404, { error: { code: 'not_found', message: 'Mode contoh hanya melayani alamat contoh.' } });
    }
    if (url.pathname === `${new URL(DEMO_AI_BASE).pathname}/chat/completions` && method === 'POST') {
      return chat(h, body, init?.signal);
    }
    const awalan = '/toko/v1';
    if (!url.pathname.startsWith(`${awalan}/`)) {
      return json(404, { error: { code: 'not_found', message: 'Alamat API tidak ditemukan.' } });
    }
    try {
      return await tangani(method, url.pathname.slice(awalan.length), url.searchParams, h, body);
    } catch (e) {
      if (e instanceof GalatD) {
        return json(e.status, {
          error: { code: e.code, message: e.message, ...(e.fields ? { fields: e.fields } : {}) },
        });
      }
      return json(500, { error: { code: 'internal', message: 'Terjadi gangguan. Coba lagi sebentar.' } });
    }
  };

  return {
    fetch: fetchContoh as typeof fetch,
    masukGoogle() {
      const s = baca();
      const email = 'pengguna@contoh.invalid';
      let u = s.users.find((x) => x.email === email);
      if (!u) u = penggunaBaru(s, 'Pengguna Contoh', email, true, true);
      u.google = true;
      u.verified = true;
      const j = buatSesi(s, u);
      tulis(s);
      return j;
    },
    reset() {
      memori = null;
      if (simpan) {
        try {
          simpan.setItem(KUNCI_STATE, JSON.stringify(stateKosong()));
        } catch {
          /* abaikan */
        }
      }
    },
  };
}

export { DEMO_API_URL, DEMO_BIAYA_PERSEN };
