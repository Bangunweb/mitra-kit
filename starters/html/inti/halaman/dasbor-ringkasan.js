/* INTI — jangan diedit. Dasbor/Ringkasan: saldo, perkiraan hari, aksi cepat, pesanan terakhir, pemakaian 7 hari. */
Situs.halaman('dasbor-ringkasan', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;
  const awal = toko.auth.session()?.customer;

  ganti(
    isi,
    Komponen.judulDasbor(t('dasbor.halo', { nama: awal?.name || '' }), t('dasbor.sub')),
    Situs.memuat(3),
    Situs.memuat(4),
  );

  async function muat() {
    let pelanggan;
    let pesanan;
    let pakai;
    try {
      [pelanggan, pesanan, pakai] = await Promise.all([
        toko.me.get(),
        toko.orders.list({ limit: 5 }),
        toko.me.usage({ days: 7 }).catch(() => null),
      ]);
    } catch (e) {
      ganti(
        isi,
        Komponen.judulDasbor(t('dasbor.halo', { nama: awal?.name || '' }), t('dasbor.sub')),
        Situs.kotakGalat(e, muat),
      );
      return;
    }
    const b = pelanggan.balance || {};
    const saldo = h(
      'div',
      { class: 'kartu kartu-isi saldo' },
      h(
        'div',
        null,
        h('div', { class: 'saldo-label' }, t('dasbor.saldo')),
        h('div', { class: 'saldo-angka', 'data-uji': 'saldo' }, b.display || Format.angka(b.tokens)),
        h(
          'p',
          { class: 'saldo-sub' },
          b.days_left === null || b.days_left === undefined
            ? t('dasbor.perkiraan_kosong')
            : b.days_left > 365 // server membatasi ke 366 = "lebih dari setahun"
              ? t('dasbor.perkiraan_lama')
              : t('dasbor.perkiraan', { hari: Format.angka(b.days_left) }),
        ),
      ),
      h(
        'div',
        { class: 'saldo-aksi' },
        h(
          'a',
          { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') },
          ikon('tambah', 'ikon-kecil'),
          t('dasbor.isi_saldo'),
        ),
        h('a', { class: 'tombol', href: tautan('dasbor/kunci/') }, t('dasbor.buat_kunci')),
      ),
    );

    const statistik = pakai
      ? h(
          'div',
          { class: 'kartu statistik' },
          h('div', null, h('span', null, t('dasbor.permintaan')), h('strong', null, Format.angka(pakai.requests))),
          h('div', null, h('span', null, t('dasbor.token')), h('strong', null, Format.ringkas(pakai.tokens))),
          h('div', null, h('span', null, t('dasbor.biaya')), h('strong', null, pakai.display || '-')),
        )
      : null;

    const aksi = h(
      'div',
      { class: 'aksi-cepat' },
      [
        ['dasbor/isi-saldo/', 'isi', 'dasbor.aksi.isi'],
        ['dasbor/kunci/', 'kunci', 'dasbor.aksi.kunci'],
        ['dasbor/chat/', 'chat', 'dasbor.aksi.chat'],
        ['model/', 'model', 'dasbor.aksi.model'],
      ].map(([j, i, k]) => h('a', { href: tautan(j) }, ikon(i), t(k))),
    );

    const kartuPesanan = h(
      'section',
      { class: 'kartu' },
      h(
        'div',
        { class: 'kartu-kepala' },
        h('h2', null, t('dasbor.pesanan_terakhir')),
        pesanan.orders.length
          ? h('a', { href: tautan('dasbor/riwayat/'), class: 'kecil' }, t('dasbor.lihat_semua'))
          : null,
      ),
      pesanan.orders.length
        ? h('ul', { class: 'daftar' }, pesanan.orders.map(Komponen.barisPesanan))
        : h(
            'div',
            { class: 'kosong' },
            ikon('riwayat'),
            h('strong', null, t('dasbor.belum_pesanan')),
            h('span', null, t('dasbor.belum_pesanan_sub')),
            h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
          ),
    );

    const kartuPakai = pakai
      ? h(
          'section',
          { class: 'kartu' },
          h(
            'div',
            { class: 'kartu-kepala' },
            h('h2', null, t('dasbor.pemakaian_7')),
            h('a', { href: tautan('dasbor/pemakaian/'), class: 'kecil' }, t('dasbor.lihat_semua')),
          ),
          h('div', { class: 'kartu-isi' }, Komponen.grafikBatang(pakai.by_day, t('dasbor.pemakaian_7'))),
        )
      : null;

    ganti(
      isi,
      Komponen.judulDasbor(t('dasbor.halo', { nama: pelanggan.name }), t('dasbor.sub')),
      pelanggan.email_verified ? null : Komponen.bannerVerifikasi(),
      saldo,
      statistik,
      aksi,
      h('div', { class: 'grid-2', style: { alignItems: 'start' } }, kartuPesanan, kartuPakai),
    );
  }

  await muat();
});
