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

  window.Komponen = {
    kartuPaket,
    contohKode,
    blokKode,
    modelContoh,
    isian,
    kotakPesan,
    kartuAuth,
    galatIsian,
    grafikBatang,
    barisPesanan,
    judulDasbor,
    bannerVerifikasi,
  };
})();
