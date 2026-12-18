/* INTI — jangan diedit. Beranda: hero, model, cara kerja, keunggulan, paket, contoh kode, FAQ, ajakan. */
Situs.halaman('beranda', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, store } = ctx;

  // Paket & model dimuat paralel; kegagalan salah satunya tidak menggagalkan halaman.
  const [paketHasil, modelHasil] = await Promise.allSettled([toko.store.packages(), toko.store.models()]);
  const paket = paketHasil.status === 'fulfilled' ? paketHasil.value.packages : [];
  const models = modelHasil.status === 'fulfilled' ? modelHasil.value : [];

  const masuk = toko.auth.isLoggedIn();
  const termurah = paket.length ? Math.min(...paket.map((p) => p.price)) : null;
  const keluarga = [
    ...new Set(models.map((m) => m.family).filter((f) => f && !/^(lainnya|lain|other|others)$/i.test(f))),
  ].slice(0, 9);
  const modelKode = Komponen.modelContoh(models);
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;

  const hero = h(
    'section',
    { class: 'hero' },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        null,
        h('h1', { class: 'hero-judul' }, store.tagline || t('beranda.judul_cadangan')),
        h('p', { class: 'hero-sub' }, store.description || t('beranda.sub_cadangan')),
        h(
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
        h(
          'div',
          { class: 'hero-fakta' },
          models.length
            ? h('div', null, h('strong', null, Format.angka(models.length)), h('span', null, t('beranda.fakta_model')))
            : null,
          termurah !== null
            ? h('div', null, h('strong', null, Format.rupiah(termurah)), h('span', null, t('beranda.fakta_mulai')))
            : null,
          h('div', null, h('strong', null, t('beranda.fakta_bayar')), h('span', null, t('beranda.fakta_bayar_sub'))),
        ),
      ),
      Komponen.blokKode(Komponen.contohKode(baseUrl, modelKode), t('beranda.kode_judul')),
    ),
  );

  const pita =
    keluarga.length > 1
      ? h(
          'section',
          { class: 'pita', 'aria-label': t('beranda.pita') },
          h(
            'div',
            { class: 'wadah' },
            h('span', { class: 'pita-label' }, t('beranda.pita')),
            h(
              'div',
              { class: 'pita-isi' },
              keluarga.map((k) => h('span', null, k)),
            ),
          ),
        )
      : null;

  const cara = h(
    'section',
    { class: 'seksi' },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        { class: 'seksi-kepala' },
        h(
          'div',
          null,
          h('span', { class: 'label-seksi' }, t('beranda.cara_label')),
          h('h2', { class: 'judul-seksi' }, t('beranda.cara_judul')),
        ),
      ),
      h(
        'ol',
        { class: 'langkah' },
        t('beranda.cara').map((c) => h('li', null, h('h3', null, c.judul), h('p', null, c.isi))),
      ),
    ),
  );

  const fitur = h(
    'section',
    { class: 'seksi seksi-garis' },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        { class: 'seksi-kepala' },
        h(
          'div',
          null,
          h('span', { class: 'label-seksi' }, t('beranda.fitur_label')),
          h('h2', { class: 'judul-seksi' }, t('beranda.fitur_judul')),
        ),
      ),
      h(
        'div',
        { class: 'grid-3' },
        t('beranda.fitur').map((f) =>
          h(
            'div',
            { class: 'kartu kartu-isi fitur' },
            h('div', { class: 'fitur-ikon' }, ikon(f.ikon)),
            h('h3', null, f.judul),
            h('p', null, f.isi),
          ),
        ),
      ),
    ),
  );

  const daftarPaket = paket.slice(0, 3);
  const seksiPaket = daftarPaket.length
    ? h(
        'section',
        { class: 'seksi seksi-garis', id: 'paket' },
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
              h('h2', { class: 'judul-seksi' }, t('beranda.paket_judul')),
              h('p', null, t('beranda.paket_sub')),
            ),
            h('a', { class: 'tombol', href: tautan('harga/') }, t('beranda.semua_paket'), ikon('panah', 'ikon-kecil')),
          ),
          h(
            'div',
            { class: 'grid-paket' },
            daftarPaket.map((p) => Komponen.kartuPaket(p, ctx)),
          ),
        ),
      )
    : null;

  const faq = h(
    'section',
    { class: 'seksi seksi-garis' },
    h(
      'div',
      { class: 'wadah grid-2', style: { alignItems: 'start' } },
      h(
        'div',
        null,
        h('span', { class: 'label-seksi' }, t('beranda.faq_label')),
        h('h2', { class: 'judul-seksi' }, t('beranda.faq_judul')),
      ),
      h(
        'div',
        { class: 'faq' },
        t('beranda.faq').map((f) => h('details', null, h('summary', null, f.t, ikon('tambah')), h('p', null, f.j))),
      ),
    ),
  );

  const kontak = store.contact || {};
  const tautanKontak = kontak.whatsapp_url
    ? Situs.urlAman(kontak.whatsapp_url)
    : kontak.telegram_bot && /^[A-Za-z0-9_]{3,64}$/.test(kontak.telegram_bot)
      ? `https://t.me/${kontak.telegram_bot}`
      : kontak.email
        ? `mailto:${kontak.email}`
        : null;
  const ajakan = h(
    'section',
    { class: 'seksi', style: { paddingBottom: '0' } },
    h(
      'div',
      { class: 'wadah' },
      h(
        'div',
        { class: 'ajakan' },
        h('div', null, h('h2', null, t('beranda.ajakan_judul')), h('p', null, t('beranda.ajakan_sub'))),
        h(
          'div',
          { class: 'hero-aksi', style: { marginTop: '0' } },
          h(
            'a',
            { class: 'tombol tombol-besar', href: tautan(masuk ? 'dasbor/isi-saldo/' : 'daftar/') },
            masuk ? t('dasbor.isi_saldo') : t('beranda.ajakan_tombol'),
          ),
          tautanKontak
            ? h(
                'a',
                {
                  class: 'tombol tombol-besar tombol-garis-terang',
                  href: tautanKontak,
                  rel: 'noopener',
                  target: '_blank',
                },
                t('beranda.ajakan_kontak'),
              )
            : null,
        ),
      ),
    ),
  );

  ganti(isi, hero, pita, cara, fitur, seksiPaket, faq, ajakan);
});
