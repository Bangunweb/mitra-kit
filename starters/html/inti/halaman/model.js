/* INTI — jangan diedit. Daftar model AI: filter jenis + cari, harga per 1 juta token.
 * Daftar panjang dipotong BATAS baris (tombol "Tampilkan semua"); kolom Konteks hanya tampil bila sebagian besar model punya datanya. */
Situs.halaman('model', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko } = ctx;

  const kepalaHalaman = h(
    'section',
    { class: 'judul-halaman' },
    h('div', { class: 'wadah' }, h('h1', null, t('model.judul')), h('p', null, t('model.sub'))),
  );
  const badan = h('div', { class: 'wadah' }, Situs.memuat(6));
  ganti(isi, kepalaHalaman, badan);

  const BATAS = 30;
  let models = [];
  let jenis = 'semua';
  let cari = '';
  let semua = false;
  let adaKonteks = false;

  const filter = h('div', { class: 'filter', role: 'group', 'aria-label': t('model.kol_jenis') });
  const kotakCari = h('input', {
    class: 'input',
    type: 'search',
    placeholder: t('model.cari'),
    'aria-label': t('model.cari'),
    style: { maxWidth: '280px', minHeight: '40px' },
    oninput: (e) => {
      cari = e.target.value.trim().toLowerCase();
      gambarTabel();
    },
  });
  const jumlah = h('span', { class: 'redup kecil' });
  const tubuh = h('tbody');
  const kosong = h('div', { class: 'kosong', hidden: true }, ikon('cari'), h('span', null, t('model.kosong')));

  function gambarFilter() {
    const ada = [...new Set(models.map((m) => m.kind || 'text'))];
    const pilihan = ['semua', ...['text', 'image', 'audio', 'video', 'embedding'].filter((k) => ada.includes(k))];
    ganti(
      filter,
      pilihan.map((k) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(k === jenis),
            onclick: () => {
              jenis = k;
              semua = false;
              gambarFilter();
              gambarTabel();
            },
          },
          k === 'semua' ? t('model.semua') : t(`model.jenis.${k}`),
        ),
      ),
    );
  }

  function gambarTabel() {
    const tampil = models.filter(
      (m) =>
        (jenis === 'semua' || (m.kind || 'text') === jenis) &&
        (!cari || `${m.name} ${m.id} ${m.family || ''}`.toLowerCase().includes(cari)),
    );
    jumlah.textContent = t('model.jumlah', { n: Format.angka(tampil.length) });
    kosong.hidden = tampil.length > 0;
    const potong = !semua && !cari && tampil.length > BATAS;
    lagi.hidden = !potong;
    tombolLagi.textContent = t('model.tampilkan_semua', { n: Format.angka(tampil.length) });
    ganti(
      tubuh,
      (potong ? tampil.slice(0, BATAS) : tampil).map((m) =>
        h(
          'tr',
          null,
          h(
            'td',
            null,
            h('span', { class: 'tabel-model-nama' }, m.name),
            m.requires_purchase
              ? h('span', { class: 'lencana', style: { marginLeft: '8px' } }, t('model.khusus_pembeli'))
              : null,
            h('span', { class: 'tabel-model-id' }, m.id),
          ),
          h('td', { 'data-label': t('model.kol_jenis') }, t(`model.jenis.${m.kind || 'text'}`)),
          h('td', { class: 'kanan', 'data-label': t('model.kol_masuk') }, harga(m.input_per_million)),
          h('td', { class: 'kanan', 'data-label': t('model.kol_keluar') }, harga(m.output_per_million)),
          adaKonteks
            ? h(
                'td',
                { class: 'kanan', 'data-label': t('model.kol_konteks') },
                m.context ? Format.ringkas(m.context) : '-',
              )
            : null,
        ),
      ),
    );
  }

  const tombolLagi = h('button', {
    type: 'button',
    class: 'tombol',
    onclick: () => {
      semua = true;
      gambarTabel();
    },
  });
  const lagi = h('div', { class: 'kartu-kaki', hidden: true, style: { textAlign: 'center' } }, tombolLagi);

  function harga(n) {
    return n === null || n === undefined ? '-' : Format.rupiah(n);
  }

  async function muat() {
    ganti(badan, Situs.memuat(6));
    try {
      models = await toko.store.models();
    } catch (e) {
      ganti(badan, Situs.kotakGalat(e, muat));
      return;
    }
    adaKonteks = models.filter((m) => m.context).length * 2 >= models.length;
    gambarFilter();
    gambarTabel();
    ganti(
      badan,
      h(
        'div',
        { class: 'kartu' },
        h(
          'div',
          { class: 'kartu-kepala', style: { flexWrap: 'wrap' } },
          filter,
          h(
            'div',
            { style: { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' } },
            jumlah,
            kotakCari,
          ),
        ),
        h(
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
                h('th', { scope: 'col' }, t('model.kol_model')),
                h('th', { scope: 'col' }, t('model.kol_jenis')),
                h('th', { scope: 'col', class: 'kanan' }, t('model.kol_masuk')),
                h('th', { scope: 'col', class: 'kanan' }, t('model.kol_keluar')),
                adaKonteks ? h('th', { scope: 'col', class: 'kanan' }, t('model.kol_konteks')) : null,
              ),
            ),
            tubuh,
          ),
        ),
        lagi,
        kosong,
      ),
    );
  }

  await muat();
});
