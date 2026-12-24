/* INTI — jangan diedit. Beranda "Etalase": hero cari model + harga mulai per jenis, kisi penyedia berlogo,
 * etalase per jenis, blok developer (kode multi-endpoint), tabel paket + nominal bebas + kupon, kalkulator biaya,
 * tiga langkah, FAQ, ajakan. Semua angka dari API; bonus paket dan kalkulator hanya perkiraan tampilan. */
Situs.halaman('beranda', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, store } = ctx;

  // Paket & model dimuat paralel; kegagalan salah satunya tidak menggagalkan halaman.
  const [paketHasil, modelHasil] = await Promise.allSettled([toko.store.packages(), toko.store.models()]);
  const dataPaket = paketHasil.status === 'fulfilled' ? paketHasil.value : { packages: [] };
  const paket = dataPaket.packages || [];
  const models = modelHasil.status === 'fulfilled' ? modelHasil.value : [];

  const masuk = toko.auth.isLoggedIn();
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;
  const perJenis = Katalog.hitungPerJenis(models);
  const termurah = Katalog.termurahPerJenis(models);
  const jenisAda = Katalog.URUTAN.filter((j) => perJenis[j]);
  const penyedia = Katalog.kelompokPenyedia(models);
  const bebas = ctx.store.features?.custom_amount !== false ? dataPaket.custom_amount : null;
  const minimum = Math.min(...paket.map((p) => p.price), ...(bebas?.min ? [bebas.min] : []), Number.POSITIVE_INFINITY);
  const ajak = (tujuan) => (masuk ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`));

  /* ---------- hero ---------- */
  const inputCari = h('input', {
    type: 'search',
    name: 'q',
    placeholder: t('beranda.cari_placeholder'),
    'aria-label': t('beranda.cari_placeholder'),
    autocomplete: 'off',
  });
  const hero = h(
    'section',
    { class: 'hero' },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        null,
        h(
          'div',
          { class: 'hero-lencana' },
          models.length
            ? h('span', { class: 'lencana' }, t('beranda.lencana_model', { n: Format.angka(models.length) }))
            : null,
          h('span', { class: 'lencana' }, t('beranda.lencana_openai')),
          h('span', { class: 'lencana' }, t('beranda.lencana_qris')),
        ),
        h('h1', { class: 'hero-judul' }, store.tagline || t('beranda.judul_cadangan')),
        h('p', { class: 'hero-sub' }, store.description || t('beranda.sub_cadangan')),
        models.length
          ? h(
              'form',
              {
                class: 'hero-cari',
                role: 'search',
                onsubmit: (e) => {
                  e.preventDefault();
                  const q = inputCari.value.trim();
                  location.assign(tautan(q ? `model/?q=${encodeURIComponent(q)}` : 'model/'));
                },
              },
              ikon('cari'),
              inputCari,
              h('button', { class: 'tombol tombol-utama tombol-kecil', type: 'submit' }, t('beranda.cari_tombol')),
            )
          : h(
              'div',
              { class: 'hero-aksi' },
              h(
                'a',
                { class: 'tombol tombol-utama tombol-besar', href: tautan(masuk ? 'dasbor/' : 'daftar/') },
                masuk ? t('nav.dasbor') : t('beranda.mulai'),
                ikon('panah', 'ikon-kecil'),
              ),
              h('a', { class: 'tombol tombol-besar', href: tautan('harga/') }, t('beranda.lihat_harga')),
            ),
        jenisAda.length
          ? h(
              'div',
              { class: 'chip-baris' },
              jenisAda.map((j) =>
                h(
                  'a',
                  { class: 'chip', href: tautan(`model/?jenis=${j}`) },
                  ikon(Katalog.IKON_JENIS[j]),
                  t(`model.jenis.${j}`),
                  h('b', null, Format.angka(perJenis[j])),
                ),
              ),
            )
          : null,
        h(
          'ul',
          { class: 'hero-poin' },
          h('li', null, ikon('centang'), t('beranda.poin_daftar')),
          Number.isFinite(minimum)
            ? h('li', null, ikon('centang'), t('beranda.poin_min', { min: Format.rupiah(minimum) }))
            : null,
          h('li', null, ikon('centang'), t('beranda.poin_aktif')),
        ),
      ),
      jenisAda.length ? kartuHargaMulai() : null,
    ),
  );

  function kartuHargaMulai() {
    const baris = jenisAda
      .filter((j) => j !== 'embedding')
      .map((j) => {
        const m = termurah[j];
        const hr = m ? Komponen.hargaRingkas(m) : null;
        return h(
          'li',
          null,
          h(
            'a',
            { href: tautan(`model/?jenis=${j}`) },
            Komponen.ikonJenis(j),
            h(
              'div',
              null,
              h('strong', null, t(`beranda.jenis_judul.${j}`)),
              h('small', null, t('beranda.n_model', { n: Format.angka(perJenis[j]) })),
            ),
            h(
              'div',
              { class: 'harga-mulai-nilai' },
              hr
                ? [h('strong', null, hr.nilai), h('small', null, hr.satuan)]
                : h('span', { class: 'lencana' }, t('beranda.lihat_di_model')),
            ),
          ),
        );
      });
    const biaya = store.payment_fee_percent;
    return h(
      'aside',
      { class: 'kartu harga-mulai', 'aria-label': t('beranda.harga_mulai') },
      h(
        'div',
        { class: 'harga-mulai-kepala' },
        h('span', null, t('beranda.harga_mulai')),
        h('span', null, t('beranda.sudah_final')),
      ),
      h('ul', null, baris),
      h(
        'div',
        { class: 'harga-mulai-kaki' },
        typeof biaya === 'number'
          ? t('beranda.biaya_qris', { persen: String(biaya).replace('.', ',') })
          : t('beranda.biaya_qris_umum'),
      ),
    );
  }

  /* ---------- penyedia ---------- */
  const seksiPenyedia =
    penyedia.length > 1
      ? h(
          'section',
          { class: 'seksi seksi-abu', id: 'penyedia' },
          h(
            'div',
            { class: 'wadah' },
            h(
              'div',
              { class: 'seksi-kepala' },
              h(
                'div',
                null,
                h('span', { class: 'label-seksi' }, t('beranda.penyedia_label')),
                h('h2', { class: 'judul-seksi' }, t('beranda.penyedia_judul', { n: penyedia.length })),
              ),
              h('a', { class: 'tautan-panah', href: tautan('model/') }, t('beranda.semua_model'), ikon('panah')),
            ),
            h(
              'div',
              { class: 'kisi-penyedia' },
              penyedia
                .slice(0, 16)
                .map((p) =>
                  h(
                    'a',
                    { href: tautan(`model/?penyedia=${encodeURIComponent(p.kunci)}`) },
                    Katalog.logo(p),
                    h('div', null, h('strong', null, p.nama), h('small', null, t('beranda.n_model', { n: p.jumlah }))),
                  ),
                ),
            ),
          ),
        )
      : null;

  /* ---------- etalase ---------- */
  const etalaseIsi = h('div');
  let jenisEtalase = jenisAda.includes('text') ? 'text' : jenisAda[0];
  const jenisTab = jenisAda.filter((j) => j !== 'embedding');
  const tabEtalase = h(
    'div',
    { class: 'tab', role: 'group', 'aria-label': t('beranda.etalase_judul') },
    jenisTab.map((j) =>
      h(
        'button',
        {
          type: 'button',
          'aria-pressed': String(j === jenisEtalase),
          dataset: { jenis: j },
          onclick: () => {
            jenisEtalase = j;
            for (const b of tabEtalase.children) b.setAttribute('aria-pressed', String(b.dataset.jenis === j));
            gambarEtalase();
          },
        },
        ikon(Katalog.IKON_JENIS[j]),
        t(`model.jenis.${j}`),
        h('b', null, Format.angka(perJenis[j])),
      ),
    ),
  );

  /** Model unggulan sebuah jenis: satu per penyedia (urutan katalog toko), maksimal n. */
  function unggulan(j, n) {
    const daftar = models.filter((m) => Katalog.jenis(m) === j);
    const sudah = new Set();
    const o = [];
    for (const m of daftar) {
      const k = Katalog.penyedia(m).kunci;
      if (sudah.has(k)) continue;
      sudah.add(k);
      o.push(m);
      if (o.length >= n) break;
    }
    for (const m of daftar) {
      if (o.length >= n) break;
      if (!o.includes(m)) o.push(m);
    }
    return o;
  }

  function batasHemat(j) {
    const harga = models
      .filter((m) => Katalog.jenis(m) === j)
      .map(Katalog.hargaUrut)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    return harga.length >= 8 ? harga[Math.floor(harga.length * 0.25)] : Number.NEGATIVE_INFINITY;
  }

  function kartuModel(m, hemat) {
    const p = Katalog.penyedia(m);
    const lencana = m.requires_purchase
      ? h('span', { class: 'lencana lencana-peringatan' }, t('model.khusus_pembeli'))
      : Katalog.hargaUrut(m) <= hemat
        ? h('span', { class: 'lencana lencana-merek' }, t('model.hemat'))
        : null;
    const media = Katalog.media(m);
    return h(
      'a',
      { class: 'kartu-model', href: Katalog.urlDetail(m), 'aria-label': `${m.name} · ${p.nama || ''}` },
      h('div', { class: 'kartu-model-atas' }, Katalog.logo(m, 'logo-ai-besar'), lencana),
      h('h3', null, m.name),
      h('span', { class: 'mono' }, m.id),
      media
        ? h(
            'div',
            { class: 'kartu-model-harga' },
            h('div', null, h('small', null, t('model.harga')), h('strong', null, Format.rupiah(m.price))),
            h('div', null, h('small', null, t('model.satuan')), h('strong', null, m.unit_label || '-')),
          )
        : h(
            'div',
            { class: 'kartu-model-harga' },
            h('div', null, h('small', null, t('model.masuk')), h('strong', null, hargaAtauStrip(m.input_per_million))),
            h(
              'div',
              null,
              h('small', null, t('model.keluar')),
              h('strong', null, hargaAtauStrip(m.output_per_million)),
            ),
          ),
      media ? null : h('div', { class: 'kartu-model-satuan' }, t('model.per_jt')),
    );
  }

  function hargaAtauStrip(n) {
    return typeof n === 'number' ? Format.rupiah(n) : '-';
  }

  function daftarMedia(j) {
    const daftar = models.filter((m) => Katalog.jenis(m) === j);
    if (!daftar.length) return null;
    return h(
      'section',
      { class: 'kartu daftar-media' },
      h(
        'div',
        { class: 'kartu-kepala' },
        h('h3', null, Komponen.ikonJenis(j), t(`model.jenis.${j}`)),
        h('span', { class: 'lencana' }, t('beranda.n_model', { n: daftar.length })),
      ),
      h(
        'ul',
        null,
        daftar
          .slice(0, 3)
          .map((m) =>
            h(
              'li',
              null,
              h(
                'a',
                { href: Katalog.urlDetail(m) },
                Katalog.logo(m),
                h('span', null, m.name),
                h('strong', null, Format.rupiah(m.price)),
                h('small', null, m.unit_label ? `/${m.unit_label.replace(/^per\s+/i, '')}` : ''),
              ),
            ),
          ),
      ),
      h(
        'div',
        { class: 'kartu-kaki' },
        h(
          'a',
          { class: 'tautan-panah', href: tautan(`model/?jenis=${j}`) },
          t('beranda.lihat_n_jenis', { n: daftar.length, jenis: t(`model.jenis.${j}`).toLowerCase() }),
          ikon('panah'),
        ),
      ),
    );
  }

  function gambarEtalase() {
    const hemat = batasHemat(jenisEtalase);
    const kartu = unggulan(jenisEtalase, 8).map((m) => kartuModel(m, hemat));
    const media = jenisEtalase === 'text' ? ['video', 'music', 'audio'].map(daftarMedia).filter(Boolean) : [];
    ganti(
      etalaseIsi,
      h('div', { class: 'kisi-model' }, kartu),
      media.length ? h('div', { class: 'kisi-media' }, media) : null,
    );
  }

  const seksiEtalase = jenisAda.length
    ? h(
        'section',
        { class: 'seksi', id: 'etalase' },
        h(
          'div',
          { class: 'wadah' },
          h(
            'div',
            { class: 'etalase-kepala' },
            h(
              'div',
              null,
              h('span', { class: 'label-seksi' }, t('beranda.etalase_label')),
              h('h2', { class: 'judul-seksi' }, t('beranda.etalase_judul')),
            ),
            jenisTab.length > 1 ? tabEtalase : null,
          ),
          etalaseIsi,
        ),
      )
    : null;
  if (jenisAda.length) gambarEtalase();

  /* ---------- developer ---------- */
  const jenisKode = ['text', 'image', 'music', 'video', 'audio']
    .filter((j) => perJenis[j])
    .map((j) => [j, Katalog.contohModel(models, j)]);
  const seksiDev = h(
    'section',
    { class: `seksi${seksiPenyedia ? ' seksi-abu' : ''}`, id: 'developer' },
    h(
      'div',
      { class: 'wadah dev' },
      h(
        'div',
        null,
        h('span', { class: 'label-seksi' }, t('beranda.dev_label')),
        h('h2', null, t('beranda.dev_judul')),
        h('p', null, t('beranda.dev_sub')),
        Komponen.salinBaris(t('beranda.base_url'), baseUrl),
        h(
          'ul',
          { class: 'daftar-centang' },
          t('beranda.dev_poin').map((x) => h('li', null, ikon('centang'), x)),
        ),
        h('a', { class: 'tautan-panah', href: tautan('panduan/') }, t('beranda.buka_panduan'), ikon('panah')),
      ),
      Komponen.kodeInteraktif({
        base: baseUrl,
        jenis: jenisKode.length ? jenisKode : [['text', { id: 'nama-model' }]],
        opsiKode: (_j, m) => ({
          durasi: m?.media?.duration_seconds,
          rasio: m?.media?.aspect_ratios?.[0],
          suara: m?.media?.voices?.[0]?.id,
        }),
      }),
    ),
  );

  /* ---------- harga ---------- */
  const seksiHarga = paket.length
    ? h(
        'section',
        { class: 'seksi', id: 'paket' },
        h(
          'div',
          { class: 'wadah' },
          h(
            'div',
            { class: 'seksi-kepala' },
            h(
              'div',
              null,
              h('span', { class: 'label-seksi' }, t('beranda.paket_label')),
              h('h2', { class: 'judul-seksi' }, t('beranda.paket_judul_v2')),
              h('p', null, t('beranda.paket_sub_v2')),
            ),
          ),
          Komponen.tabelPaket(paket, ctx, dataPaket),
        ),
      )
    : null;

  /* ---------- kalkulator + langkah ---------- */
  const seksiKalkulator = h(
    'section',
    { class: 'seksi seksi-abu', id: 'kalkulator' },
    h(
      'div',
      { class: 'wadah', style: { display: 'grid', gap: '16px' } },
      h(
        'div',
        { class: 'seksi-kepala', style: { marginBottom: '20px' } },
        h(
          'div',
          null,
          h('span', { class: 'label-seksi' }, t('beranda.kalkulator_label')),
          h('h2', { class: 'judul-seksi' }, t('beranda.kalkulator_judul')),
          h('p', null, t('beranda.kalkulator_sub')),
        ),
      ),
      kalkulator(),
      h(
        'ol',
        { class: 'langkah' },
        t('beranda.cara').map((c, i) =>
          h(
            'li',
            null,
            h('span', { class: 'langkah-no' }, String(i + 1)),
            h('div', null, h('h3', null, c.judul), h('p', null, c.isi)),
          ),
        ),
      ),
    ),
  );

  function kalkulator() {
    const teks = models
      .filter((m) => Katalog.jenis(m) === 'text' && typeof m.input_per_million === 'number')
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!teks.length) return null;
    const awal = Katalog.contohModel(teks, 'text') || teks[0];
    const pilih = h(
      'select',
      { class: 'input', id: 'kal-model' },
      teks.map((m) => h('option', { value: m.id, selected: m.id === awal.id }, `${m.name} · ${m.id}`)),
    );
    const angka = (id, nilai, label) => {
      const el = h('input', { class: 'input', id, type: 'number', min: '0', step: '1', inputmode: 'numeric' });
      el.value = String(nilai);
      return { el, isian: h('div', { class: 'isian' }, h('label', { for: id }, label), el) };
    };
    const minta = angka('kal-minta', 1000, t('beranda.kal_permintaan'));
    const tin = angka('kal-masuk', 800, t('beranda.kal_masuk'));
    const tout = angka('kal-keluar', 400, t('beranda.kal_keluar'));
    const hari = h('div', { class: 'besar' });
    const bulan = h('strong', { class: 'angka' });
    const cukup = h('span', null);
    const cukupNilai = h('strong', { class: 'angka' });
    const tombolBeli = h('a', { class: 'tombol tombol-utama tombol-penuh' });
    const paketAcuan = paket.filter((p) => typeof p.balance_value === 'number' && p.balance_value > 0);
    function hitung() {
      const m = teks.find((x) => x.id === pilih.value) || awal;
      const n = Math.max(0, Number(minta.el.value) || 0);
      const a = Math.max(0, Number(tin.el.value) || 0);
      const b = Math.max(0, Number(tout.el.value) || 0);
      const perHari = (n * (a * (m.input_per_million || 0) + b * (m.output_per_million || 0))) / 1e6;
      hari.textContent = Format.rupiah(Math.ceil(perHari));
      bulan.textContent = Format.rupiah(Math.ceil(perHari * 30));
      // Paket terkecil yang cukup ±30 hari; bila tak ada, paket terbesar.
      if (paketAcuan?.length) {
        const urut = paketAcuan.slice().sort((x, y) => x.balance_value - y.balance_value);
        const p = urut.find((x) => x.balance_value >= perHari * 30) || urut[urut.length - 1];
        cukup.textContent = t('beranda.kal_cukup', { paket: p.name });
        cukupNilai.textContent =
          perHari > 0 ? t('beranda.kal_hari', { n: Format.angka(Math.floor(p.balance_value / perHari)) }) : '-';
        tombolBeli.href = ajak(`dasbor/isi-saldo/?paket=${encodeURIComponent(p.slug)}`);
        Situs.ganti(tombolBeli, t('beranda.kal_beli', { paket: p.name }), ikon('panah', 'ikon-kecil'));
      }
    }
    for (const el of [pilih, minta.el, tin.el, tout.el]) el.addEventListener('input', hitung);
    hitung();
    return h(
      'div',
      { class: 'kartu kalkulator' },
      h(
        'div',
        null,
        h('div', { class: 'isian' }, h('label', { for: 'kal-model' }, t('beranda.kal_model')), pilih),
        minta.isian,
        h('div', { class: 'grid-2', style: { gap: '14px' } }, tin.isian, tout.isian),
      ),
      h(
        'div',
        { class: 'kalkulator-hasil', 'aria-live': 'polite' },
        h('div', null, h('small', { class: 'redup' }, t('beranda.kal_per_hari')), hari),
        h('div', { class: 'baris' }, h('span', null, t('beranda.kal_30')), bulan),
        h('hr'),
        paketAcuan?.length ? h('div', { class: 'baris' }, cukup, cukupNilai) : null,
        paketAcuan?.length ? tombolBeli : null,
        h('p', { class: 'catatan' }, t('beranda.kal_catatan')),
      ),
    );
  }

  /* ---------- FAQ & ajakan ---------- */
  const ajakan = h(
    'div',
    { class: 'ajakan' },
    h(
      'div',
      null,
      h(
        'h2',
        null,
        Number.isFinite(minimum)
          ? t('beranda.ajakan_judul_min', { min: Format.rupiah(minimum) })
          : t('beranda.ajakan_judul'),
      ),
      h('p', null, t('beranda.ajakan_sub_v2')),
    ),
    h(
      'div',
      { class: 'ajakan-aksi' },
      h(
        'a',
        { class: 'tombol tombol-utama', href: tautan(masuk ? 'dasbor/isi-saldo/' : 'daftar/') },
        masuk ? t('dasbor.isi_saldo') : t('nav.daftar_gratis'),
        ikon('panah', 'ikon-kecil'),
      ),
      h('a', { class: 'tombol', href: tautan('model/') }, t('beranda.lihat_model')),
    ),
  );
  const seksiFaq = h(
    'section',
    { class: 'seksi', id: 'faq' },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        { class: 'seksi-kepala' },
        h(
          'div',
          null,
          h('span', { class: 'label-seksi' }, t('beranda.faq_label')),
          h('h2', { class: 'judul-seksi' }, t('beranda.faq_judul')),
        ),
      ),
      h(
        'div',
        { class: 'faq' },
        t('beranda.faq').map((f, i) =>
          h('details', { open: i === 0 }, h('summary', null, f.t, ikon('tambah')), h('p', null, f.j)),
        ),
      ),
      h('div', { style: { marginTop: '64px' } }, ajakan),
    ),
  );

  // Susunan dari tema/tema.js → beranda.urutan. Ajakan daftar selalu di akhir walau FAQ disembunyikan.
  const bagian = {
    penyedia: seksiPenyedia,
    etalase: seksiEtalase,
    developer: seksiDev,
    paket: seksiHarga,
    kalkulator: seksiKalkulator,
    faq: seksiFaq,
  };
  const urutan = Konfigurasi.bagianBeranda();
  const dipakai = urutan.map((x) => bagian[x]).filter(Boolean);
  if (!urutan.includes('faq')) dipakai.push(h('section', { class: 'seksi' }, h('div', { class: 'wadah' }, ajakan)));
  // Latar abu berselang-seling mengikuti susunan yang dipakai.
  for (const [i, el] of dipakai.entries()) el.classList.toggle('seksi-abu', i % 2 === 0);
  const gambar = Konfigurasi.spanduk();
  const seksiSpanduk = gambar.length
    ? h(
        'section',
        { class: 'spanduk', 'aria-label': t('pengumuman.label') },
        h(
          'div',
          { class: 'wadah' },
          gambar.map((x) => {
            const g = h('img', { src: x.gambar, alt: x.keterangan, loading: 'eager' });
            return x.alamat
              ? h('a', { href: /^https:/.test(x.alamat) ? x.alamat : tautan(x.alamat) }, g)
              : h('div', null, g);
          }),
        ),
      )
    : null;
  ganti(isi, seksiSpanduk, hero, dipakai);

  // Tautan jangkar dari halaman lain (…/#kalkulator): gulir sesudah isi tergambar.
  if (location.hash) {
    const tuju = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (tuju) requestAnimationFrame(() => tuju.scrollIntoView());
  }
});
