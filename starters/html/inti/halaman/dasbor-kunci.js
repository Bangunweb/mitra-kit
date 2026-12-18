/* INTI — jangan diedit. Kunci API: daftar, buat (tampil sekali + salin), cabut dengan konfirmasi, contoh kode. */
Situs.halaman('dasbor-kunci', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko, store } = ctx;
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;
  const pelanggan = toko.auth.session()?.customer;

  const daftarEl = h('div');
  const pesanForm = Komponen.kotakPesan();
  const nama = Komponen.isian({
    id: 'nama-kunci',
    label: t('kunci.nama'),
    bantu: t('kunci.nama_bantu'),
    maxlength: 60,
    required: false,
  });
  const batas = Komponen.isian({
    id: 'batas-kunci',
    label: t('kunci.batas'),
    type: 'number',
    inputmode: 'numeric',
    bantu: t('kunci.batas_bantu'),
    required: false,
  });
  batas.input.min = '1';
  const tombolBuat = h(
    'button',
    { class: 'tombol tombol-utama', type: 'submit' },
    ikon('tambah', 'ikon-kecil'),
    t('kunci.buat_tombol'),
  );
  const form = h(
    'form',
    {
      class: 'kartu kartu-isi form',
      onsubmit: async (e) => {
        e.preventDefault();
        pesanForm.tampil();
        const angka = batas.input.value ? Number(batas.input.value) : null;
        if (angka !== null && (!Number.isInteger(angka) || angka < 1)) return batas.galat(t('kunci.batas_bantu'));
        const pulih = Situs.sibuk(tombolBuat);
        try {
          const baru = await toko.keys.create({ name: nama.input.value.trim() || undefined, tokenLimit: angka });
          form.reset();
          tampilKunciBaru(baru);
          await muat();
        } catch (err) {
          if (!Komponen.galatIsian(err, { name: nama, token_limit: batas }))
            pesanForm.tampil(err.code === 'email_unverified' ? 'peringatan' : 'galat', Galat.pesan(err));
        } finally {
          pulih();
        }
      },
    },
    h('h2', { style: { fontSize: '16px' } }, t('kunci.buat')),
    pesanForm.el,
    h('div', { class: 'grid-2', style: { gap: '14px' } }, nama.el, batas.el),
    h('div', null, tombolBuat),
  );

  function tampilKunciBaru(k) {
    const tombolSalin = h(
      'button',
      { type: 'button', class: 'tombol', onclick: (e) => Situs.salin(k.secret, e.currentTarget) },
      ikon('salin', 'ikon-kecil'),
      h('span', null, t('umum.salin')),
    );
    const dlg = Situs.dialog(
      [
        h('h2', null, t('kunci.baru_judul')),
        h('p', { class: 'redup' }, t('kunci.baru_isi')),
        h('div', { class: 'kunci-tampil' }, h('code', { 'data-uji': 'kunci-baru' }, k.secret), tombolSalin),
        h(
          'div',
          { class: 'dialog-aksi' },
          h(
            'button',
            { type: 'button', class: 'tombol tombol-utama', onclick: () => dlg.close() },
            t('kunci.sudah_salin'),
          ),
        ),
      ],
      { label: t('kunci.baru_judul'), tahan: true },
    );
  }

  function barisKunci(k) {
    const pakai = t('kunci.terpakai', { token: Format.angka(k.tokens_used || 0) });
    const batasTeks = k.token_limit
      ? t('kunci.batas_teks', { batas: Format.angka(k.token_limit) })
      : t('kunci.tanpa_batas');
    const tombolCabut = h('button', { type: 'button', class: 'tombol tombol-kecil tombol-bahaya' }, t('kunci.cabut'));
    tombolCabut.addEventListener('click', async () => {
      const ya = await Situs.konfirmasi({
        judul: t('kunci.cabut_tanya', { nama: k.name }),
        isi: t('kunci.cabut_isi'),
        ya: t('kunci.cabut_ya'),
        bahaya: true,
      });
      if (!ya) return;
      const pulih = Situs.sibuk(tombolCabut);
      try {
        await toko.keys.revoke(k.id);
        Situs.toast(t('kunci.dicabut'));
        await muat();
      } catch (e) {
        pulih();
        Situs.toast(Galat.pesan(e), 'galat');
      }
    });
    return h(
      'li',
      null,
      h('div', { class: 'fitur-ikon', style: { width: '38px', height: '38px' } }, ikon('kunci', 'ikon-kecil')),
      h(
        'div',
        { class: 'daftar-utama' },
        h('strong', null, k.name),
        h('span', { class: 'mono' }, k.masked),
        h(
          'span',
          null,
          `${pakai} ${batasTeks} · ${k.last_used_at ? t('kunci.terakhir', { waktu: Format.waktuRelatif(k.last_used_at) }) : t('kunci.belum_dipakai')}`,
        ),
      ),
      tombolCabut,
    );
  }

  async function muat() {
    try {
      const kunci = await toko.keys.list();
      ganti(
        daftarEl,
        kunci.length
          ? h(
              'section',
              { class: 'kartu' },
              h('ul', { class: 'daftar', 'data-uji': 'daftar-kunci' }, kunci.map(barisKunci)),
            )
          : h(
              'div',
              { class: 'kartu kosong' },
              ikon('kunci'),
              h('strong', null, t('kunci.kosong')),
              h('span', null, t('kunci.kosong_sub')),
            ),
      );
    } catch (e) {
      ganti(daftarEl, Situs.kotakGalat(e, muat));
    }
  }

  const alamat = h(
    'div',
    { class: 'isian' },
    h('span', { class: 'label' }, t('kunci.alamat_dasar')),
    h(
      'div',
      { class: 'kunci-tampil' },
      h('code', null, baseUrl),
      h(
        'button',
        { type: 'button', class: 'tombol', onclick: (e) => Situs.salin(baseUrl, e.currentTarget) },
        ikon('salin', 'ikon-kecil'),
        h('span', null, t('umum.salin')),
      ),
    ),
  );

  ganti(
    isi,
    Komponen.judulDasbor(t('kunci.judul'), t('kunci.sub')),
    pelanggan && !pelanggan.email_verified ? Komponen.bannerVerifikasi() : null,
    daftarEl,
    form,
    h(
      'section',
      { class: 'kartu kartu-isi', style: { display: 'grid', gap: '16px' } },
      h('h2', { style: { fontSize: '16px' } }, t('kunci.contoh_judul')),
      alamat,
      Komponen.blokKode(Komponen.contohKode(baseUrl, Komponen.modelContoh(await toko.store.models().catch(() => [])))),
    ),
  );
  ganti(daftarEl, Situs.memuat(3));
  await muat();
});
