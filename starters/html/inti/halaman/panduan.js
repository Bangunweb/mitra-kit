/* INTI — jangan diedit. Panduan / Mulai cepat: base URL, kunci API, contoh kode chat, gambar, musik, video, suara
 * (hanya jenis yang dijual toko), streaming, dan arti galat umum. Model contoh diambil dari daftar model toko. */
Situs.halaman('panduan', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko, store } = ctx;
  const baseUrl = store.ai_base_url || `${toko.apiUrl}/v1`;
  const models = await toko.store.models().catch(() => []);
  const masuk = toko.auth.isLoggedIn();
  const ajak = (tujuan) => (masuk ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`));

  const bagian = [];
  const tambah = (id, judul, ...anak) => bagian.push([id, judul, h('section', { id }, h('h2', null, judul), ...anak)]);

  tambah(
    'mulai',
    t('panduan.mulai_judul'),
    h('p', null, t('panduan.mulai_isi')),
    h(
      'ol',
      { class: 'panduan-langkah' },
      h(
        'li',
        null,
        h('span', null, t('panduan.langkah_daftar'), ' ', h('a', { href: tautan('daftar/') }, t('nav.daftar_gratis'))),
      ),
      h(
        'li',
        null,
        h(
          'span',
          null,
          t('panduan.langkah_isi'),
          ' ',
          h('a', { href: ajak('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
        ),
      ),
      h(
        'li',
        null,
        h(
          'span',
          null,
          t('panduan.langkah_kunci'),
          ' ',
          h('a', { href: ajak('dasbor/kunci/') }, t('dasbor.buat_kunci')),
        ),
      ),
    ),
  );

  tambah(
    'base-url',
    t('panduan.base_judul'),
    h('p', null, t('panduan.base_isi')),
    Komponen.salinBaris(t('beranda.base_url'), baseUrl),
    Komponen.salinBaris(t('panduan.header'), 'Authorization: Bearer $API_KEY'),
    h('p', { class: 'kecil' }, t('panduan.base_catatan')),
  );

  const JENIS = [
    ['text', 'chat'],
    ['image', 'gambar'],
    ['music', 'musik'],
    ['video', 'video'],
    ['audio', 'suara'],
    ['embedding', 'sematan'],
  ];
  let pertama = true;
  for (const [j, id] of JENIS) {
    const m = Katalog.contohModel(models, j);
    if (!m && !(j === 'text' && !models.length)) continue;
    const md = m?.media || {};
    tambah(
      pertama ? 'kode' : id,
      t(`panduan.judul_${id}`),
      h('p', null, t(`panduan.isi_${id}`), ' ', h('code', { class: 'mono' }, `POST /v1${Katalog.ENDPOINT[j]}`)),
      Komponen.kodeInteraktif({
        base: baseUrl,
        jenis: [[j, m || { id: 'nama-model' }]],
        opsiKode: () => ({ durasi: md.duration_seconds, rasio: md.aspect_ratios?.[0], suara: md.voices?.[0]?.id }),
      }),
      m
        ? h(
            'p',
            { class: 'kecil' },
            t('panduan.model_contoh'),
            ' ',
            h('a', { href: Katalog.urlDetail(m) }, m.name),
            '. ',
            h(
              'a',
              { href: tautan(`model/?jenis=${j}`) },
              t('panduan.lihat_jenis', { jenis: t(`model.jenis.${j}`).toLowerCase() }),
            ),
          )
        : null,
    );
    pertama = false;
  }

  tambah(
    'streaming',
    t('panduan.stream_judul'),
    h('p', null, t('panduan.stream_isi')),
    Komponen.kodeInteraktif({
      base: baseUrl,
      jenis: [['stream', Katalog.contohModel(models, 'text') || { id: 'nama-model' }]],
      bahasa: 'python',
    }),
  );

  tambah(
    'galat',
    t('panduan.galat_judul'),
    h('p', null, t('panduan.galat_isi')),
    h(
      'div',
      { class: 'kartu' },
      h(
        'div',
        { class: 'tabel-bungkus' },
        h(
          'table',
          { class: 'tabel' },
          h(
            'thead',
            null,
            h('tr', null, h('th', { scope: 'col' }, 'HTTP'), h('th', { scope: 'col' }, t('panduan.galat_arti'))),
          ),
          h(
            'tbody',
            null,
            t('panduan.galat_daftar').map(([kode, arti]) =>
              h('tr', null, h('td', { class: 'sempit' }, h('code', { class: 'mono' }, kode)), h('td', null, arti)),
            ),
          ),
        ),
      ),
    ),
  );

  ganti(
    isi,
    h(
      'section',
      { class: 'judul-halaman' },
      h('div', { class: 'wadah' }, h('div', null, h('h1', null, t('panduan.judul')), h('p', null, t('panduan.sub')))),
    ),
    h(
      'div',
      { class: 'wadah panduan-tata' },
      h(
        'nav',
        { 'aria-label': t('panduan.daftar_isi') },
        h(
          'ul',
          { class: 'panduan-daftar' },
          // Jalur lengkap: di 404.html ada <base href> sehingga '#id' saja menuju beranda.
          bagian.map(([id, judul]) =>
            h('li', null, h('a', { href: `${location.pathname}${location.search}#${id}` }, judul)),
          ),
        ),
      ),
      h(
        'div',
        { class: 'panduan-isi' },
        bagian.map((b) => b[2]),
      ),
    ),
  );

  if (location.hash) {
    const tuju = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (tuju) requestAnimationFrame(() => tuju.scrollIntoView());
  }
});
