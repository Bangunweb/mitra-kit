/* INTI — jangan diedit. Komponen yang dipakai beberapa halaman: kartu paket, blok kode, contoh kode API. */
(() => {
  const { h, t, ikon, tautan, salin } = window.Situs;

  /**
   * Kartu paket. opsi.aksi: 'beli' (tautan ke isi saldo / masuk) | 'pilih' (tombol pilih di halaman isi saldo).
   */
  function kartuPaket(p, ctx, opsi = {}) {
    const sorot = !!p.badge && /populer|terlaris|rekomendasi/i.test(p.badge);
    const rinci = h(
      'div',
      { class: 'paket-rinci' },
      h('div', { class: 'baris' }, h('span', null, t('harga.harga')), h('span', null, Format.rupiah(p.price))),
      h('div', { class: 'baris' }, h('span', null, t('harga.biaya')), h('span', null, Format.rupiah(p.fee))),
      h(
        'div',
        { class: 'baris' },
        h('span', null, t('harga.total')),
        h('strong', { class: 'angka' }, Format.rupiah(p.total)),
      ),
    );
    const isi = [
      h(
        'div',
        { class: 'paket-atas' },
        h('span', { class: 'paket-nama' }, p.name),
        p.badge ? h('span', { class: `lencana ${sorot ? 'lencana-merek' : ''}` }, p.badge) : null,
      ),
      h('div', { class: 'paket-harga' }, Format.rupiah(p.price)),
      h(
        'div',
        { class: 'paket-terima' },
        `${t('harga.diterima')}: `,
        h('strong', null, p.display_value),
        p.bonus_tokens > 0
          ? h('span', { class: 'lencana lencana-sukses', style: { marginLeft: '6px' } }, t('harga.bonus'))
          : null,
      ),
      rinci,
    ];
    if (opsi.aksi === 'pilih') {
      return h(
        'button',
        {
          type: 'button',
          class: 'kartu paket paket-pilih',
          'aria-pressed': String(!!opsi.terpilih),
          onclick: opsi.onPilih,
          dataset: { slug: p.slug },
        },
        isi,
      );
    }
    const tujuan = `dasbor/isi-saldo/?paket=${encodeURIComponent(p.slug)}`;
    const href = ctx.toko.auth.isLoggedIn() ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`);
    return h(
      'article',
      { class: `kartu paket${sorot ? ' paket-sorot' : ''}` },
      isi,
      h('a', { class: `tombol ${sorot ? 'tombol-utama' : ''} tombol-penuh`, href }, t('harga.beli')),
    );
  }

  /** Token sederhana untuk pewarnaan kode: [teks, kelas?]. */
  function contohKode(baseUrl, model, kunci) {
    const k = kunci || 'KUNCI_API_ANDA';
    return {
      Python: [
        ['from', 'k1'],
        [' openai '],
        ['import', 'k1'],
        [' OpenAI\n\nklien = OpenAI(\n    base_url='],
        [`"${baseUrl}"`, 'k2'],
        [',\n    api_key='],
        [`"${k}"`, 'k2'],
        [',\n)\njawab = klien.chat.completions.create(\n    model='],
        [`"${model}"`, 'k2'],
        [',\n    messages=[{'],
        ['"role"', 'k2'],
        [': '],
        ['"user"', 'k2'],
        [', '],
        ['"content"', 'k2'],
        [': '],
        ['"Halo!"', 'k2'],
        ['}],\n)\n'],
        ['print', 'k1'],
        ['(jawab.choices[0].message.content)'],
      ],
      JavaScript: [
        ['import', 'k1'],
        [' OpenAI '],
        ['from', 'k1'],
        [' '],
        ["'openai'", 'k2'],
        [';\n\n'],
        ['const', 'k1'],
        [' klien = '],
        ['new', 'k1'],
        [' OpenAI({\n  baseURL: '],
        [`'${baseUrl}'`, 'k2'],
        [',\n  apiKey: '],
        [`'${k}'`, 'k2'],
        [',\n});\n'],
        ['const', 'k1'],
        [' jawab = '],
        ['await', 'k1'],
        [' klien.chat.completions.create({\n  model: '],
        [`'${model}'`, 'k2'],
        [",\n  messages: [{ role: 'user', content: 'Halo!' }],\n});\nconsole.log(jawab.choices[0].message.content);"],
      ],
      cURL: [
        ['curl', 'k1'],
        [` ${baseUrl}/chat/completions \\\n  -H `],
        [`"Authorization: Bearer ${k}"`, 'k2'],
        [' \\\n  -H '],
        ['"Content-Type: application/json"', 'k2'],
        [' \\\n  -d '],
        [`'{"model": "${model}", "messages": [{"role": "user", "content": "Halo!"}]}'`, 'k2'],
      ],
    };
  }

  /** Blok kode bertab dengan tombol salin. contoh = { Label: token[] }. */
  function blokKode(contoh, judul) {
    const nama = Object.keys(contoh);
    let aktif = nama[0];
    const pre = h('pre', { tabindex: '0' });
    const teksPolos = (n) => contoh[n].map((x) => x[0]).join('');
    const isiPre = () => {
      Situs.ganti(
        pre,
        h(
          'code',
          null,
          contoh[aktif].map(([teks, kelas]) => (kelas ? h('span', { class: kelas }, teks) : teks)),
        ),
      );
    };
    const tab = nama.map((n) =>
      h(
        'button',
        {
          type: 'button',
          class: 'kode-tab',
          role: 'tab',
          'aria-selected': String(n === aktif),
          onclick: (e) => {
            aktif = n;
            for (const x of tab) x.setAttribute('aria-selected', String(x === e.currentTarget));
            isiPre();
          },
        },
        n,
      ),
    );
    const tombolSalin = h(
      'button',
      { type: 'button', class: 'kode-salin', onclick: (e) => salin(teksPolos(aktif), e.currentTarget) },
      ikon('salin', 'ikon-kecil'),
      h('span', null, t('umum.salin')),
    );
    isiPre();
    return h(
      'div',
      { class: 'kode' },
      h(
        'div',
        { class: 'kode-kepala' },
        judul ? h('span', { class: 'kode-judul' }, judul) : null,
        h('div', { role: 'tablist', style: { display: 'flex', gap: '2px' } }, tab),
        tombolSalin,
      ),
      pre,
    );
  }

  /** Model teks pertama yang bisa dipakai semua pelanggan (untuk contoh kode). */
  function modelContoh(models) {
    const teks = (models || []).filter((m) => (m.kind || 'text') === 'text');
    return (teks.find((m) => !m.requires_purchase) || teks[0] || (models || [])[0] || { id: 'nama-model' }).id;
  }

  /**
   * Isian form berlabel. Mengembalikan { el, input, galat(teks) }.
   * opsi: id, label, type, autocomplete, bantu, required, minlength, maxlength, inputmode, value, sandi (tombol tampil)
   */
  function isian(opsi) {
    const idBantu = `${opsi.id}-bantu`;
    const idGalat = `${opsi.id}-galat`;
    const input = h('input', {
      class: 'input',
      id: opsi.id,
      name: opsi.name || opsi.id,
      type: opsi.type || 'text',
      autocomplete: opsi.autocomplete || null,
      required: opsi.required !== false,
      minlength: opsi.minlength || null,
      maxlength: opsi.maxlength || null,
      inputmode: opsi.inputmode || null,
      pattern: opsi.pattern || null,
      placeholder: opsi.placeholder || null,
      'aria-describedby': opsi.bantu ? idBantu : null,
    });
    if (opsi.value !== undefined && opsi.value !== null) input.value = opsi.value;
    const galatEl = h('div', { class: 'isian-galat', id: idGalat, hidden: true });
    let kontrol = input;
    if (opsi.sandi) {
      const tombol = h(
        'button',
        { type: 'button', 'aria-label': t('masuk.tampil_sandi'), 'aria-pressed': 'false' },
        ikon('mata', 'ikon-kecil'),
      );
      tombol.addEventListener('click', () => {
        const tampil = input.type === 'password';
        input.type = tampil ? 'text' : 'password';
        tombol.setAttribute('aria-pressed', String(tampil));
        tombol.setAttribute('aria-label', tampil ? t('masuk.sembunyi_sandi') : t('masuk.tampil_sandi'));
        Situs.ganti(tombol, ikon(tampil ? 'mata_tutup' : 'mata', 'ikon-kecil'));
      });
      kontrol = h('div', { class: 'isian-sandi' }, input, tombol);
    }
    const el = h(
      'div',
      { class: 'isian' },
      h('label', { for: opsi.id }, opsi.label),
      kontrol,
      opsi.bantu ? h('div', { class: 'isian-bantu', id: idBantu }, opsi.bantu) : null,
      galatEl,
    );
    function galat(teks) {
      galatEl.textContent = teks || '';
      galatEl.hidden = !teks;
      if (teks) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', idGalat);
      } else {
        input.removeAttribute('aria-invalid');
        input.setAttribute('aria-describedby', opsi.bantu ? idBantu : '');
      }
    }
    input.addEventListener('input', () => galat(''));
    return { el, input, galat };
  }

  /** Kotak pesan (galat/sukses/info) yang bisa diisi ulang. */
  function kotakPesan() {
    const el = h('div', { 'aria-live': 'polite' });
    return {
      el,
      tampil(jenis, teks) {
        if (!teks) {
          Situs.ganti(el);
          return;
        }
        const ik = { galat: 'peringatan', sukses: 'centang', info: 'info', peringatan: 'peringatan' }[jenis] || 'info';
        Situs.ganti(
          el,
          h(
            'div',
            { class: `pesan pesan-${jenis}`, role: jenis === 'galat' ? 'alert' : null },
            ikon(ik, 'ikon-kecil'),
            h('span', null, teks),
          ),
        );
      },
    };
  }

  /** Bingkai halaman masuk/daftar/dll. */
  /** Bonus akun baru dari panel mitra (halaman Daftar & Masuk); null bila tidak ada / kuota habis. */
  function kotakBonus(store) {
    const b = Konfigurasi.bonusDaftar(store);
    return b
      ? h(
          'div',
          { class: 'pesan pesan-info', style: { marginBottom: '16px' } },
          ikon('hadiah', 'ikon-kecil'),
          h('span', null, h('strong', null, b.title), h('br'), [b.text, b.quota_text].filter(Boolean).join('. ')),
        )
      : null;
  }

  function kartuAuth(judul, sub, ...isi) {
    return h(
      'div',
      { class: 'auth' },
      h(
        'div',
        { class: 'kartu' },
        h('div', { class: 'kartu-isi' }, h('h1', null, judul), sub ? h('p', { class: 'auth-sub' }, sub) : null, isi),
      ),
    );
  }

  /** Terapkan galat 422 per isian; kembalikan true bila ada yang cocok. */
  function galatIsian(e, peta) {
    const f = Galat.perIsian(e);
    let ada = false;
    for (const [k, v] of Object.entries(f)) {
      if (peta[k]) {
        peta[k].galat(v);
        ada = true;
      }
    }
    return ada;
  }

  /** Grafik batang sederhana dari usage.by_day (tanpa pustaka). */
  function grafikBatang(perHari, satuan) {
    const data = (perHari || []).map((d) => ({ date: d.date, tokens: Number(d.tokens) || 0 }));
    const maks = Math.max(1, ...data.map((d) => d.tokens));
    const fmtTgl = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
    const label = (iso) => (iso ? fmtTgl.format(new Date(`${iso}T00:00:00`)) : '');
    const kosong = data.every((d) => d.tokens === 0);
    return h(
      'figure',
      { style: { margin: '0', position: 'relative' } },
      kosong ? h('div', { class: 'grafik-kosong' }, t('pemakaian.kosong')) : null,
      h(
        'div',
        { class: 'grafik', role: 'img', 'aria-label': satuan || '' },
        data.map((d) =>
          h(
            'div',
            {
              class: 'grafik-batang',
              title: `${label(d.date)}: ${Format.angka(d.tokens)} token`,
              dataset: { kosong: String(d.tokens === 0) },
            },
            h('span', { style: { height: `${Math.max(2, Math.round((d.tokens / maks) * 100))}%` } }),
          ),
        ),
      ),
      data.length
        ? h(
            'figcaption',
            { class: 'grafik-sumbu' },
            h('span', null, label(data[0].date)),
            h('span', null, label(data[data.length - 1].date)),
          )
        : null,
    );
  }

  /** Baris pesanan untuk daftar (ringkasan & riwayat). */
  function barisPesanan(o) {
    const tujuan = tautan(`dasbor/tagihan/?id=${o.id}`);
    return h(
      'li',
      null,
      h(
        'div',
        { class: 'daftar-utama' },
        h('a', { class: 'daftar-tautan', href: tujuan }, h('strong', null, t('riwayat.pesanan', { id: o.id }))),
        h('span', null, `${Format.tanggalJam(o.created_at)}${o.display_value ? ` · ${o.display_value}` : ''}`),
      ),
      h('div', { class: 'daftar-kanan' }, h('strong', null, Format.rupiah(o.total)), Situs.lencanaStatus(o.status)),
      o.status === 'pending'
        ? h('a', { class: 'tombol tombol-kecil tombol-utama', href: tujuan }, t('riwayat.lanjut_bayar'))
        : null,
    );
  }

  /** Judul halaman dasbor + aksi kanan. */
  function judulDasbor(judul, sub, ...aksi) {
    return h(
      'div',
      { class: 'dasbor-judul' },
      h('div', null, h('h1', null, judul), sub ? h('p', null, sub) : null),
      aksi.length ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, aksi) : null,
    );
  }

  /** Banner "verifikasi email dulu". */
  function bannerVerifikasi() {
    return h(
      'div',
      { class: 'pesan pesan-peringatan', role: 'note', style: { alignItems: 'center', flexWrap: 'wrap' } },
      ikon('surat', 'ikon-kecil'),
      h(
        'span',
        { style: { flex: '1', minWidth: '200px' } },
        h('strong', null, t('dasbor.verifikasi_judul')),
        ' ',
        t('dasbor.verifikasi_isi'),
      ),
      h('a', { class: 'tombol tombol-kecil', href: tautan('verifikasi/') }, t('dasbor.verifikasi_tombol')),
    );
  }

  /* ---------- v1.1: komponen etalase & dasbor ---------- */

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, ...anak) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
    for (const a of anak) if (a !== null && a !== undefined) el.append(a instanceof Node ? a : String(a));
    return el;
  }

  /** Kotak ikon jenis model (Teks, Gambar, …). */
  function ikonJenis(j, merek) {
    return h(
      'span',
      { class: `ikon-kotak${merek ? ' ikon-kotak-merek' : ''}`, 'aria-hidden': 'true' },
      ikon(Katalog.IKON_JENIS[j] || 'model'),
    );
  }

  /** Harga ringkas sebuah model: { nilai: 'Rp28', satuan: 'per 1 jt token masuk' } atau null. */
  function hargaRingkas(m) {
    if (Katalog.media(m)) return { nilai: Format.rupiah(m.price), satuan: m.unit_label || '' };
    if (typeof m.input_per_million === 'number')
      return { nilai: Format.rupiah(m.input_per_million), satuan: t('model.per_jt') };
    if (typeof m.output_per_million === 'number')
      return { nilai: Format.rupiah(m.output_per_million), satuan: t('model.per_jt') };
    return null;
  }

  /** Baris salin: label kecil + nilai mono + tombol salin. */
  function salinBaris(label, nilai, kelas) {
    return h(
      'div',
      { class: kelas || 'salin-baris' },
      h('small', null, label),
      h('code', { title: nilai }, nilai),
      h(
        'button',
        {
          type: 'button',
          class: kelas === 'sambung-baris' ? 'tombol-salin-ikon' : 'tombol tombol-kecil',
          'aria-label': `${t('umum.salin')} ${label}`,
          onclick: (e) => salin(nilai, e.currentTarget),
        },
        ikon('salin', 'ikon-kecil'),
        kelas === 'sambung-baris' ? null : h('span', null, t('umum.salin')),
      ),
    );
  }

  /**
   * Blok kode interaktif: pilihan endpoint (opsional) + tab bahasa + salin. Isi dibuat Katalog.kode.
   * opsi: { base, jenis: [['text', model], ['image', model], …], awal, opsiKode(jenis) → {durasi, rasio, suara} }
   */
  function kodeInteraktif(opsi) {
    const BAHASA = [
      ['curl', 'cURL'],
      ['python', 'Python'],
      ['js', 'JavaScript'],
    ];
    const daftar = (opsi.jenis || []).filter(([, m]) => m);
    let jenisAktif = opsi.awal && daftar.some(([j]) => j === opsi.awal) ? opsi.awal : daftar[0]?.[0] || 'text';
    let bahasa = opsi.bahasa || 'python';
    const pre = h('pre', { tabindex: '0' });
    const teksSekarang = () => {
      const m = daftar.find(([j]) => j === jenisAktif)?.[1];
      return Katalog.kode(jenisAktif, bahasa, {
        base: opsi.base,
        model: m?.id || 'nama-model',
        ...(opsi.opsiKode?.(jenisAktif, m) || {}),
      });
    };
    const isiPre = () => {
      Situs.ganti(
        pre,
        h(
          'code',
          null,
          Katalog.warnai(teksSekarang(), bahasa).map(([x, k]) => (k ? h('span', { class: k }, x) : x)),
        ),
      );
    };
    const tabBahasa = BAHASA.map(([k, label]) =>
      h(
        'button',
        {
          type: 'button',
          class: 'kode-tab',
          role: 'tab',
          'aria-selected': String(k === bahasa),
          dataset: { bahasa: k },
          onclick: () => {
            bahasa = k;
            for (const x of tabBahasa) x.setAttribute('aria-selected', String(x.dataset.bahasa === k));
            isiPre();
          },
        },
        label,
      ),
    );
    const chipJenis =
      daftar.length > 1
        ? daftar.map(([j]) =>
            h(
              'button',
              {
                type: 'button',
                class: 'chip',
                'aria-pressed': String(j === jenisAktif),
                onclick: (e) => {
                  jenisAktif = j;
                  for (const c of chipJenis) c.setAttribute('aria-pressed', String(c === e.currentTarget));
                  isiPre();
                },
              },
              ikon(Katalog.IKON_JENIS[j]),
              t(`etalase.endpoint.${j}`),
            ),
          )
        : null;
    isiPre();
    return h(
      'div',
      { class: 'kode-interaktif' },
      chipJenis
        ? h('div', { class: 'kode-endpoint', role: 'group', 'aria-label': t('etalase.endpoint_label') }, chipJenis)
        : null,
      h(
        'div',
        { class: 'kode' },
        h(
          'div',
          { class: 'kode-kepala' },
          opsi.judul ? h('span', { class: 'kode-judul' }, opsi.judul) : null,
          h('div', { role: 'tablist', style: { display: 'flex', gap: '2px' } }, tabBahasa),
          h(
            'button',
            { type: 'button', class: 'kode-salin', onclick: (e) => salin(teksSekarang(), e.currentTarget) },
            ikon('salin', 'ikon-kecil'),
            h('span', null, t('umum.salin')),
          ),
        ),
        pre,
      ),
    );
  }

  /** Skala sumbu "bagus" (0, 500, 1.000, …). */
  function skalaBagus(maks) {
    if (maks <= 0) return { atas: 1, langkah: 1 };
    const kasar = maks / 5;
    const p = 10 ** Math.floor(Math.log10(kasar));
    const langkah = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= kasar) || 10 * p;
    return { atas: Math.ceil(maks / langkah) * langkah, langkah };
  }

  /**
   * Grafik batang SVG pemakaian per hari. data = [{ date, nilai, label }] (nilai angka, label teks tooltip).
   * Tanpa pustaka; teks lewat textContent.
   */
  function grafikHarian(data, opsi = {}) {
    const W = 1000;
    const H = 240;
    const kiri = 0;
    const bawah = 0;
    const atasPad = 8;
    const maks = Math.max(0, ...data.map((d) => d.nilai));
    if (!data.length || maks <= 0) return h('div', { class: 'grafik-kosong' }, t('pemakaian.kosong'));
    const { atas, langkah } = skalaBagus(maks);
    const tinggi = H - bawah - atasPad;
    const lebar = W - kiri - 8;
    const slot = lebar / data.length;
    const lb = Math.max(2, Math.min(28, slot * 0.62));
    const fmtSumbu = opsi.sumbu || ((n) => Format.angka(n));
    const fmtTgl = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
    const tgl = (iso) => (iso ? fmtTgl.format(new Date(`${iso}T00:00:00`)) : '');
    const g = svg('svg', {
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: 'none',
      role: 'img',
      'aria-label': opsi.label || '',
    });
    for (let v = 0; v <= atas + 1e-9; v += langkah) {
      const y = atasPad + tinggi - (v / atas) * tinggi;
      g.append(
        svg('line', { class: 'garis-bantu', x1: kiri, x2: W, y1: y, y2: y, 'vector-effect': 'non-scaling-stroke' }),
      );
    }
    const wadah = h('div', { class: 'grafik-svg' });
    const area = h('div', { class: 'grafik-area' });
    const sumbuY = h('div', { class: 'grafik-sumbu-y', 'aria-hidden': 'true' });
    const sumbuX = h('div', { class: 'grafik-sumbu-x', 'aria-hidden': 'true' });
    for (let v = 0; v <= atas + 1e-9; v += langkah) {
      sumbuY.append(h('span', { style: { bottom: `${(((v / atas) * tinggi + bawah) / H) * 100}%` } }, fmtSumbu(v)));
    }
    const tip = h('div', { class: 'grafik-tip', hidden: true });
    let aktif = null;
    const tampilTip = (d, rect, x) => {
      if (aktif) aktif.classList.remove('aktif');
      aktif = rect;
      rect.classList.add('aktif');
      Situs.ganti(tip, tgl(d.date), h('strong', null, d.label));
      tip.hidden = false;
      tip.style.left = `${(x / W) * 100}%`;
      // Dekat tepi: geser kotak ke dalam agar tidak terpotong.
      const tx = x / W > 0.82 ? '-100%' : x / W < 0.18 ? '0%' : '-50%';
      tip.style.transform = `translate(${tx}, -110%)`;
      tip.style.top = `${Math.max(0, (Number(rect.getAttribute('y')) / H) * 100)}%`;
    };
    data.forEach((d, i) => {
      const x = kiri + slot * i + (slot - lb) / 2;
      const hh = d.nilai > 0 ? Math.max(2, (d.nilai / atas) * tinggi) : 2;
      const r = svg('rect', {
        class: d.nilai > 0 ? 'batang' : 'batang batang-kosong',
        x,
        y: atasPad + tinggi - hh,
        width: lb,
        height: hh,
        rx: Math.min(3, lb / 3),
        tabindex: d.nilai > 0 ? 0 : null,
      });
      r.append(svg('title', null, `${tgl(d.date)}: ${d.label}`));
      r.addEventListener('mouseenter', () => tampilTip(d, r, x + lb / 2));
      r.addEventListener('focus', () => tampilTip(d, r, x + lb / 2));
      g.append(r);
    });
    // Label tanggal: ±5 titik merata.
    const n = data.length;
    const titik = n <= 7 ? data.map((_, i) => i) : [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4));
    for (const i of [...new Set(titik)]) {
      sumbuX.append(h('span', { style: { left: `${((kiri + slot * i + slot / 2) / W) * 100}%` } }, tgl(data[i].date)));
    }
    g.addEventListener('mouseleave', () => {
      tip.hidden = true;
      if (aktif) aktif.classList.remove('aktif');
    });
    // Sorot hari tertinggi saat awal agar tooltip tidak kosong (seperti mockup); di HP tidak, agar ringkasan tak tertutup.
    requestAnimationFrame(() => {
      if (window.innerWidth <= 640) return;
      let iMaks = 0;
      data.forEach((d, i) => {
        if (d.nilai >= data[iMaks].nilai) iMaks = i;
      });
      const r = g.querySelectorAll('rect')[iMaks];
      if (r) tampilTip(data[iMaks], r, kiri + slot * iMaks + slot / 2);
    });
    area.append(sumbuY, g, sumbuX, tip);
    wadah.append(area);
    return wadah;
  }

  /** Data per hari dari /me/usage: Rupiah bila server mengirim (v1.1), selain itu token. */
  function dataHarian(u) {
    const pakaiRp = (u.by_day || []).some((d) => typeof d.rupiah === 'number');
    return {
      rupiah: pakaiRp,
      data: (u.by_day || []).map((d) => {
        const nilai = pakaiRp ? Number(d.rupiah) || 0 : Number(d.tokens) || 0;
        return {
          date: d.date,
          nilai,
          label: d.display || (pakaiRp ? Format.rupiah(nilai) : `${Format.angka(nilai)} token`),
        };
      }),
    };
  }

  /** Tabel pesanan ringkas (Pesanan · Status · Tanggal · Total). */
  function tabelPesanan(orders, namaPaket, opsi = {}) {
    return h(
      'div',
      { class: 'tabel-bungkus' },
      h(
        'table',
        { class: `tabel tabel-hp${opsi.ringkas ? ' tabel-ringkas' : ''}` },
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            h('th', { scope: 'col' }, t('riwayat.kol_pesanan')),
            h('th', { scope: 'col' }, t('riwayat.kol_status')),
            h('th', { scope: 'col' }, t('riwayat.kol_tanggal')),
            h('th', { scope: 'col', class: 'kanan' }, t('riwayat.kol_total')),
          ),
        ),
        h(
          'tbody',
          null,
          orders.map((o) => {
            const tujuan = tautan(`dasbor/tagihan/?id=${o.id}`);
            const nama = o.title
              ? o.title
              : o.package
                ? t('riwayat.paket_nama', { nama: namaPaket?.[o.package] || o.package })
                : t('riwayat.nominal_bebas');
            return h(
              'tr',
              null,
              h(
                'td',
                null,
                h('a', { href: tujuan, class: 'tebal', style: { color: 'inherit' } }, nama),
                h(
                  'span',
                  { class: 'tabel-sub' },
                  `#${o.id}${o.display_value ? ` · ${t('riwayat.saldo_nilai', { nilai: o.display_value })}` : ''}`,
                ),
              ),
              h(
                'td',
                { 'data-label': t('riwayat.kol_status') },
                h('span', { class: `status status-${o.status}` }, t(`riwayat.status.${o.status}`)),
              ),
              h('td', { 'data-label': t('riwayat.kol_tanggal'), class: 'redup' }, Format.tanggal(o.created_at)),
              h(
                'td',
                { class: 'kanan', 'data-label': t('riwayat.kol_total') },
                h('strong', null, Format.rupiah(o.total)),
                o.status === 'pending'
                  ? h(
                      'a',
                      { class: 'tombol tombol-kecil tombol-utama', href: tujuan, style: { marginLeft: '10px' } },
                      t('riwayat.lanjut_bayar'),
                    )
                  : null,
              ),
            );
          }),
        ),
      ),
    );
  }

  /** Persen bonus saldo paket (perkiraan tampilan): saldo diterima ÷ harga − 1. null bila tak bisa dihitung. */
  function bonusPersen(p) {
    // Toko bersatuan token bisa mengirim balance_value 0 (nilai Rupiah tak diketahui) → tanpa bonus.
    if (typeof p.balance_value !== 'number' || p.balance_value <= 0 || !p.price) return null;
    return Math.max(0, Math.round((p.balance_value / p.price - 1) * 100));
  }

  /**
   * Tabel paket (Paket · Bayar · Saldo diterima · Bonus · Beli) + samping: nominal bebas & cek kupon.
   * data = hasil toko.store.packages() (untuk custom_amount, coupons_enabled).
   */
  function tabelPaket(paket, ctx, data) {
    const masuk = ctx.toko.auth.isLoggedIn();
    const ajak = (tujuan) => (masuk ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`));
    const maksBonus = Math.max(1, ...paket.map((p) => bonusPersen(p) || 0));
    const sorot = (p) => !!p.badge && /populer|terlaris|rekomendasi/i.test(p.badge);
    const lencana = (p) =>
      p.badge ? h('span', { class: `lencana${sorot(p) ? ' lencana-merek' : ''}` }, p.badge) : null;
    const meter = (p) => {
      const b = bonusPersen(p);
      return h(
        'div',
        { class: 'bonus' },
        h(
          'div',
          { class: 'bonus-meter' },
          h('span', { style: { width: `${b ? Math.max(6, (b / maksBonus) * 100) : 0}%` } }),
        ),
        h('b', { class: b ? 'ada' : null }, b === null ? '-' : b ? `+${b}%` : '0%'),
      );
    };
    const beli = (p) =>
      h(
        'a',
        {
          class: `tombol tombol-kecil${sorot(p) ? ' tombol-utama' : ''}`,
          href: ajak(`dasbor/isi-saldo/?paket=${encodeURIComponent(p.slug)}`),
          'aria-label': `${t('harga.beli')} ${p.name}`,
        },
        t('harga.beli_singkat'),
      );
    const tabel = h(
      'div',
      { class: 'kartu paket-tabel' },
      h(
        'div',
        { class: 'tabel-bungkus' },
        h(
          'table',
          { class: 'tabel' },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', { scope: 'col' }, t('harga.kol_paket')),
              h('th', { scope: 'col' }, t('harga.kol_bayar')),
              h('th', { scope: 'col' }, t('harga.kol_saldo')),
              h('th', { scope: 'col' }, t('harga.kol_bonus')),
              h('th', { scope: 'col', class: 'sempit' }, h('span', { class: 'sr-only' }, t('harga.beli'))),
            ),
          ),
          h(
            'tbody',
            null,
            paket.map((p) =>
              h(
                'tr',
                null,
                h('td', null, h('span', { class: 'paket-nama' }, p.name, lencana(p))),
                h('td', { class: 'angka' }, Format.rupiah(p.price)),
                h('td', { class: 'angka' }, p.display_value),
                h('td', null, meter(p)),
                h('td', { class: 'sempit' }, beli(p)),
              ),
            ),
          ),
        ),
      ),
      h(
        'ul',
        { class: 'paket-hp' },
        paket.map((p) => {
          const b = bonusPersen(p);
          return h(
            'li',
            null,
            h('span', { class: 'paket-nama' }, p.name, lencana(p)),
            h('span', { class: 'kanan tebal' }, b ? `+${b}%` : ''),
            h('small', null, t('harga.saldo_x', { nilai: p.display_value })),
            h(
              'span',
              { class: 'kanan' },
              h('small', null, `${t('harga.kol_bayar')} `),
              h('strong', null, Format.rupiah(p.price)),
            ),
            h('span', { style: { gridColumn: '1 / -1', marginTop: '8px' } }, beli(p)),
          );
        }),
      ),
    );

    const samping = [];
    const bebas = ctx.store.features?.custom_amount !== false ? data?.custom_amount : null;
    if (bebas) {
      const input = h('input', {
        class: 'input',
        type: 'number',
        inputmode: 'numeric',
        min: bebas.min,
        max: bebas.max,
        step: bebas.step || 1000,
        placeholder: Format.rupiah(Math.max(bebas.min, 25000)),
        'aria-label': t('isi_saldo.bebas_isian'),
      });
      samping.push(
        h(
          'section',
          null,
          h('h3', null, t('harga.bebas_judul')),
          h('p', null, t('harga.bebas_sub', { min: Format.rupiah(bebas.min), maks: Format.rupiah(bebas.max) })),
          input,
          h(
            'button',
            {
              type: 'button',
              class: 'tombol tombol-penuh',
              onclick: () => {
                const n = Number(input.value);
                const tujuan = `dasbor/isi-saldo/?bebas=1${n ? `&nominal=${Math.round(n)}` : ''}`;
                location.assign(ajak(tujuan));
              },
            },
            t('harga.bebas_tombol_singkat'),
          ),
        ),
      );
    }
    if (data?.coupons_enabled) {
      const kode = h('input', {
        class: 'input',
        autocomplete: 'off',
        maxlength: 40,
        placeholder: t('harga.kupon_placeholder'),
        'aria-label': t('harga.kupon_isian'),
      });
      const pilih = h(
        'select',
        { class: 'input', 'aria-label': t('harga.kupon_paket') },
        paket.map((p) => h('option', { value: p.slug }, `${p.name} · ${Format.rupiah(p.price)}`)),
      );
      const hasil = h('div', { 'aria-live': 'polite' });
      const tombol = h('button', { class: 'tombol tombol-penuh', type: 'submit' }, t('harga.kupon_cek'));
      samping.push(
        h(
          'form',
          {
            onsubmit: async (e) => {
              e.preventDefault();
              if (!kode.value.trim()) return kode.focus();
              const pulih = Situs.sibuk(tombol);
              Situs.ganti(hasil);
              try {
                const r = await ctx.toko.store.checkCoupon(kode.value.trim(), pilih.value);
                Situs.ganti(
                  hasil,
                  h(
                    'div',
                    { class: `pesan ${r.valid ? 'pesan-sukses' : 'pesan-galat'}` },
                    ikon(r.valid ? 'centang' : 'info', 'ikon-kecil'),
                    h(
                      'span',
                      null,
                      r.valid
                        ? t('harga.kupon_berlaku', { total: Format.rupiah(r.total) })
                        : r.message || t('harga.kupon_tidak'),
                    ),
                  ),
                );
              } catch (err) {
                Situs.ganti(
                  hasil,
                  h(
                    'div',
                    { class: 'pesan pesan-galat' },
                    ikon('peringatan', 'ikon-kecil'),
                    h('span', null, Galat.pesan(err)),
                  ),
                );
              } finally {
                pulih();
              }
            },
          },
          h(
            'section',
            null,
            h('h3', null, t('harga.kupon_judul')),
            h('p', null, t('harga.kupon_sub')),
            kode,
            pilih,
            hasil,
            tombol,
          ),
        ),
      );
    }
    return h(
      'div',
      { class: samping.length ? 'paket-tata' : '' },
      tabel,
      samping.length ? h('aside', { class: 'kartu paket-samping' }, samping) : null,
    );
  }

  window.Komponen = {
    kartuPaket,
    contohKode,
    blokKode,
    modelContoh,
    isian,
    kotakPesan,
    kartuAuth,
    kotakBonus,
    galatIsian,
    grafikBatang,
    barisPesanan,
    judulDasbor,
    bannerVerifikasi,
    svg,
    ikonJenis,
    hargaRingkas,
    salinBaris,
    kodeInteraktif,
    skalaBagus,
    grafikHarian,
    dataHarian,
    tabelPesanan,
    bonusPersen,
    tabelPaket,
  };
})();
