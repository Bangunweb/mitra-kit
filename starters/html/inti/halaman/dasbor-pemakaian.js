/* INTI — jangan diedit. Pemakaian 7/30/90 hari: ringkasan (biaya, permintaan, token), grafik per hari, tabel per model. */
Situs.halaman('dasbor-pemakaian', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko } = ctx;
  const PILIHAN = [7, 30, 90];
  let hari = 30;
  const badan = h('div', { style: { display: 'grid', gap: '20px' } });
  const segmen = h('div', { class: 'segmen', role: 'group', 'aria-label': t('pemakaian.judul') });
  const models = await toko.store.models().catch(() => []);
  const perId = new Map(models.map((m) => [m.id, m]));

  function gambarSegmen() {
    ganti(
      segmen,
      PILIHAN.map((n) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(n === hari),
            onclick: () => {
              hari = n;
              gambarSegmen();
              muat();
            },
          },
          t('pemakaian.hari', { n }),
        ),
      ),
    );
  }

  let nomorMinta = 0;
  async function muat() {
    const nomor = ++nomorMinta;
    ganti(badan, Situs.memuat(4));
    let u;
    try {
      u = await toko.me.usage({ days: hari });
      if (nomor !== nomorMinta) return; // jawaban usang
    } catch (e) {
      if (nomor !== nomorMinta) return;
      ganti(badan, Situs.kotakGalat(e, muat));
      return;
    }
    const { rupiah, data } = Komponen.dataHarian(u);
    const model = [...(u.by_model || [])].sort((a, b) => (b.rupiah ?? b.tokens ?? 0) - (a.rupiah ?? a.tokens ?? 0));
    const maks = Math.max(1, ...model.map((m) => m.rupiah ?? m.tokens ?? 0));
    const stat = (ik, label, nilai, sub) =>
      h(
        'section',
        { class: 'kartu stat' },
        h('div', { class: 'stat-label' }, ikon(ik), label),
        h('div', { class: 'stat-angka' }, nilai),
        sub ? h('p', { class: 'stat-sub' }, sub) : null,
      );
    ganti(
      badan,
      h(
        'div',
        { class: 'stat-kisi', style: { gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' } },
        stat(
          'dompet',
          t('pemakaian.biaya'),
          typeof u.rupiah === 'number' ? Format.rupiah(u.rupiah) : u.display || '-',
          t('pemakaian.hari', { n: hari }),
        ),
        stat('chat', t('pemakaian.permintaan'), Format.angka(u.requests)),
        stat('lapis', t('pemakaian.total_token'), Format.ringkas(u.tokens), `${Format.angka(u.tokens)} token`),
      ),
      h(
        'section',
        { class: 'kartu' },
        h('div', { class: 'kartu-kepala' }, h('h2', null, t('pemakaian.per_hari'))),
        Komponen.grafikHarian(data, {
          label: t('pemakaian.per_hari'),
          sumbu: (n) => (rupiah ? Format.angka(n) : Format.ringkas(n)),
        }),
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
                    h('th', { scope: 'col', class: 'kanan' }, t('pemakaian.kol_biaya')),
                  ),
                ),
                h(
                  'tbody',
                  null,
                  model.map((x) => {
                    const m = perId.get(x.model);
                    const nilai = x.rupiah ?? x.tokens ?? 0;
                    return h(
                      'tr',
                      null,
                      h(
                        'td',
                        null,
                        h(
                          'div',
                          { class: 'model-sel' },
                          Katalog.logo(m || { id: x.model, name: x.name || x.model }),
                          h(
                            'div',
                            { style: { flex: '1' } },
                            h('strong', { class: 'tebal' }, x.name || m?.name || x.model || '-'),
                            h('span', { class: 'tabel-sub mono' }, x.model),
                            h(
                              'div',
                              { class: 'meter', style: { marginTop: '6px', maxWidth: '240px' } },
                              h('span', { style: { width: `${Math.max(3, (nilai / maks) * 100)}%` } }),
                            ),
                          ),
                        ),
                      ),
                      h(
                        'td',
                        { class: 'kanan', 'data-label': t('pemakaian.kol_permintaan') },
                        Format.angka(x.requests || 0),
                      ),
                      h('td', { class: 'kanan', 'data-label': t('pemakaian.kol_token') }, Format.angka(x.tokens || 0)),
                      h(
                        'td',
                        { class: 'kanan', 'data-label': t('pemakaian.kol_biaya') },
                        h('strong', null, typeof x.rupiah === 'number' ? Format.rupiah(x.rupiah) : x.display || '-'),
                      ),
                    );
                  }),
                ),
              ),
            )
          : h('div', { class: 'kosong' }, ikon('grafik'), h('span', null, t('pemakaian.kosong'))),
      ),
    );
  }

  gambarSegmen();
  ganti(isi, Komponen.judulDasbor(t('pemakaian.judul'), t('pemakaian.sub_v2'), segmen), badan);
  await muat();
});
