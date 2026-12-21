/* INTI — jangan diedit. Daftar model AI: filter jenis + cari. Teks/gambar: harga per 1 juta token;
 * musik, suara, dan video: harga per satuan (`price` + `unit_label`, mis. "per video") dalam satu sel lebar.
 * Daftar panjang dipotong BATAS baris (tombol "Tampilkan semua"); kolom Konteks hanya tampil bila sebagian besar
 * model yang tampil punya datanya. Server lama tanpa `category`: musik ikut tab Suara (seperti sebelumnya). */
Situs.halaman('model', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko } = ctx;

  const URUTAN = ['text', 'image', 'music', 'audio', 'video', 'embedding'];
  /** Tab sebuah model: musik dipisah dari suara (keduanya kind audio). */
  const kelompok = (m) => {
    const k = m.kind || 'text';
    return k === 'audio' && m.category === 'music' ? 'music' : k;
  };
  /** Model media = punya harga per satuan. */
  const media = (m) => typeof m.price === 'number';

  const sub = h('p', null, t('model.sub'));
  const kepalaHalaman = h(
    'section',
    { class: 'judul-halaman' },
    h('div', { class: 'wadah' }, h('h1', null, t('model.judul')), sub),
  );
  const badan = h('div', { class: 'wadah' }, Situs.memuat(6));
  ganti(isi, kepalaHalaman, badan);

  const BATAS = 30;
  let models = [];
  let jenis = 'semua';
  let cari = '';
  let semua = false;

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
  const kepalaTabel = h('thead');
  const tubuh = h('tbody');
  const kosong = h('div', { class: 'kosong', hidden: true }, ikon('cari'), h('span', null, t('model.kosong')));

  function gambarFilter() {
    const ada = new Set(models.map(kelompok));
    const pilihan = ['semua', ...URUTAN.filter((k) => ada.has(k))];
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

  /** Sel harga: dua kolom (input/output per 1 jt) untuk teks, satu sel lebar untuk media. */
  function selHarga(m) {
    if (media(m)) {
      return [
        h(
          'td',
          { class: 'kanan', colspan: '2', 'data-label': t('model.kol_harga') },
          h(
            'span',
            null,
            Format.rupiah(m.price),
            m.unit_label ? h('span', { class: 'redup kecil' }, ` ${m.unit_label}`) : null,
          ),
        ),
      ];
    }
    return [
      h('td', { class: 'kanan', 'data-label': t('model.kol_masuk') }, harga(m.input_per_million)),
      h('td', { class: 'kanan', 'data-label': t('model.kol_keluar') }, harga(m.output_per_million)),
    ];
  }

  function gambarTabel() {
    const tampil = models.filter(
      (m) =>
        (jenis === 'semua' || kelompok(m) === jenis) &&
        (!cari || `${m.name} ${m.id} ${m.family || ''}`.toLowerCase().includes(cari)),
    );
    const semuaMedia = tampil.length > 0 && tampil.every(media);
    const adaKonteks = tampil.length > 0 && tampil.filter((m) => m.context).length * 2 >= tampil.length;
    jumlah.textContent = t('model.jumlah', { n: Format.angka(tampil.length) });
    kosong.hidden = tampil.length > 0;
    const potong = !semua && !cari && tampil.length > BATAS;
    lagi.hidden = !potong;
    tombolLagi.textContent = t('model.tampilkan_semua', { n: Format.angka(tampil.length) });
    ganti(
      kepalaTabel,
      h(
        'tr',
        null,
        h('th', { scope: 'col' }, t('model.kol_model')),
        h('th', { scope: 'col' }, t('model.kol_jenis')),
        semuaMedia
          ? h('th', { scope: 'col', class: 'kanan', colspan: '2' }, t('model.kol_harga'))
          : [
              h('th', { scope: 'col', class: 'kanan' }, t('model.kol_masuk')),
              h('th', { scope: 'col', class: 'kanan' }, t('model.kol_keluar')),
            ],
        adaKonteks ? h('th', { scope: 'col', class: 'kanan' }, t('model.kol_konteks')) : null,
      ),
    );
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
            media(m) && m.endpoint ? h('span', { class: 'tabel-model-id' }, m.endpoint) : null,
          ),
          h('td', { 'data-label': t('model.kol_jenis') }, t(`model.jenis.${kelompok(m)}`)),
          ...selHarga(m),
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
    sub.textContent = models.some(media) ? t('model.sub_media') : t('model.sub');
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
        h('div', { class: 'tabel-bungkus' }, h('table', { class: 'tabel tabel-hp' }, kepalaTabel, tubuh)),
        lagi,
        kosong,
      ),
    );
  }

  await muat();
});
