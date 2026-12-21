/*
 * INTI — jangan diedit. Alat bantu daftar model (dipakai beranda, model, detail, panduan, dasbor):
 *   Katalog.jenis(m)        'text' | 'image' | 'video' | 'music' | 'audio' (suara) | 'embedding'
 *   Katalog.media(m)        true bila harga per satuan (price + unit_label), bukan per 1 jt token
 *   Katalog.penyedia(m)     { kunci, nama, logo, mono } dari field API `provider`/`logo` (cadangan: tebak dari nama)
 *   Katalog.logo(x, kelas)  <img> logo model (hanya https atau alamat relatif) atau kotak huruf
 *   Katalog.hargaUrut(m)    angka untuk mengurutkan termurah
 *   Katalog.kelompokPenyedia(models)  [{ kunci, nama, logo, mono, jumlah }] urut terbanyak
 *   Katalog.kode(jenis, bahasa, opsi) contoh kode (teks polos) untuk chat/gambar/musik/video/suara
 *   Katalog.warnai(teks, bahasa)       token [teks, kelas] untuk Komponen.blokKode (tanpa innerHTML)
 * Semua teks dari server selalu dipasang sebagai textContent oleh pemanggil (Situs.h).
 */
(() => {
  const URUTAN = ['text', 'image', 'video', 'music', 'audio', 'embedding'];
  const IKON_JENIS = {
    text: 'teks',
    image: 'gambar',
    video: 'video',
    music: 'musik',
    audio: 'suara',
    embedding: 'sematan',
  };

  function jenis(m) {
    const k = m?.kind || 'text';
    if (k === 'audio' && m.category === 'music') return 'music';
    return URUTAN.includes(k) ? k : 'text';
  }

  const media = (m) => typeof m?.price === 'number';

  /** Cadangan bila server belum mengirim `provider` (server lama / mode contoh lama): tebak dari id + nama. */
  const TEBAK = [
    [/^(gpt|o\d|chatgpt|dall-?e|whisper|text-embedding|openai|sora)/, 'openai', 'OpenAI'],
    [/claude|anthropic/, 'claude', 'Claude'],
    [/gemini|gemma|veo|lyria|imagen|nano-banana|google/, 'google', 'Google'],
    [/deepseek/, 'deepseek', 'DeepSeek'],
    [/qwen|qwq|alibaba/, 'qwen', 'Qwen'],
    [/^wan|wan-?\d/, 'wan', 'Wan'],
    [/grok|xai/, 'grok', 'xAI Grok'],
    [/kimi|moonshot/, 'kimi', 'Kimi'],
    [/glm|zhipu|chatglm/, 'glm', 'GLM'],
    [/minimax|hailuo|abab/, 'minimax', 'MiniMax'],
    [/mistral|codestral|devstral|magistral|ministral|pixtral/, 'mistral', 'Mistral'],
    [/hunyuan|tencent/, 'hunyuan', 'Hunyuan'],
    [/seedance|seedream|bytedance/, 'bytedance', 'ByteDance'],
    [/doubao/, 'doubao', 'Doubao'],
    [/suno/, 'suno', 'Suno'],
    [/eleven/, 'elevenlabs', 'ElevenLabs'],
    [/kling/, 'kling', 'Kling'],
    [/vidu/, 'vidu', 'Vidu'],
    [/nemotron|nvidia/, 'nvidia', 'NVIDIA'],
    [/mimo|xiaomi/, 'xiaomi', 'Xiaomi'],
    [/llama|meta/, 'meta', 'Meta'],
    [/step-?\d|stepfun/, 'stepfun', 'StepFun'],
  ];

  function penyedia(m) {
    if (!m) return { kunci: 'lain', nama: '', logo: null, mono: false };
    const logo = logoAman(m.logo);
    if (m.provider) {
      return {
        kunci: String(m.provider),
        nama: m.provider_name || m.family || String(m.provider),
        logo,
        mono: !!m.logo_mono,
      };
    }
    // Server v1.1 mengirim `provider: null` untuk model racikan toko sendiri: jangan ditebak.
    if ('provider' in m) {
      const nama = m.family && !/^(lainnya|lain|other|others)$/i.test(m.family) ? m.family : '';
      return { kunci: 'lain', nama, logo, mono: !!m.logo_mono, racikan: true };
    }
    const cari = `${m.id || ''} ${m.name || ''} ${m.family || ''}`.toLowerCase();
    for (const [re, kunci, nama] of TEBAK) {
      if (re.test(cari)) return { kunci, nama, logo, mono: !!m.logo_mono };
    }
    const nama = m.family && !/^(lainnya|lain|other|others)$/i.test(m.family) ? m.family : '';
    return { kunci: nama ? nama.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'lain', nama, logo, mono: !!m.logo_mono };
  }

  /** Logo hanya dari https:// atau alamat relatif (tanpa skema): mencegah javascript:/data: dari data server. */
  function logoAman(u) {
    if (!u || typeof u !== 'string') return null;
    if (/^https:\/\//i.test(u)) return u;
    if (/^\/(?!\/)/.test(u) && !u.includes('\\')) return u;
    return null;
  }

  /** Logo model/penyedia. x = model atau hasil penyedia(). kelas tambahan mis. 'logo-ai-besar'. */
  function logo(x, kelas) {
    const p = x && 'kunci' in x ? x : penyedia(x);
    const nama = (p.racikan ? x?.name : p.nama) || x?.name || '?';
    const kls = `logo-ai${kelas ? ` ${kelas}` : ''}`;
    if (p.logo) {
      const img = Situs.h('img', {
        class: `${kls}${p.mono ? ' logo-ai-mono' : ''}`,
        src: p.logo,
        alt: '',
        width: 22,
        height: 22,
        loading: 'lazy',
        decoding: 'async',
        referrerpolicy: 'no-referrer',
      });
      // Logo gagal dimuat → kotak huruf.
      img.addEventListener('error', () => img.replaceWith(kotakHuruf(nama, kls)), { once: true });
      return img;
    }
    return kotakHuruf(nama, kls);
  }

  function kotakHuruf(nama, kls) {
    const huruf = String(nama).trim()[0] || '?';
    return Situs.h('span', { class: `${kls} logo-ai-huruf`, 'aria-hidden': 'true' }, huruf.toUpperCase());
  }

  function hargaUrut(m) {
    if (media(m)) return m.price;
    const a = m.input_per_million;
    const b = m.output_per_million;
    if (typeof a === 'number') return a;
    if (typeof b === 'number') return b;
    return Number.POSITIVE_INFINITY;
  }

  function kelompokPenyedia(models) {
    const peta = new Map();
    for (const m of models || []) {
      const p = penyedia(m);
      if (!p.nama || p.racikan) continue;
      const ada = peta.get(p.kunci);
      if (ada) {
        ada.jumlah++;
        if (!ada.logo && p.logo) Object.assign(ada, { logo: p.logo, mono: p.mono });
      } else peta.set(p.kunci, { ...p, jumlah: 1 });
    }
    return [...peta.values()].sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
  }

  /** Model termurah per jenis: { text: model, image: model, ... } (hanya yang punya harga). */
  function termurahPerJenis(models) {
    const o = {};
    for (const m of models || []) {
      const j = jenis(m);
      const h = hargaUrut(m);
      if (!Number.isFinite(h)) continue;
      if (!o[j] || h < hargaUrut(o[j])) o[j] = m;
    }
    return o;
  }

  function hitungPerJenis(models) {
    const o = {};
    for (const m of models || []) {
      const j = jenis(m);
      o[j] = (o[j] || 0) + 1;
    }
    return o;
  }

  /** Model yang cocok untuk contoh: tak perlu pembelian khusus dan murah. */
  function contohModel(models, j) {
    const cocok = (models || []).filter((m) => jenis(m) === (j || 'text'));
    const bebas = cocok.filter((m) => !m.requires_purchase);
    const urut = (bebas.length ? bebas : cocok).slice().sort((a, b) => hargaUrut(a) - hargaUrut(b));
    // Hindari model racikan toko di contoh (tanpa penyedia jelas) bila ada pilihan lain.
    // Utamakan penyedia besar (≥3 model di toko) agar contoh mudah dikenali pembeli.
    const besar = new Set(
      kelompokPenyedia(models)
        .filter((p) => p.jumlah >= 3)
        .map((p) => p.kunci),
    );
    const dikenal = (m) => penyedia(m).nama && !penyedia(m).racikan;
    return urut.find((m) => dikenal(m) && besar.has(penyedia(m).kunci)) || urut.find(dikenal) || urut[0] || null;
  }

  function urlDetail(m) {
    return Situs.tautan(`model/?id=${encodeURIComponent(typeof m === 'string' ? m : m.id)}`);
  }

  /* ---------- contoh kode ---------- */

  const ENDPOINT = {
    text: '/chat/completions',
    image: '/images/generations',
    video: '/videos/generations',
    music: '/music/generations',
    audio: '/audio/speech',
    embedding: '/embeddings',
    stream: '/chat/completions',
  };

  const amanId = (s) => String(s || 'model').replace(/[^A-Za-z0-9._:/-]/g, '') || 'model';

  /**
   * Contoh kode (teks polos) mengikuti format gerbang toko (kompatibel OpenAI).
   * opsi: base (base URL …/v1), model (id), kunci (opsional, default $API_KEY), durasi, rasio, suara.
   */
  function kode(j, bahasa, opsi) {
    const base = String(opsi.base || '').replace(/\/+$/, '');
    const model = amanId(opsi.model);
    const k = Situs.t('kode.pesan');
    const env = bahasa === 'python' ? 'os.environ["API_KEY"]' : 'process.env.API_KEY';
    if (j === 'image') {
      const p = Situs.t('kode.prompt_gambar');
      if (bahasa === 'curl')
        return `curl ${base}/images/generations \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "${model}",\n    "prompt": "${p}",\n    "size": "1024x1024"\n  }'`;
      if (bahasa === 'python')
        return `import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url="${base}",\n    api_key=${env},\n)\n\nimg = client.images.generate(\n    model="${model}",\n    prompt="${p}",\n    size="1024x1024",\n)\nprint(img.data[0].url or img.data[0].b64_json[:40])`;
      return `import OpenAI from "openai";\n\nconst client = new OpenAI({\n  baseURL: "${base}",\n  apiKey: ${env},\n});\n\nconst img = await client.images.generate({\n  model: "${model}",\n  prompt: "${p}",\n  size: "1024x1024",\n});\nconsole.log(img.data[0].url ?? img.data[0].b64_json);`;
    }
    if (j === 'music') {
      const p = Situs.t('kode.prompt_musik');
      const l = Situs.t('kode.lirik');
      if (bahasa === 'curl')
        return `# Selesai dalam 1-3 menit; data[].b64_json = MP3 (base64)\ncurl ${base}/music/generations \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  --max-time 900 -o lagu.json \\\n  -d '{\n    "model": "${model}",\n    "prompt": "${p}",\n    "lyrics": "${l}"\n  }'`;
      if (bahasa === 'python')
        return `import os, base64, requests\n\nr = requests.post(\n    "${base}/music/generations",\n    headers={"Authorization": "Bearer " + ${env}},\n    json={"model": "${model}", "prompt": "${p}", "lyrics": "${l}"},\n    timeout=900,\n)\nhasil = r.json()\nfor i, x in enumerate(hasil["data"], 1):\n    open(f"lagu-{i}." + x["format"], "wb").write(base64.b64decode(x["b64_json"]))`;
      return `import { writeFileSync } from "node:fs";\n\nconst r = await fetch("${base}/music/generations", {\n  method: "POST",\n  headers: {\n    Authorization: "Bearer " + ${env},\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify({ model: "${model}", prompt: "${p}", lyrics: "${l}" }),\n});\nconst hasil = await r.json();\nif (hasil.error) throw new Error(hasil.error.message);\nhasil.data.forEach((x, i) => writeFileSync(\`lagu-\${i + 1}.\${x.format}\`, Buffer.from(x.b64_json, "base64")));`;
    }
    if (j === 'video') {
      const p = Situs.t('kode.prompt_video');
      const d = Number.isInteger(opsi.durasi) && opsi.durasi > 0 ? opsi.durasi : 0;
      const r = String(opsi.rasio || '').replace(/[^0-9:]/g, '');
      if (bahasa === 'curl')
        return `# 1) Buat pekerjaan (balasan berisi id)\ncurl ${base}/videos/generations \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "${model}",\n    "prompt": "${p}"${d ? `,\n    "duration": ${d}` : ''}${r ? `,\n    "aspect_ratio": "${r}"` : ''}\n  }'\n\n# 2) Cek status sampai "done"\ncurl ${base}/videos/ID_VIDEO -H "Authorization: Bearer $API_KEY"\n\n# 3) Unduh MP4\ncurl -L ${base}/videos/ID_VIDEO/content -H "Authorization: Bearer $API_KEY" -o video.mp4`;
      if (bahasa === 'python')
        return `import os, time, requests\n\nB = "${base}"\nH = {"Authorization": "Bearer " + ${env}}\njob = requests.post(B + "/videos/generations", headers=H, json={\n    "model": "${model}",\n    "prompt": "${p}",${d ? `\n    "duration": ${d},` : ''}${r ? `\n    "aspect_ratio": "${r}",` : ''}\n}, timeout=240).json()\n\nwhile job.get("status") == "rendering":\n    time.sleep(10)\n    job = requests.get(B + "/videos/" + job["id"], headers=H).json()\n\nif job["status"] == "done":\n    mp4 = requests.get(B + "/videos/" + job["id"] + "/content", headers=H)\n    open("video.mp4", "wb").write(mp4.content)\nelse:\n    print(job.get("failure_reason"), job.get("refunded"))`;
      return `import { writeFileSync } from "node:fs";\n\nconst B = "${base}";\nconst H = { Authorization: "Bearer " + ${env}, "Content-Type": "application/json" };\nlet job = await (await fetch(B + "/videos/generations", {\n  method: "POST",\n  headers: H,\n  body: JSON.stringify({ model: "${model}", prompt: "${p}"${d ? `, duration: ${d}` : ''}${r ? `, aspect_ratio: "${r}"` : ''} }),\n})).json();\n\nwhile (job.status === "rendering") {\n  await new Promise((s) => setTimeout(s, 10_000));\n  job = await (await fetch(B + "/videos/" + job.id, { headers: H })).json();\n}\nif (job.status === "done") {\n  const mp4 = await fetch(B + "/videos/" + job.id + "/content", { headers: H });\n  writeFileSync("video.mp4", Buffer.from(await mp4.arrayBuffer()));\n} else console.log(job.failure_reason, job.refunded);`;
    }
    if (j === 'audio') {
      const p = Situs.t('kode.teks_suara');
      const v = String(opsi.suara || '').replace(/[^A-Za-z0-9._-]/g, '');
      if (bahasa === 'curl')
        return `curl ${base}/audio/speech \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -o suara.mp3 \\\n  -d '{\n    "model": "${model}",\n    "input": "${p}"${v ? `,\n    "voice": "${v}"` : ''}\n  }'`;
      if (bahasa === 'python')
        return `import os, requests\n\nr = requests.post(\n    "${base}/audio/speech",\n    headers={"Authorization": "Bearer " + ${env}},\n    json={"model": "${model}", "input": "${p}"${v ? `, "voice": "${v}"` : ''}},\n    timeout=130,\n)\nr.raise_for_status()\nopen("suara.mp3", "wb").write(r.content)`;
      return `import { writeFileSync } from "node:fs";\n\nconst r = await fetch("${base}/audio/speech", {\n  method: "POST",\n  headers: {\n    Authorization: "Bearer " + ${env},\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify({ model: "${model}", input: "${p}"${v ? `, voice: "${v}"` : ''} }),\n});\nif (!r.ok) throw new Error((await r.json()).error?.message);\nwriteFileSync("suara.mp3", Buffer.from(await r.arrayBuffer()));`;
    }
    if (j === 'stream') {
      if (bahasa === 'curl')
        return `# -N = tampilkan potongan jawaban begitu tiba (Server-Sent Events)\ncurl -N ${base}/chat/completions \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "${model}",\n    "stream": true,\n    "messages": [{"role": "user", "content": "${k}"}]\n  }'`;
      if (bahasa === 'python')
        return `import os\nfrom openai import OpenAI\n\nclient = OpenAI(base_url="${base}", api_key=${env})\n\nstream = client.chat.completions.create(\n    model="${model}",\n    messages=[{"role": "user", "content": "${k}"}],\n    stream=True,\n)\nfor bagian in stream:\n    print(bagian.choices[0].delta.content or "", end="", flush=True)`;
      return `import OpenAI from "openai";\n\nconst client = new OpenAI({ baseURL: "${base}", apiKey: ${env} });\n\nconst stream = await client.chat.completions.create({\n  model: "${model}",\n  messages: [{ role: "user", content: "${k}" }],\n  stream: true,\n});\nfor await (const bagian of stream) {\n  process.stdout.write(bagian.choices[0]?.delta?.content ?? "");\n}`;
    }
    if (j === 'embedding') {
      if (bahasa === 'curl')
        return `curl ${base}/embeddings \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model": "${model}", "input": "${k}"}'`;
      if (bahasa === 'python')
        return `import os\nfrom openai import OpenAI\n\nclient = OpenAI(base_url="${base}", api_key=${env})\nv = client.embeddings.create(model="${model}", input="${k}")\nprint(len(v.data[0].embedding))`;
      return `import OpenAI from "openai";\n\nconst client = new OpenAI({ baseURL: "${base}", apiKey: ${env} });\nconst v = await client.embeddings.create({ model: "${model}", input: "${k}" });\nconsole.log(v.data[0].embedding.length);`;
    }
    if (bahasa === 'curl')
      return `curl ${base}/chat/completions \\\n  -H "Authorization: Bearer $API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "model": "${model}",\n    "messages": [{"role": "user", "content": "${k}"}]\n  }'`;
    if (bahasa === 'python')
      return `# pip install openai\nimport os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url="${base}",\n    api_key=${env},\n)\n\nresp = client.chat.completions.create(\n    model="${model}",\n    messages=[{"role": "user", "content": "${k}"}],\n)\nprint(resp.choices[0].message.content)`;
    return `// npm install openai\nimport OpenAI from "openai";\n\nconst client = new OpenAI({\n  baseURL: "${base}",\n  apiKey: ${env},\n});\n\nconst resp = await client.chat.completions.create({\n  model: "${model}",\n  messages: [{ role: "user", content: "${k}" }],\n});\nconsole.log(resp.choices[0].message.content);`;
  }

  /** Pewarnaan sederhana → [[teks, kelas?], …] (kelas k1 kata kunci, k2 string, k3 komentar, k4 fungsi, k5 angka). */
  function warnai(teks, bahasa) {
    const kunci =
      bahasa === 'python'
        ? 'from|import|print|while|if|else|for|in|None|True|False|open'
        : bahasa === 'js'
          ? 'import|from|const|let|await|new|if|else|while|throw|process'
          : 'curl';
    const re = new RegExp(
      `((?:^|(?<=\\n))[ \\t]*(?:#|//)[^\\n]*)|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${kunci})\\b|(\\.\\w+)(?=\\()|\\b(\\d[\\d_]*)\\b|(\\s-[HdLoX]\\b)`,
      'g',
    );
    const o = [];
    let pos = 0;
    for (const m of teks.matchAll(re)) {
      if (m.index > pos) o.push([teks.slice(pos, m.index)]);
      const kelas = m[1] ? 'k3' : m[2] ? 'k2' : m[3] ? 'k1' : m[4] ? 'k4' : m[5] ? 'k5' : 'k1';
      if (m[4]) {
        o.push(['.']);
        o.push([m[4].slice(1), kelas]);
      } else o.push([m[0], kelas]);
      pos = m.index + m[0].length;
    }
    if (pos < teks.length) o.push([teks.slice(pos)]);
    return o;
  }

  window.Katalog = {
    URUTAN,
    IKON_JENIS,
    ENDPOINT,
    jenis,
    media,
    penyedia,
    logoAman,
    logo,
    hargaUrut,
    kelompokPenyedia,
    termurahPerJenis,
    hitungPerJenis,
    contohModel,
    urlDetail,
    kode,
    warnai,
  };
})();
