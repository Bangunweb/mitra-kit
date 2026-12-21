/* INTI — jangan diedit. Harga: tabel paket (bonus saldo), nominal bebas, cek kupon, dan harga mulai per jenis model. */
Situs.halaman('harga', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;

  const kepalaHalaman = h(
    'section',
    { class: 'judul-halaman' },
    h('div', { class: 'wadah' }, h('div', null, h('h1', null, t('harga.judul')), h('p', null, t('harga.sub')))),
  );
  const badan = h('div', { class: 'wadah', style: { display: 'grid', gap: '40px' } }, Situs.memuat(4));
  ganti(isi, kepalaHalaman, badan);

  async function muat() {
    ganti(badan, Situs.memuat(4));
    let data;
    let models = [];
    try {
      [data, models] = await Promise.all([toko.store.packages(), toko.store.models().catch(() => [])]);
    } catch (e) {
      ganti(badan, Situs.kotakGalat(e, muat));
      return;
    }
    const perJenis = Katalog.hitungPerJenis(models);
    const termurah = Katalog.termurahPerJenis(models);
    const jenis = Katalog.URUTAN.filter((j) => termurah[j] && j !== 'embedding');
    ganti(
      badan,
      data.packages.length
        ? Komponen.tabelPaket(data.packages, ctx, data)
        : h('div', { class: 'kartu kosong' }, ikon('tag'), h('span', null, t('harga.kosong'))),
      jenis.length
        ? h(
            'section',
            null,
            h(
              'div',
              { class: 'seksi-kepala', style: { marginBottom: '20px' } },
              h(
                'div',
                null,
                h('h2', { class: 'judul-seksi' }, t('harga.per_jenis_judul')),
                h('p', null, t('harga.per_jenis_sub')),
              ),
              h('a', { class: 'tautan-panah', href: tautan('model/') }, t('beranda.semua_model'), ikon('panah')),
            ),
            h(
              'div',
              { class: 'kisi-model' },
              jenis.map((j) => {
                const m = termurah[j];
                const hr = Komponen.hargaRingkas(m);
                return h(
                  'a',
                  { class: 'kartu-model', href: tautan(`model/?jenis=${j}`) },
                  h(
                    'div',
                    { class: 'kartu-model-atas' },
                    Komponen.ikonJenis(j, true),
                    h('span', { class: 'lencana' }, t('beranda.n_model', { n: Format.angka(perJenis[j]) })),
                  ),
                  h('h3', null, t(`beranda.jenis_judul.${j}`)),
                  h('span', { class: 'redup kecil' }, t('harga.mulai_dari', { model: m.name })),
                  h(
                    'div',
                    { class: 'kartu-model-harga', style: { gridTemplateColumns: '1fr' } },
                    h('div', null, h('small', null, hr?.satuan || ''), h('strong', null, hr?.nilai || '-')),
                  ),
                );
              }),
            ),
          )
        : null,
      h(
        'p',
        { class: 'redup kecil' },
        typeof ctx.store.payment_fee_percent === 'number'
          ? t('beranda.biaya_qris', { persen: String(ctx.store.payment_fee_percent).replace('.', ',') })
          : t('beranda.biaya_qris_umum'),
      ),
    );
  }

  await muat();
});
