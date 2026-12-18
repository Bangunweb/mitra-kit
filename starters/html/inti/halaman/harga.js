/* INTI — jangan diedit. Harga: semua paket, nominal bebas, cek kupon. */
Situs.halaman('harga', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;

  const kepalaHalaman = h(
    'section',
    { class: 'judul-halaman' },
    h('div', { class: 'wadah' }, h('h1', null, t('harga.judul')), h('p', null, t('harga.sub'))),
  );
  const badan = h('div', { class: 'wadah', style: { display: 'grid', gap: '28px' } }, Situs.memuat(4));
  ganti(isi, kepalaHalaman, badan);

  async function muat() {
    ganti(badan, Situs.memuat(4));
    let data;
    try {
      data = await toko.store.packages();
    } catch (e) {
      ganti(badan, Situs.kotakGalat(e, muat));
      return;
    }
    const masuk = toko.auth.isLoggedIn();
    const grid = data.packages.length
      ? h(
          'div',
          { class: 'grid-paket' },
          data.packages.map((p) => Komponen.kartuPaket(p, ctx)),
        )
      : h('div', { class: 'kartu kosong' }, ikon('tag'), h('span', null, t('harga.kosong')));

    const tambahan = [];
    const bebas = data.custom_amount;
    if (bebas && ctx.store.features?.custom_amount !== false) {
      const tujuan = 'dasbor/isi-saldo/?bebas=1';
      tambahan.push(
        h(
          'div',
          { class: 'kartu kartu-isi' },
          h('h2', { style: { fontSize: '18px' } }, t('harga.bebas_judul')),
          h(
            'p',
            { class: 'redup', style: { margin: '6px 0 18px' } },
            t('harga.bebas_sub', { min: Format.rupiah(bebas.min), maks: Format.rupiah(bebas.max) }),
          ),
          h(
            'a',
            { class: 'tombol', href: masuk ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`) },
            t('harga.bebas_tombol'),
            ikon('panah', 'ikon-kecil'),
          ),
        ),
      );
    }
    if (data.coupons_enabled && data.packages.length) tambahan.push(formKupon(data.packages));

    ganti(badan, grid, tambahan.length ? h('div', { class: 'grid-2' }, tambahan) : null);
  }

  function formKupon(paket) {
    const kode = h('input', {
      class: 'input',
      id: 'kupon',
      name: 'kupon',
      autocomplete: 'off',
      required: true,
      maxlength: 40,
    });
    const pilih = h(
      'select',
      { class: 'input', id: 'kupon-paket', name: 'paket' },
      paket.map((p) => h('option', { value: p.slug }, `${p.name} · ${Format.rupiah(p.price)}`)),
    );
    const hasil = h('div', { 'aria-live': 'polite' });
    const tombol = h('button', { class: 'tombol', type: 'submit' }, t('harga.kupon_cek'));
    return h(
      'form',
      {
        class: 'kartu kartu-isi form',
        onsubmit: async (e) => {
          e.preventDefault();
          const pulih = Situs.sibuk(tombol);
          ganti(hasil);
          try {
            const r = await toko.store.checkCoupon(kode.value.trim(), pilih.value);
            ganti(
              hasil,
              r.valid
                ? h(
                    'div',
                    { class: 'pesan pesan-sukses' },
                    ikon('centang', 'ikon-kecil'),
                    h('span', null, t('harga.kupon_berlaku', { total: Format.rupiah(r.total) })),
                  )
                : h(
                    'div',
                    { class: 'pesan pesan-galat' },
                    ikon('info', 'ikon-kecil'),
                    h('span', null, r.message || t('harga.kupon_tidak')),
                  ),
            );
          } catch (err) {
            ganti(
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
        'div',
        null,
        h('h2', { style: { fontSize: '18px' } }, t('harga.kupon_judul')),
        h('p', { class: 'redup', style: { marginTop: '6px' } }, t('harga.kupon_sub')),
      ),
      h(
        'div',
        { class: 'grid-2', style: { gap: '12px' } },
        h('div', { class: 'isian' }, h('label', { for: 'kupon' }, t('harga.kupon_isian')), kode),
        h('div', { class: 'isian' }, h('label', { for: 'kupon-paket' }, t('harga.kupon_paket')), pilih),
      ),
      hasil,
      h('div', null, tombol),
    );
  }

  await muat();
});
