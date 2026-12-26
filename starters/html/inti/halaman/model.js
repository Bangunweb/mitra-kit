/* INTI — jangan diedit. Halaman Model:
 *  - model/            daftar: tab jenis, saring penyedia berlogo + rentang harga + akses, cari, urut, halaman.
 *  - model/?id=<id>    detail: spesifikasi, cara kerja, parameter, contoh kode, jumlah per paket, model mirip.
 * Detail memakai query ?id= supaya jalan di hosting statis tanpa aturan rewrite (GitHub Pages, Netlify, cPanel).
 * Alamat /model/<id> (mis. dari Next.js) dialihkan ke ?id= oleh halaman 404 (tak-ada.js).
 * Parameter alamat daftar: ?jenis=text|image|video|music|audio|embedding, ?penyedia=a,b, ?q=, ?urut=. */
Situs.halaman('model', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, param } = ctx;

  const idDetail = param.get('id');
  ganti(isi, h('div', { class: 'wadah', style: { padding: '48px 32px' } }, Situs.memuat(6)));

  let models;
  let dataPaket = { packages: [] };
  try {
    [models, dataPaket] = await Promise.all([
      toko.store.models(),
      idDetail ? toko.store.packages().catch(() => ({ packages: [] })) : Promise.resolve(dataPaket),
    ]);
  } catch (e) {
    ganti(
      isi,
      h(
        'div',
        { class: 'wadah', style: { padding: '48px 32px' } },
        Situs.kotakGalat(e, () => location.reload()),
      ),
    );
    return;
  }

  if (idDetail) return detail(models.find((m) => m.id === idDetail));
  return daftar();

  /* ================= DAFTAR ================= */
  function daftar() {
    const PER_HALAMAN = 20;
    const perJenis = Katalog.hitungPerJenis(models);
    const jenisAda = Katalog.URUTAN.filter((j) => perJenis[j]);
    const semuaPenyedia = Katalog.kelompokPenyedia(models);
    const st = {
      jenis: jenisAda.includes(param.get('jenis')) ? param.get('jenis') : 'semua',
      q: (param.get('q') || '').trim(),
      penyedia: new Set((param.get('penyedia') || '').split(',').filter(Boolean)),
      harga: new Set(),
      sembunyiKhusus: false,
      urut: ['murah', 'mahal', 'nama', 'bawaan'].includes(param.get('urut')) ? param.get('urut') : 'bawaan',
      hal: 1,
      semuaPenyedia: false,
    };

    const RENTANG = [
      ['bawah', (n) => n < 1000],
      ['tengah', (n) => n >= 1000 && n <= 10000],
      ['atas', (n) => n > 10000],
    ];

    const sub = h(
      'p',
      null,
      t('model.sub_v2', { n: Format.angka(models.length), p: Format.angka(semuaPenyedia.length) }),
    );
    const cari = h('input', {
      class: 'input',
      type: 'search',
      placeholder: t('model.cari_v2'),
      'aria-label': t('model.cari_v2'),
      value: st.q,
    });
    cari.value = st.q;
    let jeda;
    cari.addEventListener('input', () => {
      clearTimeout(jeda);
      jeda = setTimeout(() => {
        st.q = cari.value.trim();
        st.hal = 1;
        gambar();
      }, 120);
    });

    const tab = h('div', { class: 'tab', role: 'group', 'aria-label': t('model.kol_jenis') });
    const saring = h('aside', { class: 'model-saring', id: 'model-saring', 'aria-label': t('model.saring') });
    const info = h('span', { class: 'redup', 'aria-live': 'polite' });
    const urut = h(
      'select',
      { class: 'input', 'aria-label': t('model.urut') },
      ['bawaan', 'murah', 'mahal', 'nama'].map((k) =>
        h('option', { value: k, selected: k === st.urut }, t(`model.urut_${k}`)),
      ),
    );
    urut.addEventListener('change', () => {
      st.urut = urut.value;
      st.hal = 1;
      gambar();
    });
    const tombolSaring = h(
      'button',
      {
        type: 'button',
        class: 'tombol tombol-kecil saring-hp',
        'aria-controls': 'model-saring',
        'aria-expanded': 'false',
        onclick: () => {
          const buka = !saring.classList.contains('buka');
          saring.classList.toggle('buka', buka);
          tombolSaring.setAttribute('aria-expanded', String(buka));
        },
      },
      ikon('saring', 'ikon-kecil'),
      t('model.saring'),
    );
    const kepalaTabel = h('thead');
    const tubuh = h('tbody');
    const kosong = h('div', { class: 'kosong', hidden: true }, ikon('cari'), h('span', null, t('model.kosong')));
    const nomor = h('div', { class: 'halaman-nomor' });

    function cocokDasar(m) {
      if (st.q) {
        const p = Katalog.penyedia(m);
        if (!`${m.name} ${m.id} ${p.nama} ${m.family || ''}`.toLowerCase().includes(st.q.toLowerCase())) return false;
      }
      if (st.sembunyiKhusus && m.requires_purchase) return false;
      if (st.harga.size) {
        const n = Katalog.hargaUrut(m);
        if (!RENTANG.some(([k, f]) => st.harga.has(k) && f(n))) return false;
      }
      return true;
    }
    const cocokJenis = (m) => st.jenis === 'semua' || Katalog.jenis(m) === st.jenis;
    const cocokPenyedia = (m) => !st.penyedia.size || st.penyedia.has(Katalog.penyedia(m).kunci);

    function gambarTab() {
      const dasar = models.filter((m) => cocokDasar(m) && cocokPenyedia(m));
      const hit = Katalog.hitungPerJenis(dasar);
      ganti(
        tab,
        ['semua', ...jenisAda].map((j) =>
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(j === st.jenis),
              onclick: () => {
                st.jenis = j;
                st.hal = 1;
                gambar();
              },
            },
            ikon(j === 'semua' ? 'kisi' : Katalog.IKON_JENIS[j]),
            j === 'semua' ? t('model.semua') : t(`model.jenis.${j}`),
            h('b', null, Format.angka(j === 'semua' ? dasar.length : hit[j] || 0)),
          ),
        ),
      );
    }

    function gambarSaring() {
      const dasar = models.filter((m) => cocokDasar(m) && cocokJenis(m));
      const hitPenyedia = new Map();
      for (const m of dasar) {
        const k = Katalog.penyedia(m).kunci;
        hitPenyedia.set(k, (hitPenyedia.get(k) || 0) + 1);
      }
      const daftarP = semuaPenyedia
        .filter((p) => hitPenyedia.get(p.kunci) || st.penyedia.has(p.kunci))
        .sort((a, b) => (hitPenyedia.get(b.kunci) || 0) - (hitPenyedia.get(a.kunci) || 0));
      const BATAS = 11;
      const tampilP = st.semuaPenyedia ? daftarP : daftarP.slice(0, BATAS);
      const centang = (checked, onchange, ...isiLabel) =>
        h('li', null, h('label', null, h('input', { type: 'checkbox', checked, onchange }), ...isiLabel));
      const dasarHarga = models.filter((m) => cocokJenis(m) && cocokPenyedia(m) && (!st.q || cocokDasar(m)));
      ganti(
        saring,
        h(
          'section',
          null,
          h('h2', null, t('model.saring_penyedia')),
          h(
            'ul',
            { class: 'saring-daftar' },
            tampilP.map((p) =>
              centang(
                st.penyedia.has(p.kunci),
                (e) => {
                  if (e.target.checked) st.penyedia.add(p.kunci);
                  else st.penyedia.delete(p.kunci);
                  st.hal = 1;
                  gambar();
                },
                Katalog.logo(p),
                h('span', null, p.nama),
                h('small', null, Format.angka(hitPenyedia.get(p.kunci) || 0)),
              ),
            ),
          ),
          daftarP.length > BATAS
            ? h(
                'button',
                {
                  type: 'button',
                  class: 'tautan-tombol',
                  style: { marginTop: '8px' },
                  onclick: () => {
                    st.semuaPenyedia = !st.semuaPenyedia;
                    gambarSaring();
                  },
                },
                st.semuaPenyedia ? t('model.lebih_sedikit') : t('model.tampilkan_lagi', { n: daftarP.length - BATAS }),
              )
            : null,
        ),
        h(
          'section',
          null,
          h('h2', null, t('model.saring_harga')),
          h(
            'ul',
            { class: 'saring-daftar' },
            RENTANG.map(([k, f]) =>
              centang(
                st.harga.has(k),
                (e) => {
                  if (e.target.checked) st.harga.add(k);
                  else st.harga.delete(k);
                  st.hal = 1;
                  gambar();
                },
                h('span', null, t(`model.rentang_${k}`)),
                h('small', null, Format.angka(dasarHarga.filter((m) => f(Katalog.hargaUrut(m))).length)),
              ),
            ),
          ),
        ),
        models.some((m) => m.requires_purchase)
          ? h(
              'section',
              null,
              h('h2', null, t('model.saring_akses')),
              h(
                'ul',
                { class: 'saring-daftar' },
                h(
                  'li',
                  null,
                  h(
                    'label',
                    { class: 'centang' },
                    h('input', {
                      type: 'checkbox',
                      checked: st.sembunyiKhusus,
                      onchange: (e) => {
                        st.sembunyiKhusus = e.target.checked;
                        st.hal = 1;
                        gambar();
                      },
                    }),
                    h('span', { style: { whiteSpace: 'normal' } }, t('model.sembunyi_khusus')),
                  ),
                ),
              ),
            )
          : null,
      );
    }

    function selHarga(m, semuaMedia) {
      const satu = (nilai, satuan) =>
        h('span', { class: 'harga-sel' }, h('strong', null, nilai), satuan ? h('small', null, satuan) : null);
      if (Katalog.media(m)) {
        return [
          h(
            'td',
            {
              class: `kanan${semuaMedia ? '' : ' sel-lebar'}`,
              colspan: semuaMedia ? null : '2',
              'data-label': t('model.kol_harga'),
            },
            satu(Format.rupiah(m.price), m.unit_label),
          ),
          semuaMedia ? h('td', { class: 'kanan', 'data-label': t('model.satuan') }, m.unit || '-') : null,
        ];
      }
      const sel = (n) => (typeof n === 'number' ? satu(Format.rupiah(n), t('model.per_jt')) : '-');
      return [
        h('td', { class: 'kanan', 'data-label': t('model.masuk') }, sel(m.input_per_million)),
        h('td', { class: 'kanan', 'data-label': t('model.keluar') }, sel(m.output_per_million)),
      ];
    }

    function barisModel(m, semuaMedia) {
      const p = Katalog.penyedia(m);
      const url = Katalog.urlDetail(m);
      const tr = h(
        'tr',
        { class: 'bisa-klik' },
        h(
          'td',
          null,
          h(
            'div',
            { class: 'model-sel' },
            Katalog.logo(m, 'logo-ai-besar'),
            h(
              'div',
              null,
              h('a', { href: url }, m.name),
              m.requires_purchase
                ? h(
                    'span',
                    { class: 'lencana lencana-peringatan', style: { marginLeft: '8px' } },
                    t('model.khusus_pembeli'),
                  )
                : null,
              h(
                'div',
                null,
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'model-id',
                    title: t('model.salin_id'),
                    onclick: (e) => {
                      e.stopPropagation();
                      Situs.salin(m.id);
                    },
                  },
                  m.id,
                  ikon('salin'),
                ),
              ),
            ),
          ),
        ),
        h('td', { class: 'sel-penyedia', 'data-label': t('model.kol_penyedia') }, p.nama || '-'),
        ...selHarga(m, semuaMedia),
        h('td', { class: 'sempit tanpa-label redup', 'aria-hidden': 'true' }, ikon('panah', 'ikon-kecil')),
      );
      tr.addEventListener('click', (e) => {
        if (!e.target.closest('a,button')) location.assign(url);
      });
      return tr;
    }

    function urutkan(daftarM) {
      const o = daftarM.slice();
      if (st.urut === 'murah') o.sort((a, b) => Katalog.hargaUrut(a) - Katalog.hargaUrut(b));
      else if (st.urut === 'mahal')
        o.sort((a, b) => {
          const x = Katalog.hargaUrut(a);
          const y = Katalog.hargaUrut(b);
          return (Number.isFinite(y) ? y : -1) - (Number.isFinite(x) ? x : -1);
        });
      else if (st.urut === 'nama') o.sort((a, b) => a.name.localeCompare(b.name));
      return o;
    }

    function gambar() {
      gambarTab();
      gambarSaring();
      const tampil = urutkan(models.filter((m) => cocokDasar(m) && cocokJenis(m) && cocokPenyedia(m)));
      const semuaMedia = tampil.length > 0 && tampil.every(Katalog.media);
      const jumlahHal = Math.max(1, Math.ceil(tampil.length / PER_HALAMAN));
      st.hal = Math.min(st.hal, jumlahHal);
      const potong = tampil.slice((st.hal - 1) * PER_HALAMAN, st.hal * PER_HALAMAN);
      info.textContent = t('model.menampilkan', {
        n: Format.angka(potong.length),
        total: Format.angka(tampil.length),
        jenis: st.jenis === 'semua' ? '' : ` ${t(`model.jenis.${st.jenis}`).toLowerCase()}`,
      });
      ganti(
        kepalaTabel,
        h(
          'tr',
          null,
          h('th', { scope: 'col' }, t('model.kol_model')),
          h('th', { scope: 'col' }, t('model.kol_penyedia')),
          semuaMedia
            ? [
                h('th', { scope: 'col', class: 'kanan' }, t('model.kol_harga')),
                h('th', { scope: 'col', class: 'kanan' }, t('model.satuan')),
              ]
            : [
                h('th', { scope: 'col', class: 'kanan' }, t('model.masuk')),
                h('th', { scope: 'col', class: 'kanan' }, t('model.keluar')),
              ],
          h('th', { scope: 'col', class: 'sempit' }, h('span', { class: 'sr-only' }, t('model.detail'))),
        ),
      );
      ganti(
        tubuh,
        potong.map((m) => barisModel(m, semuaMedia)),
      );
      kosong.hidden = tampil.length > 0;
      // Nomor halaman
      const tombolHal = (n, label, opsi = {}) =>
        h(
          'button',
          {
            type: 'button',
            'aria-current': opsi.aktif ? 'page' : null,
            disabled: opsi.mati,
            'aria-label': opsi.aria || null,
            onclick: () => {
              st.hal = n;
              gambar();
              tab.scrollIntoView({ block: 'start', behavior: 'smooth' });
            },
          },
          label,
        );
      const angkaHal = [];
      for (let i = 1; i <= jumlahHal; i++) {
        if (i === 1 || i === jumlahHal || Math.abs(i - st.hal) <= 1) angkaHal.push(i);
        else if (angkaHal[angkaHal.length - 1] !== '…') angkaHal.push('…');
      }
      ganti(
        nomor,
        h('span', null, t('model.halaman_dari', { n: st.hal, total: jumlahHal })),
        jumlahHal > 1
          ? h(
              'div',
              null,
              tombolHal(st.hal - 1, ikon('panah_kiri', 'ikon-kecil'), {
                mati: st.hal <= 1,
                aria: t('model.sebelumnya'),
              }),
              angkaHal.map((n) =>
                n === '…'
                  ? h('span', { class: 'redup', style: { alignSelf: 'center' } }, '…')
                  : tombolHal(n, String(n), { aktif: n === st.hal }),
              ),
              tombolHal(st.hal + 1, ikon('panah', 'ikon-kecil'), {
                mati: st.hal >= jumlahHal,
                aria: t('model.berikutnya'),
              }),
            )
          : null,
      );
      // Simpan pilihan di alamat (bisa dibagikan), tanpa menambah riwayat.
      const q = new URLSearchParams();
      if (st.jenis !== 'semua') q.set('jenis', st.jenis);
      if (st.penyedia.size) q.set('penyedia', [...st.penyedia].join(','));
      if (st.q) q.set('q', st.q);
      if (st.urut !== 'bawaan') q.set('urut', st.urut);
      history.replaceState(null, '', `${location.pathname}${q.toString() ? `?${q}` : ''}`);
    }

    ganti(
      isi,
      h(
        'section',
        { class: 'judul-halaman' },
        h(
          'div',
          { class: 'wadah' },
          h('div', null, h('h1', null, t('model.judul_v2')), sub),
          h('label', { class: 'cari' }, ikon('cari'), cari),
        ),
      ),
      h(
        'div',
        { class: 'wadah' },
        tab,
        h(
          'div',
          { class: 'model-tata' },
          saring,
          h(
            'div',
            { style: { minWidth: '0' } },
            h(
              'div',
              { class: 'model-alat' },
              info,
              h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, tombolSaring, urut),
            ),
            h(
              'div',
              { class: 'kartu' },
              h(
                'div',
                { class: 'tabel-bungkus' },
                h('table', { class: 'tabel tabel-hp model-tabel' }, kepalaTabel, tubuh),
              ),
              kosong,
            ),
            nomor,
          ),
        ),
      ),
    );
    gambar();
  }

  /* ================= DETAIL ================= */
  function detail(m) {
    if (!m) {
      ganti(
        isi,
        h(
          'section',
          { class: 'tak-ada' },
          h(
            'div',
            { class: 'wadah' },
            h('div', { class: 'kode-besar' }, '404'),
            h('h1', null, t('detail.tak_ada')),
            h('p', null, t('detail.tak_ada_isi', { id: idDetail })),
            h(
              'div',
              { class: 'hero-aksi' },
              h('a', { class: 'tombol tombol-utama', href: tautan('model/') }, t('detail.ke_daftar')),
            ),
          ),
        ),
      );
      return;
    }
    const j = Katalog.jenis(m);
    const p = Katalog.penyedia(m);
    const md = m.media || {};
    const baseUrl = ctx.store.ai_base_url || `${toko.apiUrl}/v1`;
    if (ctx.store.name) document.title = `${m.name} · ${ctx.store.name}`;
    const masuk = toko.auth.isLoggedIn();
    const ajak = (tujuan) => (masuk ? tautan(tujuan) : tautan(`masuk/?ke=${encodeURIComponent(tujuan)}`));
    // v1.6: model musik/suara/video bisa langsung dicoba di dasbor/media.
    const bisaBuat =
      Katalog.media(m) && ['music', 'speech', 'video'].includes(m.category) && Konfigurasi.fitur('media');

    // Spesifikasi
    const spek = [[t('detail.jenis'), t(`model.jenis.${j}`)]];
    if (p.nama) spek.push([t('detail.penyedia'), p.nama]);
    if (j === 'video') {
      if (md.durations?.length > 1)
        spek.push([t('detail.durasi'), md.durations.map((d) => t('detail.n_detik', { n: d.seconds })).join(' · ')]);
      else if (md.duration_seconds) spek.push([t('detail.durasi'), t('detail.n_detik', { n: md.duration_seconds })]);
      if (md.aspect_ratios?.length) spek.push([t('detail.rasio'), md.aspect_ratios.join(' · ')]);
      if (md.resolutions?.length) spek.push([t('detail.resolusi'), md.resolutions.join(' · ')]);
      if (md.image_input) spek.push([t('detail.foto_awal'), t(`detail.foto.${md.image_input}`)]);
    } else if (j === 'music') {
      if (md.songs_per_request) spek.push([t('detail.lagu'), String(md.songs_per_request)]);
      if (md.formats?.length) spek.push([t('detail.format'), md.formats.join(' · ').toUpperCase()]);
    } else if (j === 'audio') {
      if (md.voices_count) spek.push([t('detail.jumlah_suara'), Format.angka(md.voices_count)]);
      if (md.max_characters)
        spek.push([t('detail.batas'), t('detail.n_karakter', { n: Format.angka(md.max_characters) })]);
      if (md.language)
        spek.push([t('detail.bahasa'), md.language === 'multi' ? t('detail.multi_bahasa') : md.language]);
    } else if (m.context) spek.push([t('detail.konteks'), t('detail.n_token', { n: Format.ringkas(m.context) })]);

    const alur = t(`detail.alur.${j}`);
    const parameter = t(`detail.param.${j}`);

    // Kode
    const kode = Komponen.kodeInteraktif({
      base: baseUrl,
      jenis: [[j, m]],
      opsiKode: () => ({
        durasi: md.duration_seconds,
        rasio: md.aspect_ratios?.[0],
        suara: md.voices?.[0]?.id,
      }),
    });

    // Model mirip: jenis sama, penyedia sama dulu.
    const mirip = models
      .filter((x) => x.id !== m.id && Katalog.jenis(x) === j)
      .sort((a, b) => {
        const sa = Katalog.penyedia(a).kunci === p.kunci ? 0 : 1;
        const sb = Katalog.penyedia(b).kunci === p.kunci ? 0 : 1;
        return sa - sb;
      })
      .slice(0, 4);

    // Harga di samping
    const paketNilai = (dataPaket.packages || []).filter(
      (x) => typeof x.balance_value === 'number' && x.balance_value > 0,
    );
    const media = Katalog.media(m);
    let rincianHarga;
    if (media) {
      const perDetik = j === 'video' && md.duration_seconds ? Math.round(m.price / md.duration_seconds) : null;
      rincianHarga = [
        h('div', { class: 'besar' }, Format.rupiah(m.price)),
        h(
          'span',
          { class: 'redup' },
          [m.unit_label, j === 'video' && md.duration_seconds ? t('detail.n_detik', { n: md.duration_seconds }) : null]
            .filter(Boolean)
            .join(' '),
          perDetik ? ` · ±${Format.rupiah(perDetik)} ${t('detail.per_detik')}` : '',
        ),
      ];
    } else {
      const sel = (label, n) =>
        h(
          'div',
          null,
          h('small', { class: 'redup' }, label),
          h('strong', null, typeof n === 'number' ? Format.rupiah(n) : '-'),
        );
      rincianHarga = [
        h(
          'div',
          { class: 'dua' },
          sel(t('model.masuk'), m.input_per_million),
          sel(t('model.keluar'), m.output_per_million),
        ),
        h('span', { class: 'redup kecil' }, t('detail.per_jt_token')),
      ];
    }
    // Video dengan beberapa pilihan durasi: harga tiap durasi (dari server, sudah final).
    const perDurasi =
      j === 'video' && (md.durations || []).filter((d) => typeof d.price === 'number').length > 1
        ? h(
            'div',
            { class: 'per-paket' },
            h('small', null, t('detail.harga_durasi')),
            md.durations
              .filter((d) => typeof d.price === 'number')
              .map((d) =>
                h(
                  'div',
                  { class: 'baris' },
                  h('span', null, t('detail.n_detik', { n: d.seconds })),
                  h('strong', null, Format.rupiah(d.price)),
                ),
              ),
          )
        : null;
    const perPaket =
      media && m.price > 0 && paketNilai.length
        ? h(
            'div',
            { class: 'per-paket' },
            h('small', null, t('detail.per_paket', { satuan: (m.unit || '').replace(/_/g, ' ') || t('detail.kali') })),
            paketNilai
              .filter((x) => Math.floor(x.balance_value / m.price) >= 1)
              .slice(0, 4)
              .map((x) =>
                h(
                  'div',
                  { class: 'baris' },
                  h('span', null, `${x.name} · ${t('detail.saldo')} ${x.display_value}`),
                  h(
                    'strong',
                    null,
                    ['video', 'gambar'].includes(m.unit)
                      ? `${Format.angka(Math.floor(x.balance_value / m.price))} ${m.unit}`
                      : Format.angka(Math.floor(x.balance_value / m.price)),
                  ),
                ),
              ),
          )
        : null;

    ganti(
      isi,
      h(
        'div',
        { class: 'wadah' },
        h(
          'nav',
          { class: 'remah', 'aria-label': t('detail.remah') },
          h('a', { href: tautan('model/') }, t('model.judul_v2')),
          ikon('panah'),
          h('a', { href: tautan(`model/?jenis=${j}`) }, t(`model.jenis.${j}`)),
          ikon('panah'),
          h('span', { 'aria-current': 'page' }, m.name),
        ),
        h(
          'div',
          { class: 'detail-tata' },
          h(
            'div',
            { class: 'detail-utama' },
            h(
              'div',
              { class: 'detail-judul' },
              h('span', { class: 'logo-ai-bingkai' }, Katalog.logo(m)),
              h(
                'div',
                { style: { minWidth: '0' } },
                h('h1', null, m.name),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'salin-id',
                    title: t('model.salin_id'),
                    onclick: (e) => Situs.salin(m.id, e.currentTarget),
                  },
                  h('span', null, m.id),
                  ikon('salin', 'ikon-kecil'),
                ),
                m.requires_purchase
                  ? h(
                      'span',
                      { class: 'lencana lencana-peringatan', style: { marginLeft: '8px' } },
                      t('model.khusus_pembeli'),
                    )
                  : null,
              ),
            ),
            h(
              'p',
              { class: 'detail-desk' },
              m.description || t(`detail.desk.${j}`, { nama: m.name, penyedia: p.nama || ctx.store.name || '' }),
            ),
            h(
              'div',
              { class: 'kartu detail-harga-hp' },
              h('div', null, rincianHarga[0].cloneNode(true), rincianHarga[1].cloneNode(true)),
              bisaBuat
                ? h(
                    'a',
                    { class: 'tombol tombol-utama', href: ajak(`dasbor/media/?model=${encodeURIComponent(m.id)}`) },
                    t(`detail.buat_media.${m.category}`),
                  )
                : h('a', { class: 'tombol tombol-utama', href: ajak('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
            ),
            h(
              'div',
              { class: 'spek' },
              spek.map(([a, b]) => h('div', null, h('small', null, a), h('strong', null, b))),
            ),
            Array.isArray(alur) && alur.length
              ? h(
                  'section',
                  null,
                  h('h2', null, t('detail.cara_kerja')),
                  h(
                    'ol',
                    { class: 'alur' },
                    alur.map((a, i) =>
                      h(
                        'li',
                        null,
                        h('small', null, t('detail.langkah_n', { n: i + 1 })),
                        h('strong', null, a.judul),
                        a.kode ? h('code', null, a.kode) : null,
                      ),
                    ),
                  ),
                )
              : null,
            Array.isArray(parameter) && parameter.length
              ? h(
                  'section',
                  null,
                  h('h2', null, t('detail.parameter')),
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
                          h(
                            'tr',
                            null,
                            h('th', { scope: 'col' }, t('detail.kol_nama')),
                            h('th', { scope: 'col' }, t('detail.kol_tipe')),
                            h('th', { scope: 'col' }, t('detail.kol_ket')),
                          ),
                        ),
                        h(
                          'tbody',
                          null,
                          parameter
                            .filter((x) => !x.syarat || cekSyarat(x.syarat, md))
                            .map((x) =>
                              h(
                                'tr',
                                null,
                                h('td', null, h('code', { class: 'mono' }, x.nama)),
                                h('td', { class: 'redup' }, h('code', { class: 'mono' }, x.tipe)),
                                h(
                                  'td',
                                  null,
                                  x.wajib ? h('strong', null, `${t('detail.wajib')} `) : null,
                                  isiParam(x.ket, m, md),
                                ),
                              ),
                            ),
                        ),
                      ),
                    ),
                  ),
                )
              : null,
            j === 'audio' && md.voices?.length
              ? h(
                  'section',
                  null,
                  h('h2', null, t('detail.suara_judul')),
                  h(
                    'div',
                    { class: 'suara-daftar' },
                    md.voices.map((v) =>
                      h(
                        'button',
                        {
                          type: 'button',
                          class: 'chip',
                          title: t('model.salin_id'),
                          onclick: (e) => Situs.salin(v.id, e.currentTarget),
                        },
                        h('span', null, v.name || v.id),
                        v.name && v.name !== v.id ? h('b', { class: 'mono' }, v.id) : null,
                      ),
                    ),
                  ),
                )
              : null,
            h('section', { id: 'kode' }, h('h2', null, t('detail.contoh_kode')), kode),
            mirip.length
              ? h(
                  'section',
                  null,
                  h('h2', null, t('detail.mirip', { jenis: t(`model.jenis.${j}`).toLowerCase() })),
                  h(
                    'div',
                    { class: 'model-mirip' },
                    mirip.map((x) => {
                      const hr = Komponen.hargaRingkas(x);
                      const px = Katalog.penyedia(x);
                      return h(
                        'a',
                        { href: Katalog.urlDetail(x) },
                        Katalog.logo(x, 'logo-ai-besar'),
                        h('strong', null, x.name),
                        h('small', null, px.nama || x.id),
                        hr
                          ? h(
                              'b',
                              null,
                              hr.nilai,
                              ' ',
                              h(
                                'small',
                                { class: 'redup' },
                                Katalog.media(x)
                                  ? `/${(x.unit_label || '').replace(/^per\s+/i, '')}`
                                  : t('model.per_jt_pendek'),
                              ),
                            )
                          : null,
                      );
                    }),
                  ),
                )
              : null,
          ),
          h(
            'aside',
            { class: 'detail-samping' },
            h(
              'div',
              { class: 'kartu detail-harga' },
              h('div', null, h('span', { class: 'lencana lencana-merek' }, t('detail.harga_final'))),
              h('div', { style: { display: 'grid', gap: '4px' } }, rincianHarga),
              perDurasi ? h('hr') : null,
              perDurasi,
              perPaket ? h('hr') : null,
              perPaket,
              h('hr'),
              h(
                'div',
                { class: 'detail-aksi' },
                bisaBuat
                  ? h(
                      'a',
                      {
                        class: 'tombol tombol-utama tombol-besar',
                        href: ajak(`dasbor/media/?model=${encodeURIComponent(m.id)}`),
                      },
                      t(`detail.buat_media.${m.category}`),
                      ikon('panah', 'ikon-kecil'),
                    )
                  : null,
                h(
                  'a',
                  { class: `tombol ${bisaBuat ? '' : 'tombol-utama '}tombol-besar`, href: ajak('dasbor/isi-saldo/') },
                  t('dasbor.isi_saldo'),
                  bisaBuat ? null : ikon('panah', 'ikon-kecil'),
                ),
                h(
                  'a',
                  { class: 'tombol tombol-besar', href: ajak('dasbor/kunci/') },
                  ikon('kunci', 'ikon-kecil'),
                  t('dasbor.buat_kunci'),
                ),
              ),
            ),
            t(`detail.catatan.${j}`) && !String(t(`detail.catatan.${j}`)).startsWith('detail.')
              ? h('div', { class: 'kartu catatan-kartu' }, ikon('info'), h('span', null, t(`detail.catatan.${j}`)))
              : null,
            m.requires_purchase
              ? h('div', { class: 'kartu catatan-kartu' }, ikon('perisai'), h('span', null, t('detail.khusus_isi')))
              : null,
          ),
        ),
      ),
    );
  }

  function cekSyarat(syarat, md) {
    if (syarat === 'durasi') return !!(md.duration_seconds || md.durations?.length);
    if (syarat === 'rasio') return !!md.aspect_ratios?.length;
    if (syarat === 'foto') return !!md.image_input && md.image_input !== 'tidak';
    if (syarat === 'suara') return !!md.voices?.length;
    return true;
  }

  /** Isi keterangan parameter: {model}, {durasi}, {rasio}, {suara}, {batas} diganti data model. */
  function isiParam(ket, m, md) {
    return String(ket || '').replace(/\{(\w+)\}/g, (_, k) => {
      if (k === 'model') return m.id;
      if (k === 'durasi')
        return md.duration_seconds
          ? String(md.duration_seconds)
          : (md.durations || []).map((d) => d.seconds).join(', ');
      if (k === 'rasio') return (md.aspect_ratios || []).join(', ');
      if (k === 'suara') return md.voices?.[0]?.id || '';
      if (k === 'batas') return md.max_characters ? Format.angka(md.max_characters) : '';
      return '';
    });
  }
});
