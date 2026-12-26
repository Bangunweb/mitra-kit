import { galatBatal, TokoError } from './errors';
import { ambil, bacaRetryAfter } from './http';
import type { ChatMessage } from './types';

export interface ChatStreamInput {
  /** Kunci API pelanggan (dari `keys.create`). */
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
  temperature?: number;
}

/** Ubah galat gerbang AI (format OpenAI `{error:{message,type,code}}`) menjadi TokoError. */
export function galatGerbang(status: number, headers: Headers, teks: string): TokoError {
  let pesan: string | undefined;
  let kode: string | undefined;
  try {
    const o = JSON.parse(teks) as { error?: { message?: unknown; code?: unknown; type?: unknown } | string };
    const err = o?.error;
    if (typeof err === 'string') pesan = err;
    else if (err) {
      if (typeof err.message === 'string') pesan = err.message;
      if (typeof err.code === 'string' && err.code) kode = err.code;
      else if (typeof err.type === 'string' && err.type) kode = err.type;
    }
  } catch {
    /* bukan JSON */
  }
  if (!kode) {
    if (status === 401) kode = 'invalid_key';
    else if (status === 402) kode = 'insufficient_balance';
    else if (status === 404) kode = 'not_found';
    else if (status === 429) kode = 'rate_limited';
    else if (status >= 400 && status < 500) kode = 'invalid_request';
    else kode = 'internal';
  }
  return new TokoError(kode, pesan, {
    status,
    retryAfter: bacaRetryAfter(headers.get('Retry-After')),
    requestId: headers.get('X-Request-Id') ?? undefined,
  });
}

/**
 * Pengurai Server-Sent Events bertahap: tahan potongan yang terbelah di tengah baris/peristiwa.
 * Mengembalikan isi `data:` tiap peristiwa (baris `data:` berganda digabung dengan `\n`).
 */
export class PenguraiSse {
  private sisa = '';
  private data: string[] = [];

  dorong(potongan: string): string[] {
    this.sisa += potongan;
    const hasil: string[] = [];
    let i = this.sisa.search(/\r\n|\r|\n/);
    while (i !== -1) {
      const baris = this.sisa.slice(0, i);
      const panjangAkhir = this.sisa.startsWith('\r\n', i) ? 2 : 1;
      // `\r` di ujung potongan bisa jadi separuh `\r\n`: tunggu potongan berikut.
      if (this.sisa[i] === '\r' && i === this.sisa.length - 1) break;
      this.sisa = this.sisa.slice(i + panjangAkhir);
      this.baris(baris, hasil);
      i = this.sisa.search(/\r\n|\r|\n/);
    }
    return hasil;
  }

  /** Akhir stream: proses baris terakhir tanpa baris baru. */
  akhiri(): string[] {
    const hasil: string[] = [];
    if (this.sisa) this.baris(this.sisa.replace(/\r$/, ''), hasil);
    this.sisa = '';
    this.baris('', hasil);
    return hasil;
  }

  private baris(baris: string, hasil: string[]): void {
    if (baris === '') {
      if (this.data.length) hasil.push(this.data.join('\n'));
      this.data = [];
      return;
    }
    if (baris.startsWith(':')) return; // komentar / keep-alive
    const titikDua = baris.indexOf(':');
    const nama = titikDua === -1 ? baris : baris.slice(0, titikDua);
    let nilai = titikDua === -1 ? '' : baris.slice(titikDua + 1);
    if (nilai.startsWith(' ')) nilai = nilai.slice(1);
    if (nama === 'data') this.data.push(nilai);
  }
}

export interface GatewayInput {
  /** Kunci API pelanggan (dari `keys.create`). */
  apiKey: string;
  /** Jalur relatif ke `ai_base_url`, mis. `/music/generations`, `/audio/speech`, `/videos/{id}`. */
  path: `/${string}`;
  /** Isi JSON. Ada isi = POST, tanpa isi = GET. */
  body?: unknown;
  signal?: AbortSignal;
  /** Batas waktu menunggu jawaban (bawaan = `timeoutMs` SDK). Musik bisa beberapa menit. */
  timeoutMs?: number;
}

/**
 * Endpoint gerbang AI selain chat (musik, suara, video). Mengembalikan `Response` mentah (JSON atau berkas audio/video).
 * Status bukan 2xx dilempar sebagai TokoError (status asli di `e.status`).
 */
export async function gateway(f: typeof fetch, baseUrl: string, i: GatewayInput, timeoutMs: number): Promise<Response> {
  if (!i.apiKey) throw new TokoError('invalid_request', 'Kunci API wajib diisi.');
  const isi = i.body !== undefined;
  const headers: Record<string, string> = { Authorization: `Bearer ${i.apiKey}` };
  if (isi) headers['Content-Type'] = 'application/json';
  const { res, hentikanTimer } = await ambil(
    f,
    `${baseUrl.replace(/\/+$/, '')}${i.path}`,
    { method: isi ? 'POST' : 'GET', headers, body: isi ? JSON.stringify(i.body) : undefined },
    i.timeoutMs ?? timeoutMs,
    i.signal,
  );
  hentikanTimer();
  if (!res.ok) throw galatGerbang(res.status, res.headers, await res.text().catch(() => ''));
  return res;
}

/**
 * Chat streaming ke gerbang AI OpenAI-compatible (`{base}/chat/completions`, `stream: true`).
 * Menghasilkan potongan teks jawaban. Galat gerbang (JSON di awal atau di tengah stream) dilempar sebagai TokoError.
 */
export async function* chatStream(
  f: typeof fetch,
  baseUrl: string,
  input: ChatStreamInput,
  timeoutMs: number,
): AsyncGenerator<string, void, undefined> {
  if (!input.apiKey) throw new TokoError('invalid_request', 'Kunci API wajib diisi.');
  const body: Record<string, unknown> = { model: input.model, messages: input.messages, stream: true };
  if (input.temperature !== undefined) body.temperature = input.temperature;

  // Hanya Authorization + Content-Type: gerbang AI melayani CORS untuk header standar OpenAI saja.
  const { res, hentikanTimer, selesai } = await ambil(
    f,
    `${baseUrl.replace(/\/+$/, '')}/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(body),
    },
    timeoutMs,
    input.signal,
  );
  hentikanTimer();

  try {
    if (!res.ok) {
      let teks = '';
      try {
        teks = await res.text();
      } catch {
        /* abaikan */
      }
      throw galatGerbang(res.status, res.headers, teks);
    }

    const jenis = res.headers.get('Content-Type') ?? '';
    if (!res.body || jenis.includes('application/json')) {
      // Gerbang menjawab JSON biasa (tanpa stream): ambil isi pesan sekaligus.
      const teks = await res.text();
      const o = JSON.parse(teks) as {
        error?: unknown;
        choices?: { message?: { content?: unknown }; delta?: { content?: unknown } }[];
      };
      if (o.error) throw galatGerbang(res.status, res.headers, teks);
      const isi = o.choices?.[0]?.message?.content ?? o.choices?.[0]?.delta?.content;
      if (typeof isi === 'string' && isi) yield isi;
      return;
    }

    const reader = res.body.getReader();
    const dekoder = new TextDecoder();
    const urai = new PenguraiSse();
    const batal = () => {
      reader.cancel().catch(() => {});
    };
    input.signal?.addEventListener('abort', batal, { once: true });
    try {
      let tamat = false;
      while (!tamat) {
        let bagian: ReadableStreamReadResult<Uint8Array>;
        try {
          bagian = await reader.read();
        } catch (e) {
          if (input.signal?.aborted) throw galatBatal(input.signal);
          throw new TokoError('network_error', undefined, { status: res.status, cause: e });
        }
        if (input.signal?.aborted) throw galatBatal(input.signal);
        const peristiwa = bagian.done
          ? [...urai.dorong(dekoder.decode()), ...urai.akhiri()]
          : urai.dorong(dekoder.decode(bagian.value, { stream: true }));
        for (const data of peristiwa) {
          if (data.trim() === '[DONE]') {
            tamat = true;
            break;
          }
          let o: { error?: unknown; choices?: { delta?: { content?: unknown } }[] };
          try {
            o = JSON.parse(data);
          } catch {
            continue; // potongan non-JSON diabaikan (toleran)
          }
          if (o.error) throw galatGerbang(res.status >= 400 ? res.status : 500, res.headers, data);
          const isi = o.choices?.[0]?.delta?.content;
          if (typeof isi === 'string' && isi) yield isi;
        }
        if (bagian.done) tamat = true;
      }
    } finally {
      input.signal?.removeEventListener('abort', batal);
      reader.cancel().catch(() => {});
    }
  } finally {
    selesai();
  }
}
