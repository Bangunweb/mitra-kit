import { describe, expect, it } from 'vitest';
import { PenguraiSse } from '../src/ai';
import { createToko } from '../src/index';
import { API, PK, serverTiruan } from './bantu';

const enc = new TextEncoder();
function sse(potongan: string[], status = 200, jenis = 'text/event-stream') {
  return new Response(
    new ReadableStream({
      start(c) {
        for (const p of potongan) c.enqueue(enc.encode(p));
        c.close();
      },
    }),
    { status, headers: { 'Content-Type': jenis } },
  );
}
const delta = (t: string) => `data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\n`;

function tokoDengan(res: () => Response) {
  const srv = serverTiruan().on('GET', '/store', () => ({
    body: {
      name: 'X',
      currency: 'IDR',
      ai_base_url: `${API}/v1/`,
      features: { google_login: false, custom_amount: false, coupons: false, referral: false },
      balance_unit: 'rupiah',
    },
  }));
  const panggil: { url: string; init?: RequestInit }[] = [];
  const f = (async (u: RequestInfo | URL, init?: RequestInit) => {
    const url = String(u);
    if (url.endsWith('/chat/completions')) {
      panggil.push({ url, init });
      return res();
    }
    return srv.fetch(u, init);
  }) as typeof fetch;
  return { toko: createToko({ apiUrl: API, publishableKey: PK, fetch: f }), panggil };
}

async function kumpul(it: AsyncIterable<string>) {
  const out: string[] = [];
  for await (const x of it) out.push(x);
  return out;
}

describe('PenguraiSse', () => {
  it('potongan terbelah di tengah baris dan CRLF', () => {
    const u = new PenguraiSse();
    expect(u.dorong('data: {"a"')).toEqual([]);
    expect(u.dorong(':1}\r')).toEqual([]);
    expect(u.dorong('\n\r\n')).toEqual(['{"a":1}']);
    expect(u.dorong(': komentar\nevent: x\ndata: satu\ndata: dua\n\n')).toEqual(['satu\ndua']);
    expect(u.dorong('data: akhir')).toEqual([]);
    expect(u.akhiri()).toEqual(['akhir']);
  });
});

describe('ai.chatStream', () => {
  it('mengalirkan delta, berhenti di [DONE], kirim Bearer ke {ai_base_url}/chat/completions', async () => {
    const isi = `${delta('Halo')}${delta(' du')}`;
    const { toko, panggil } = tokoDengan(() =>
      sse([isi.slice(0, 17), isi.slice(17, 40), isi.slice(40), delta('nia'), 'data: [DONE]\n\n', delta('JANGAN')]),
    );
    const hasil = await kumpul(
      toko.ai.chatStream({
        apiKey: 'sk-abc',
        model: 'm',
        messages: [{ role: 'user', content: 'hai' }],
        temperature: 0.2,
      }),
    );
    expect(hasil.join('')).toBe('Halo dunia');
    expect(panggil[0]!.url).toBe(`${API}/v1/chat/completions`);
    const h = new Headers(panggil[0]!.init!.headers);
    expect(h.get('Authorization')).toBe('Bearer sk-abc');
    expect(h.get('X-Toko-Key')).toBeNull(); // pk_ tidak dikirim ke gerbang AI
    expect(JSON.parse(String(panggil[0]!.init!.body))).toEqual({
      model: 'm',
      messages: [{ role: 'user', content: 'hai' }],
      stream: true,
      temperature: 0.2,
    });
  });

  it('karakter multibyte terbelah antar-potongan tetap utuh', async () => {
    const b = enc.encode(delta('Résumé 日本'));
    const { toko } = tokoDengan(
      () =>
        new Response(
          new ReadableStream({
            start(c) {
              for (let i = 0; i < b.length; i += 3) c.enqueue(b.slice(i, i + 3));
              c.close();
            },
          }),
          { headers: { 'Content-Type': 'text/event-stream' } },
        ),
    );
    expect((await kumpul(toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [] }))).join('')).toBe('Résumé 日本');
  });

  it('galat HTTP gerbang (JSON OpenAI) → TokoError', async () => {
    const { toko } = tokoDengan(
      () =>
        new Response(JSON.stringify({ error: { message: 'Saldo tidak cukup.', type: 'insufficient_balance' } }), {
          status: 402,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    await expect(kumpul(toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [] }))).rejects.toMatchObject({
      code: 'insufficient_balance',
      status: 402,
      message: 'Saldo tidak cukup.',
    });
  });

  it('galat di tengah stream → TokoError sesudah potongan sebelumnya', async () => {
    const { toko } = tokoDengan(() =>
      sse([delta('A'), `data: ${JSON.stringify({ error: { message: 'Model sibuk.', code: 'overloaded' } })}\n\n`]),
    );
    const out: string[] = [];
    const e = await (async () => {
      for await (const x of toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [] })) out.push(x);
    })().catch((x) => x);
    expect(out).toEqual(['A']);
    expect(e).toMatchObject({ code: 'overloaded', message: 'Model sibuk.' });
  });

  it('401 tanpa badan → invalid_key', async () => {
    const { toko } = tokoDengan(() => new Response('', { status: 401 }));
    await expect(kumpul(toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [] }))).rejects.toMatchObject({
      code: 'invalid_key',
    });
  });

  it('jawaban JSON non-stream tetap didukung', async () => {
    const { toko } = tokoDengan(
      () =>
        new Response(JSON.stringify({ choices: [{ message: { content: 'utuh' } }] }), {
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    expect(await kumpul(toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [] }))).toEqual(['utuh']);
  });

  it('AbortSignal membatalkan stream', async () => {
    const ctl = new AbortController();
    const { toko } = tokoDengan(
      () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(enc.encode(delta('satu')));
            },
          }),
          { headers: { 'Content-Type': 'text/event-stream' } },
        ),
    );
    const out: string[] = [];
    const e = await (async () => {
      for await (const x of toko.ai.chatStream({ apiKey: 'k', model: 'm', messages: [], signal: ctl.signal })) {
        out.push(x);
        ctl.abort();
      }
    })().catch((x) => x);
    expect(out).toEqual(['satu']);
    expect(e?.name).toBe('AbortError');
  });

  it('apiKey kosong ditolak', async () => {
    const { toko } = tokoDengan(() => sse([]));
    await expect(kumpul(toko.ai.chatStream({ apiKey: '', model: 'm', messages: [] }))).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });
});
