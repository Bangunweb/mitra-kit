/* INTI — jangan diedit. Kunci API: daftar (terpakai, batas + meter, terakhir dipakai, dibuat), buat lewat dialog
 * (kunci lengkap tampil SEKALI di kotak atas + salin), cabut dengan konfirmasi, base URL/header, contoh kode, tips. */
Situs.halaman('dasbor-kunci', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko, store } = ctx;
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;
  const pelanggan = toko.auth.session()?.customer;
  const BATAS_KUNCI = 50;

  const sub = h('p', null, t('kunci.sub'));
  const tombolBaru = h(
    'button',
    { type: 'button', class: 'tombol tombol-utama', onclick: () => bukaForm() },
    ikon('tambah', 'ikon-kecil'),
    t('kunci.buat_tombol'),
  );
  const kotakBaru = h('div');
  const daftarEl = h('div', null, Situs.memuat(3));
  let idBaru = null;

  function bukaForm() {
    const pesan = Komponen.kotakPesan();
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
    const tombol = h('button', { class: 'tombol tombol-utama', type: 'submit' }, t('kunci.buat_tombol'));
    const batal = h('button', { class: 'tombol', type: 'button', onclick: () => dlg.close() }, t('umum.batal'));
    const form = h(
      'form',
      {
        class: 'form',
        onsubmit: async (e) => {
          e.preventDefault();
          pesan.tampil();
          const angka = batas.input.value ? Number(batas.input.value) : null;
          if (angka !== null && (!Number.isInteger(angka) || angka < 1)) return batas.galat(t('kunci.batas_bantu'));
          const pulih = Situs.sibuk(tombol);
          try {
            const baru = await toko.keys.create({ name: nama.input.value.trim() || undefined, tokenLimit: angka });
            dlg.close();
            tampilKunciBaru(baru);
            await muat();
          } catch (err) {
            if (!Komponen.galatIsian(err, { name: nama, token_limit: batas }))
              pesan.tampil(err.code === 'email_unverified' ? 'peringatan' : 'galat', Galat.pesan(err));
          } finally {
            pulih();
          }
        },
      },
      h('h2', null, t('kunci.buat')),
      pesan.el,
      nama.el,
      batas.el,
      h('div', { class: 'dialog-aksi' }, batal, tombol),
    );
    const dlg = Situs.dialog(form, { label: t('kunci.buat') });
    nama.input.focus();
  }

  function tampilKunciBaru(k) {
    idBaru = k.id;
    ganti(
      kotakBaru,
      h(
        'section',
        { class: 'kunci-baru', role: 'status' },
        h('span', { class: 'ikon-kotak' }, ikon('centang')),
        h('h2', null, t('kunci.baru_dibuat', { nama: k.name })),
        h('p', null, t('kunci.baru_isi_v2')),
        h(
          'div',
          { class: 'kunci-tampil' },
          h('code', { 'data-uji': 'kunci-baru' }, k.secret),
          h(
            'button',
            {
              type: 'button',
              class: 'tombol tombol-utama tombol-kecil',
              onclick: (e) => Situs.salin(k.secret, e.currentTarget),
            },
            ikon('salin', 'ikon-kecil'),
            h('span', null, t('kunci.salin_kunci')),
          ),
        ),
      ),
    );
    kotakBaru.scrollIntoView({ block: 'nearest' });
  }

  function cabut(k, tombol) {
    return async () => {
      const ya = await Situs.konfirmasi({
        judul: t('kunci.cabut_tanya', { nama: k.name }),
        isi: t('kunci.cabut_isi'),
        ya: t('kunci.cabut_ya'),
        bahaya: true,
      });
      if (!ya) return;
      const pulih = Situs.sibuk(tombol);
      try {
        await toko.keys.revoke(k.id);
        Situs.toast(t('kunci.dicabut'));
        if (k.id === idBaru) ganti(kotakBaru);
        await muat();
      } catch (e) {
        pulih();
        Situs.toast(Galat.pesan(e), 'galat');
      }
    };
  }

  function barisKunci(k) {
    const tombolCabut = h(
      'button',
      { type: 'button', class: 'tombol-teks-bahaya' },
      ikon('sampah', 'ikon-kecil'),
      t('kunci.cabut'),
    );
    tombolCabut.addEventListener('click', cabut(k, tombolCabut));
    const persen = k.token_limit ? Math.min(100, ((k.tokens_used || 0) / k.token_limit) * 100) : 0;
    return h(
      'tr',
      null,
      h(
        'td',
        null,
        h(
          'strong',
          { class: 'tebal' },
          k.name,
          k.id === idBaru
            ? h('span', { class: 'lencana lencana-merek', style: { marginLeft: '8px' } }, t('kunci.baru'))
            : null,
        ),
        h('span', { class: 'tabel-sub mono' }, k.masked),
      ),
      h(
        'td',
        { 'data-label': t('kunci.kol_terpakai') },
        h('strong', { class: 'angka' }, t('kunci.n_token', { n: Format.ringkas(k.tokens_used || 0) })),
      ),
      h(
        'td',
        { 'data-label': t('kunci.kol_batas') },
        k.token_limit
          ? h(
              'div',
              null,
              h('strong', { class: 'angka' }, t('kunci.n_token', { n: Format.ringkas(k.token_limit) })),
              h('div', { class: 'meter meter-batas' }, h('span', { style: { width: `${persen}%` } })),
            )
          : h(
              'div',
              null,
              h('strong', null, t('kunci.tanpa_batas_v2')),
              h('span', { class: 'tabel-sub' }, t('kunci.pakai_saldo')),
            ),
      ),
      h(
        'td',
        { 'data-label': t('kunci.kol_terakhir'), class: 'redup' },
        k.last_used_at
          ? h(
              'span',
              { class: Date.now() - new Date(k.last_used_at).getTime() < 3600e3 ? 'status status-paid' : '' },
              Format.waktuRelatif(k.last_used_at),
            )
          : t('kunci.belum_dipakai'),
      ),
      h(
        'td',
        { 'data-label': t('kunci.kol_dibuat'), class: 'redup' },
        k.created_at ? Format.tanggal(k.created_at) : '-',
      ),
      h('td', { class: 'kanan tanpa-label' }, tombolCabut),
    );
  }

  async function muat() {
    try {
      const kunci = await toko.keys.list();
      sub.textContent = t('kunci.sub_v2', { n: kunci.length, batas: BATAS_KUNCI });
      ganti(
        daftarEl,
        kunci.length
          ? h(
              'section',
              { class: 'kartu' },
              h(
                'div',
                { class: 'tabel-bungkus' },
                h(
                  'table',
                  { class: 'tabel tabel-hp', 'data-uji': 'daftar-kunci' },
                  h(
                    'thead',
                    null,
                    h(
                      'tr',
                      null,
                      h('th', { scope: 'col' }, t('kunci.kol_nama')),
                      h('th', { scope: 'col' }, t('kunci.kol_terpakai')),
                      h('th', { scope: 'col' }, t('kunci.kol_batas')),
                      h('th', { scope: 'col' }, t('kunci.kol_terakhir')),
                      h('th', { scope: 'col' }, t('kunci.kol_dibuat')),
                      h('th', { scope: 'col', class: 'sempit' }, h('span', { class: 'sr-only' }, t('kunci.cabut'))),
                    ),
                  ),
                  h('tbody', null, kunci.map(barisKunci)),
                ),
              ),
            )
          : h(
              'div',
              { class: 'kartu kosong' },
              ikon('kunci'),
              h('strong', null, t('kunci.kosong')),
              h('span', null, t('kunci.kosong_sub')),
              h(
                'button',
                { type: 'button', class: 'tombol tombol-utama', onclick: () => bukaForm() },
                t('kunci.buat_tombol'),
              ),
            ),
      );
    } catch (e) {
      ganti(daftarEl, Situs.kotakGalat(e, muat));
    }
  }

  const salinKartu = (label, nilai) =>
    h(
      'div',
      { class: 'kartu' },
      h('small', null, label),
      h(
        'div',
        { class: 'isi' },
        h('code', { title: nilai }, nilai),
        h(
          'button',
          {
            type: 'button',
            class: 'tombol-salin-ikon',
            'aria-label': `${t('umum.salin')} ${label}`,
            onclick: (e) => Situs.salin(nilai, e.currentTarget),
          },
          ikon('salin', 'ikon-kecil'),
        ),
      ),
    );
  const models = await toko.store.models().catch(() => []);
  const contoh = Katalog.contohModel(models, 'text');

  ganti(
    isi,
    h('div', { class: 'dasbor-judul' }, h('div', null, h('h1', null, t('kunci.judul')), sub), tombolBaru),
    pelanggan && !pelanggan.email_verified ? Komponen.bannerVerifikasi() : null,
    kotakBaru,
    h(
      'div',
      { class: 'info-kisi' },
      salinKartu(t('kunci.alamat_dasar_v2'), baseUrl),
      salinKartu(t('kunci.header'), 'Authorization: Bearer sk-…'),
      h(
        'div',
        { class: 'kartu' },
        h('small', null, t('kunci.format')),
        h(
          'div',
          { class: 'isi', style: { justifyContent: 'space-between' } },
          h('span', null, t('kunci.kompatibel')),
          h('a', { class: 'tautan-panah', href: Situs.tautan('panduan/') }, t('dasbor.menu.panduan'), ikon('panah')),
        ),
      ),
    ),
    daftarEl,
    h(
      'div',
      { class: 'dasbor-dua' },
      Komponen.kodeInteraktif({ base: baseUrl, jenis: [['text', contoh || { id: 'nama-model' }]], bahasa: 'curl' }),
      h(
        'section',
        { class: 'kartu' },
        h(
          'div',
          { class: 'kartu-isi', style: { paddingBottom: '12px' } },
          h('h2', { style: { fontSize: '17px' } }, t('kunci.aman_judul')),
        ),
        h(
          'ul',
          { class: 'tips' },
          [
            ['perisai', 'kunci.aman_1'],
            ['kunci', 'kunci.aman_2'],
            ['waktu', 'kunci.aman_3'],
          ].map(([i, k]) => h('li', null, ikon(i), h('span', null, t(k)))),
        ),
      ),
    ),
  );
  await muat();
});
