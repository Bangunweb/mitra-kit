/* INTI — jangan diedit. Pemakaian 7/30/90 hari: ringkasan, grafik per hari, tabel per model. */
Situs.halaman('dasbor-pemakaian', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko } = ctx;
  const PILIHAN = [7, 30, 90];
  let hari = 7;
  const badan = h('div', { style: { display: 'grid', gap: '20px' } });
  const filter = h('div', { class: 'filter', role: 'group', 'aria-label': t('pemakaian.judul') });

  function gambarFilter() {
    ganti(
      filter,
      PILIHAN.map((n) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(n === hari),
            onclick: () => {
              hari = n;
              gambarFilter();
              muat();
            },
          },
          t('pemakaian.hari', { n }),
        ),
      ),
    );
  }

  async function muat() {
    ganti(badan, Situs.memuat(4));
    let u;
    try {
      u = await toko.me.usage({ days: hari });
    } catch (e) {
      ganti(badan, Situs.kotakGalat(e, muat));
      return;
    }
    const model = [...(u.by_model || [])].sort((a, b) => (b.tokens || 0) - (a.tokens || 0));
    ganti(
      badan,
      h(
        'div',
        { class: 'kartu statistik' },
        h('div', null, h('span', null, t('pemakaian.total_token')), h('strong', null, Format.angka(u.tokens))),
        h('div', null, h('span', null, t('pemakaian.permintaan')), h('strong', null, Format.angka(u.requests))),
        h('div', null, h('span', null, t('pemakaian.biaya')), h('strong', null, u.display || '-')),
      ),
      h(
        'section',
        { class: 'kartu' },
        h('div', { class: 'kartu-kepala' }, h('h2', null, t('pemakaian.per_hari'))),
        h('div', { class: 'kartu-isi' }, Komponen.grafikBatang(u.by_day, t('pemakaian.per_hari'))),
      ),
      h(
        'section',
        { class: 'kartu' },
        h('div', { class: 'kartu-kepala' }, h('h2', null, t('pemakaian.per_model'))),
        model.length
          ? h(
              'div',
              { class: 'tabel-bungkus' },
              h(
                'table',
                { class: 'tabel tabel-hp' },
                h(
                  'thead',
                  null,
                  h(
                    'tr',
                    null,
                    h('th', { scope: 'col' }, t('pemakaian.kol_model')),
                    h('th', { scope: 'col', class: 'kanan' }, t('pemakaian.kol_permintaan')),
                    h('th', { scope: 'col', class: 'kanan' }, t('pemakaian.kol_token')),
                  ),
                ),
                h(
                  'tbody',
                  null,
                  model.map((m) =>
                    h(
                      'tr',
                      null,
                      h('td', null, h('span', { class: 'mono' }, m.model || '-')),
                      h(
                        'td',
                        { class: 'kanan', 'data-label': t('pemakaian.kol_permintaan') },
                        Format.angka(m.requests || 0),
                      ),
                      h('td', { class: 'kanan', 'data-label': t('pemakaian.kol_token') }, Format.angka(m.tokens || 0)),
                    ),
                  ),
                ),
              ),
            )
          : h('div', { class: 'kosong' }, ikon('grafik'), h('span', null, t('pemakaian.kosong'))),
      ),
    );
  }

  gambarFilter();
  ganti(isi, Komponen.judulDasbor(t('pemakaian.judul'), t('pemakaian.sub'), filter), badan);
  await muat();
});
