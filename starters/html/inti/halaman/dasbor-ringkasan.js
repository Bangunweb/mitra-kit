/* INTI — jangan diedit. Dasbor/Ringkasan: saldo + perkiraan hari, pemakaian 7 hari, kunci aktif, grafik harian
 * 7/30/90 hari (Rupiah bila server mengirim), model terbanyak, pesanan terakhir, sambungkan aplikasi. */
Situs.halaman('dasbor-ringkasan', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, store } = ctx;
  const awal = toko.auth.session()?.customer;
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;

  const judul = (nama) =>
    Komponen.judulDasbor(
      t('dasbor.halo', { nama: String(nama || '').split(' ')[0] }),
      t('dasbor.sub_v2'),
      h(
        'a',
        { class: 'tombol sembunyi-hp-kecil', href: tautan('dasbor/chat/') },
        ikon('chat', 'ikon-kecil'),
        t('dasbor.buka_playground'),
      ),
    );
  ganti(isi, judul(awal?.name), Situs.memuat(3), Situs.memuat(5));

  async function muat() {
    let pelanggan;
    let pesanan;
    let pakai7;
    let kunci;
    let models;
    let paket;
    try {
      [pelanggan, pesanan, pakai7, kunci, models, paket] = await Promise.all([
        ctx.ambilPelanggan(),
        toko.orders.list({ limit: 4 }),
        toko.me.usage({ days: 7 }).catch(() => null),
        toko.keys.list().catch(() => null),
        toko.store.models().catch(() => []),
        toko.store.packages().catch(() => ({ packages: [] })),
      ]);
    } catch (e) {
      ganti(isi, judul(awal?.name), Situs.kotakGalat(e, muat));
      return;
    }
    const perId = new Map(models.map((m) => [m.id, m]));
    const namaPaket = Object.fromEntries((paket.packages || []).map((p) => [p.slug, p.name]));
    const b = pelanggan.balance || {};

    /* --- kartu statistik --- */
    const kartuSaldo = h(
      'section',
      { class: 'kartu stat' },
      h('div', { class: 'stat-label' }, ikon('dompet'), t('dasbor.saldo')),
      h('div', { class: 'stat-angka', 'data-uji': 'saldo' }, b.display || Format.angka(b.tokens)),
      h(
        'p',
        { class: 'stat-sub' },
        b.days_left === null || b.days_left === undefined
          ? t('dasbor.perkiraan_kosong')
          : b.days_left > 365
            ? t('dasbor.perkiraan_lama')
            : t('dasbor.perkiraan_v2', { hari: Format.angka(b.days_left) }),
      ),
      h(
        'div',
        { class: 'stat-aksi' },
        h('a', { class: 'tombol tombol-utama tombol-kecil', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
        h('a', { class: 'tombol tombol-kecil', href: tautan('harga/') }, t('dasbor.lihat_paket')),
      ),
    );
    const jumlahModel7 = (pakai7?.by_model || []).filter((m) => (m.requests || 0) > 0 || (m.tokens || 0) > 0).length;
    const kartuPakai = h(
      'section',
      { class: 'kartu stat' },
      h('div', { class: 'stat-label' }, ikon('grafik'), t('dasbor.pemakaian_7')),
      h(
        'div',
        { class: 'stat-angka' },
        pakai7 ? (typeof pakai7.rupiah === 'number' ? Format.rupiah(pakai7.rupiah) : pakai7.display || '-') : '-',
      ),
      h(
        'p',
        { class: 'stat-sub' },
        pakai7
          ? t('dasbor.ringkas_7', { permintaan: Format.angka(pakai7.requests), model: Format.angka(jumlahModel7) })
          : t('umum.gagal_muat'),
      ),
    );
    const kartuKunci = h(
      'section',
      { class: 'kartu stat sembunyi-hp-kecil' },
      h('div', { class: 'stat-label' }, ikon('kunci'), t('dasbor.kunci_aktif')),
      h('div', { class: 'stat-angka' }, kunci ? Format.angka(kunci.length) : '-'),
      h('p', { class: 'stat-sub' }, t('dasbor.dari_batas', { n: 50 })),
      h('a', { class: 'tautan-panah', href: tautan('dasbor/kunci/') }, t('dasbor.kelola_kunci'), ikon('panah')),
    );

    /* --- grafik harian --- */
    let hari = 30;
    const segmen = h('div', { class: 'segmen', role: 'group', 'aria-label': t('dasbor.pemakaian_harian') });
    const isiGrafik = h('div', null, Situs.memuat(4));
    function gambarSegmen() {
      ganti(
        segmen,
        [7, 30, 90].map((n) =>
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(n === hari),
              onclick: () => {
                hari = n;
                gambarSegmen();
                muatGrafik();
              },
            },
            t('pemakaian.hari', { n }),
          ),
        ),
      );
    }
    let nomorMinta = 0;
    async function muatGrafik() {
      const nomor = ++nomorMinta;
      ganti(isiGrafik, h('div', { style: { padding: '22px' } }, Situs.memuat(4)));
      let u;
      try {
        u = hari === 7 && pakai7 ? pakai7 : await toko.me.usage({ days: hari });
        if (nomor !== nomorMinta) return; // jawaban usang (pilihan hari sudah diganti)
      } catch (e) {
        if (nomor !== nomorMinta) return;
        ganti(isiGrafik, h('div', { style: { padding: '22px' } }, Situs.kotakGalat(e, muatGrafik)));
        return;
      }
      const { rupiah, data } = Komponen.dataHarian(u);
      const total = data.reduce((a, d) => a + d.nilai, 0);
      const tertinggi = Math.max(0, ...data.map((d) => d.nilai));
      const fmt = (n) => (rupiah ? Format.rupiah(Math.round(n)) : `${Format.ringkas(n)} token`);
      ganti(
        isiGrafik,
        h(
          'div',
          { class: 'grafik-ringkas' },
          h(
            'div',
            null,
            h('small', null, t('dasbor.total_n', { n: hari })),
            h('strong', null, rupiah ? fmt(total) : u.display || fmt(total)),
          ),
          h(
            'div',
            null,
            h('small', null, t('dasbor.rata_hari')),
            h('strong', null, fmt(total / Math.max(1, data.length))),
          ),
          h('div', null, h('small', null, t('dasbor.tertinggi')), h('strong', null, fmt(tertinggi))),
        ),
        Komponen.grafikHarian(data, {
          label: t('dasbor.pemakaian_harian'),
          sumbu: (n) => (rupiah ? Format.angka(n) : Format.ringkas(n)),
        }),
      );
    }
    gambarSegmen();
    const kartuGrafik = h(
      'section',
      { class: 'kartu' },
      h('div', { class: 'kartu-kepala' }, h('h2', null, t('dasbor.pemakaian_harian')), segmen),
      isiGrafik,
    );

    /* --- model terbanyak --- */
    const teratas = [...(pakai7?.by_model || [])]
      .sort((a, b2) => (b2.rupiah ?? b2.tokens ?? 0) - (a.rupiah ?? a.tokens ?? 0))
      .slice(0, 4);
    const maksTeratas = Math.max(1, ...teratas.map((m) => m.rupiah ?? m.tokens ?? 0));
    const kartuTeratas = h(
      'section',
      { class: 'kartu' },
      h(
        'div',
        { class: 'kartu-kepala' },
        h('h2', null, t('dasbor.model_terbanyak')),
        h('span', { class: 'redup kecil' }, t('pemakaian.hari', { n: 7 })),
      ),
      teratas.length
        ? h(
            'ul',
            { class: 'model-teratas' },
            teratas.map((x) => {
              const m = perId.get(x.model);
              const nilai = x.rupiah ?? x.tokens ?? 0;
              return h(
                'li',
                null,
                Katalog.logo(m || { id: x.model, name: x.name || x.model }),
                h('span', { class: 'nama' }, x.name || m?.name || x.model),
                h(
                  'span',
                  { class: 'nilai' },
                  h(
                    'strong',
                    null,
                    typeof x.rupiah === 'number'
                      ? Format.rupiah(x.rupiah)
                      : x.display || `${Format.ringkas(x.tokens)} token`,
                  ),
                  t('dasbor.n_permintaan', { n: Format.angka(x.requests || 0) }),
                ),
                h(
                  'div',
                  { class: 'meter' },
                  h('span', { style: { width: `${Math.max(3, (nilai / maksTeratas) * 100)}%` } }),
                ),
              );
            }),
          )
        : h('div', { class: 'kosong' }, ikon('grafik'), h('span', null, t('pemakaian.kosong'))),
    );

    /* --- pesanan terakhir --- */
    const kartuPesanan = h(
      'section',
      { class: 'kartu' },
      h(
        'div',
        { class: 'kartu-kepala' },
        h('h2', null, t('dasbor.pesanan_terakhir')),
        pesanan.orders.length
          ? h('a', { class: 'tautan-panah', href: tautan('dasbor/riwayat/') }, t('dasbor.semua_riwayat'), ikon('panah'))
          : null,
      ),
      pesanan.orders.length
        ? Komponen.tabelPesanan(pesanan.orders, namaPaket, { ringkas: true })
        : h(
            'div',
            { class: 'kosong' },
            ikon('riwayat'),
            h('strong', null, t('dasbor.belum_pesanan')),
            h('span', null, t('dasbor.belum_pesanan_sub')),
            h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
          ),
    );

    /* --- sambungkan aplikasi --- */
    const contoh = Katalog.contohModel(models, 'text');
    const kunciPertama = kunci?.[0];
    const kartuSambung = h(
      'section',
      { class: 'kartu' },
      h(
        'div',
        { class: 'kartu-isi', style: { paddingBottom: '14px' } },
        h('h2', { style: { fontSize: '17px' } }, t('dasbor.sambung_judul')),
        h('p', { class: 'redup', style: { marginTop: '4px' } }, t('dasbor.sambung_sub')),
      ),
      h(
        'div',
        { class: 'sambung' },
        Komponen.salinBaris(t('beranda.base_url'), baseUrl, 'sambung-baris'),
        kunciPertama
          ? h(
              'div',
              { class: 'sambung-baris' },
              h('small', null, t('dasbor.kunci')),
              h('code', null, `${kunciPertama.masked} · ${kunciPertama.name}`),
              h('span', { class: 'redup kecil' }, t('dasbor.tersamar')),
            )
          : h(
              'a',
              { class: 'sambung-baris', href: tautan('dasbor/kunci/'), style: { color: 'inherit' } },
              h('small', null, t('dasbor.kunci')),
              h('code', null, t('dasbor.belum_kunci')),
              ikon('panah', 'ikon-kecil'),
            ),
        contoh ? Komponen.salinBaris(t('dasbor.model'), contoh.id, 'sambung-baris') : null,
        h(
          'a',
          { class: 'tautan-panah', href: tautan('panduan/#kode'), style: { marginTop: '6px' } },
          t('dasbor.lihat_kode'),
          ikon('panah'),
        ),
      ),
    );

    ganti(
      isi,
      judul(pelanggan.name),
      pelanggan.email_verified ? null : Komponen.bannerVerifikasi(),
      h('div', { class: 'stat-kisi' }, kartuSaldo, kartuPakai, kartuKunci),
      h('div', { class: 'dasbor-dua' }, kartuGrafik, kartuTeratas),
      h('div', { class: 'dasbor-dua' }, kartuPesanan, kartuSambung),
    );
    await muatGrafik();
  }

  await muat();
});
