/** Klien Mitra CLI API (`https://bangunweb.com/api/mitra-kit/v1`, lihat openapi.yaml tag "Mitra CLI"). */
import { VERSI } from './versi';

export const API_BAWAAN = 'https://bangunweb.com/api/mitra-kit/v1';

export interface MulaiPerangkat {
  device_code: string;
  user_code: string;
  verification_url: string;
  interval: number;
  expires_in: number;
}

export interface Akun {
  name?: string;
  email?: string;
}

export interface TokoCli {
  id: number;
  name: string;
  api_url: string;
  status?: string;
  headless_enabled: boolean;
  mode?: 'tema' | 'web';
  has_publishable_key?: boolean;
  panel_url?: string;
}

export interface KunciPublik {
  /** Nama toko (diisi CLI dari daftar toko). */
  name?: string;
  api_url: string;
  publishable_key: string;
  panel_url?: string;
}

/** Galat CLI dengan pesan siap tampil. `jaringan` = gagal terhubung (sarankan --no-login). */
export class GalatCli extends Error {
  constructor(
    message: string,
    readonly kode: string,
    readonly status = 0,
    readonly jaringan = false,
  ) {
    super(message);
    this.name = 'GalatCli';
  }
}

type Fetch = typeof fetch;

export class MitraKitApi {
  constructor(
    private readonly base: string = API_BAWAAN,
    private readonly f: Fetch = (i, init) => fetch(i, init),
    private readonly timeoutMs = 20_000,
  ) {}

  private async minta<T>(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    token?: string,
  ): Promise<{ status: number; data: T }> {
    const header: Record<string, string> = {
      Accept: 'application/json',
      'X-Mitra-Kit-Version': `create-bangunweb-toko/${VERSI}`,
    };
    if (body !== undefined) header['Content-Type'] = 'application/json';
    if (token) header.Authorization = `Bearer ${token}`;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), this.timeoutMs);
    let res: Response;
    try {
      res = await this.f(`${this.base.replace(/\/+$/, '')}${path}`, {
        method,
        headers: header,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: ctl.signal,
      });
    } catch {
      throw new GalatCli(
        `Tidak dapat terhubung ke ${new URL(this.base).host}. Periksa koneksi internet, atau jalankan dengan --no-login untuk mode contoh.`,
        'network_error',
        0,
        true,
      );
    } finally {
      clearTimeout(t);
    }
    const teks = await res.text().catch(() => '');
    let data: unknown;
    try {
      data = teks ? JSON.parse(teks) : undefined;
    } catch {
      data = undefined;
    }
    if (!res.ok) {
      const err = (data as { error?: { code?: string; message?: string }; message?: string } | undefined) ?? {};
      const kode =
        err.error?.code ?? (res.status === 401 ? 'unauthorized' : res.status === 429 ? 'rate_limited' : 'http_error');
      const pesan = err.error?.message ?? err.message ?? `Server menjawab ${res.status}.`;
      throw new GalatCli(pesan, kode, res.status);
    }
    if (data === undefined)
      throw new GalatCli('Jawaban server tidak dikenali. Coba lagi sebentar.', 'internal', res.status);
    return { status: res.status, data: data as T };
  }

  async mulai(): Promise<MulaiPerangkat> {
    const { data } = await this.minta<MulaiPerangkat>('POST', '/device/start', {
      client: `create-bangunweb-toko ${VERSI}`.slice(0, 60),
    });
    if (!data.device_code || !data.user_code || !data.verification_url) {
      throw new GalatCli('Jawaban login perangkat tidak lengkap.', 'internal');
    }
    return data;
  }

  /** Satu kali tanya status. */
  async tanya(
    deviceCode: string,
  ): Promise<{ status: 'pending' } | { status: 'ok'; access_token: string; account?: Akun }> {
    try {
      const { data } = await this.minta<{ status: string; access_token?: string; account?: Akun }>(
        'POST',
        '/device/poll',
        {
          device_code: deviceCode,
        },
      );
      if (data.status === 'ok' && data.access_token)
        return { status: 'ok', access_token: data.access_token, account: data.account };
      return { status: 'pending' };
    } catch (e) {
      if (e instanceof GalatCli && e.status === 403)
        throw new GalatCli('Permintaan login ditolak di browser.', 'denied', 403);
      if (e instanceof GalatCli && e.status === 410)
        throw new GalatCli('Kode login sudah kedaluwarsa. Jalankan ulang perintah ini.', 'expired', 410);
      throw e;
    }
  }

  /**
   * Tunggu persetujuan di browser: tanya tiap `interval` detik (lebih lambat bila 429), sampai ok / ditolak / kedaluwarsa.
   * Gangguan jaringan sesaat ditoleransi (maks 5 kali berturut-turut).
   */
  async tungguPersetujuan(
    m: MulaiPerangkat,
    tidur: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
    sekarang: () => number = Date.now,
  ): Promise<{ token: string; akun?: Akun }> {
    let jeda = Math.max(1, m.interval || 3) * 1000;
    const batas = sekarang() + Math.max(30, m.expires_in || 600) * 1000;
    let gagalBeruntun = 0;
    while (sekarang() < batas) {
      await tidur(jeda);
      try {
        const r = await this.tanya(m.device_code);
        gagalBeruntun = 0;
        if (r.status === 'ok') return { token: r.access_token, akun: r.account };
      } catch (e) {
        if (!(e instanceof GalatCli)) throw e;
        if (e.status === 429) {
          jeda += 2000;
          continue;
        }
        if ((e.jaringan || (e.status ?? 0) >= 500) && ++gagalBeruntun < 5) continue;
        throw e;
      }
    }
    throw new GalatCli('Kode login sudah kedaluwarsa. Jalankan ulang perintah ini.', 'expired', 410);
  }

  async daftarToko(token: string): Promise<TokoCli[]> {
    const { data } = await this.minta<{ stores?: TokoCli[] }>('GET', '/stores', undefined, token);
    return Array.isArray(data.stores) ? data.stores : [];
  }

  async kunciPublik(token: string, id: number): Promise<KunciPublik> {
    const { data } = await this.minta<KunciPublik>('POST', `/stores/${id}/publishable-key`, undefined, token);
    if (!data.publishable_key?.startsWith('pk_') || !data.api_url)
      throw new GalatCli('Jawaban kunci publik tidak lengkap.', 'internal');
    return data;
  }
}
