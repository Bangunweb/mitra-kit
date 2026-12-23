/* INTI — jangan diedit. Layanan toko: VPS, domain, hosting, GPU, AI Studio. Pesan → tagihan QRIS di situs ini. */
Situs.halaman('layanan', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, param } = ctx;

  const badan = h('div', { class: 'wadah layanan-tata' }, Situs.memuat(5));
  ganti(
    isi,
    h(
      'section',
      { class: 'judul-halaman' },
      h('div', { class: 'wadah' }, h('div', null, h('h1', null, t('layanan.judul')), h('p', null, t('layanan.sub')))),
    ),
    badan,
  );

  let katalog;
  try {
    katalog = await toko.services.catalog();
  } catch (e) {
    ganti(
      badan,
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }
  const jenisAda = katalog.types.filter((j) => katalog[j]);
  if (!jenisAda.length) {
    ganti(badan, h('div', { class: 'kartu kosong' }, ikon('lapis'), h('strong', null, t('layanan.kosong'))));
    return;
  }

  /** Belum masuk → halaman masuk, lalu kembali dengan pilihan yang sama terbuka. */
  function perluMasuk(tujuan) {
    if (toko.auth.isLoggedIn()) return false;
    location.assign(tautan(`masuk/?ke=${encodeURIComponent(`layanan/?${new URLSearchParams(tujuan)}`)}`));
    return true;
  }

  const rupiah = (p) => Format.rupiah(p.price);
  const sel = (p, lama) =>
    h(
      'td',
      { class: 'kanan harga-sel', 'data-label': t('layanan.kol_harga') },
      h('div', null, h('strong', null, rupiah(p)), h('small', null, lama)),
    );
  const tombolPesan = (aktif, klik) =>
    h(
      'td',
      { class: 'kanan' },
      aktif
        ? h('button', { type: 'button', class: 'tombol tombol-kecil tombol-utama', onclick: klik }, t('layanan.pesan'))
        : h('span', { class: 'redup kecil' }, t('layanan.habis')),
    );
  const nama = (judul, sub, populer) =>
    h(
      'td',
      null,
      h('span', { class: 'tebal' }, judul),
      populer
        ? h('span', { class: 'lencana lencana-merek', style: { marginLeft: '8px' } }, t('layanan.populer'))
        : null,
      h('span', { class: 'tabel-sub' }, sub),
    );
  const tabel = (kolom, baris) =>
    h(
      'section',
      { class: 'kartu' },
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
              kolom.map(([teks, kanan]) => h('th', { scope: 'col', class: kanan ? 'kanan' : null }, teks)),
            ),
          ),
          h('tbody', null, baris),
        ),
      ),
    );
  const KOLOM = [[t('layanan.kol_paket')], [t('layanan.kol_harga'), true], ['', true]];

  /* ---------- VPS ---------- */
  function vps() {
    const lok = katalog.vps.locations;
    const st = {
      lokasi: lok.find((l) => l.id === param.get('lokasi')) || lok[0],
      periode: ['monthly', 'quarterly', 'yearly'].includes(param.get('periode')) ? param.get('periode') : 'monthly',
    };
    const wadah = h('div');
    function pesan(p, periode) {
      if (perluMasuk({ jenis: 'vps', lokasi: st.lokasi.id, periode, pilih: p.plan })) return;
      const isianNama = Komponen.isian({
        id: 'ly-nama',
        label: t('layanan.nama_server'),
        bantu: t('layanan.nama_server_bantu'),
        required: false,
        maxlength: 30,
      });
      Layanan.dialogPesan(ctx, {
        judul: t('layanan.pesan_judul', { nama: `VPS ${st.lokasi.name} ${p.cpu} vCPU / ${p.ram}` }),
        pilihan: Object.entries(p.prices)
          .filter(([, x]) => x.available !== false)
          .map(([period, harga]) => ({
            awal: period === periode,
            label: t(`layanan.periode.${period}`),
            harga,
            kirim: { period },
          })),
        isi: isianNama.el,
        isian: { name: isianNama },
        ambil: () => ({ type: 'vps', plan: p.plan, name: isianNama.input.value.trim().toLowerCase() || undefined }),
      });
    }
    const gambar = () =>
      ganti(
        wadah,
        tabel(
          KOLOM,
          st.lokasi.plans.map((p) => {
            const hr = p.prices[st.periode];
            return h(
              'tr',
              { 'data-paket': p.plan },
              nama(
                t('layanan.spek_vps', { cpu: p.cpu, ram: p.ram }),
                t('layanan.spek_vps_sub', { disk: p.disk_gb, data: p.traffic || '-' }),
                p.popular,
              ),
              sel(hr, t(`layanan.periode.${st.periode}`)),
              tombolPesan(hr.available !== false, () => pesan(p, st.periode)),
            );
          }),
        ),
      );
    gambar();
    const awal = st.lokasi.plans.find((p) => p.plan === param.get('pilih'));
    if (awal && toko.auth.isLoggedIn()) setTimeout(() => pesan(awal, st.periode));
    return [
      h(
        'div',
        { class: 'layanan-pilih' },
        h(
          'div',
          null,
          h('small', null, t('layanan.lokasi')),
          Layanan.segmen(
            lok.map((l) => [l.id, l.name]),
            st.lokasi.id,
            (id) => {
              st.lokasi = lok.find((l) => l.id === id);
              gambar();
            },
            t('layanan.lokasi'),
          ),
        ),
        h(
          'div',
          null,
          h('small', null, t('layanan.lama')),
          Layanan.segmen(
            ['monthly', 'quarterly', 'yearly'].map((p) => [p, t(`layanan.periode.${p}`)]),
            st.periode,
            (p) => {
              st.periode = p;
              gambar();
            },
            t('layanan.lama'),
          ),
        ),
      ),
      wadah,
    ];
  }

  /* ---------- Domain ---------- */
  function domain() {
    const hasil = h('div', { 'aria-live': 'polite' });
    const input = Komponen.isian({
      id: 'ly-cari',
      label: t('layanan.cari_label'),
      placeholder: t('layanan.cari_contoh'),
      value: param.get('cari') || '',
      maxlength: 70,
    });
    const tombol = h(
      'button',
      { type: 'submit', class: 'tombol tombol-utama' },
      ikon('cari', 'ikon-kecil'),
      t('layanan.cari'),
    );

    function pesan(x) {
      if (perluMasuk({ jenis: 'domain', cari: x.domain })) return;
      const p = toko.auth.session()?.customer || {};
      const [depan = '', ...sisa] = String(p.name || '')
        .trim()
        .split(/\s+/);
      const awal = { first_name: depan, last_name: sisa.join(' '), email: p.email || '' };
      const lengkapi = {
        first_name: 'given-name',
        last_name: 'family-name',
        email: 'email',
        phone: 'tel',
        address: 'street-address',
        city: 'address-level2',
        state: 'address-level1',
        postal_code: 'postal-code',
      };
      const isian = {};
      for (const k of Object.keys(lengkapi)) {
        isian[k] = Komponen.isian({
          id: `ly-${k}`,
          label: t(`layanan.isian.${k}`),
          type: k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text',
          autocomplete: lengkapi[k],
          value: awal[k],
          inputmode: k === 'postal_code' ? 'numeric' : null,
        });
        if (k === 'address') isian[k].el.classList.add('penuh');
      }
      Layanan.dialogPesan(ctx, {
        judul: x.domain,
        harga: x.register,
        isi: [
          h(
            'div',
            null,
            h('strong', null, t('layanan.pemilik')),
            h('p', { class: 'redup kecil' }, t('layanan.pemilik_isi')),
          ),
          h(
            'div',
            { class: 'dua' },
            Object.values(isian).map((i) => i.el),
          ),
        ],
        isian,
        ambil: () => ({
          type: 'domain',
          domain: x.domain,
          years: 1,
          registrant: {
            ...Object.fromEntries(Object.entries(isian).map(([k, i]) => [k, i.input.value.trim()])),
            country: 'ID',
          },
        }),
      });
    }

    async function cari() {
      const q = input.input.value.trim();
      if (!q) return input.input.focus();
      input.galat('');
      const pulih = Situs.sibuk(tombol);
      ganti(hasil, h('p', { class: 'redup' }, t('layanan.mencari')));
      try {
        const r = await toko.services.searchDomains(q);
        ganti(
          hasil,
          tabel(
            [[t('layanan.jenis.domain')], [t('layanan.kol_daftar'), true], ['', true]],
            r.results.map((x) =>
              h(
                'tr',
                { 'data-domain': x.domain },
                nama(x.domain, x.renew ? `${t('layanan.kol_perpanjang')}: ${rupiah(x.renew)}` : ''),
                x.available && x.register ? sel(x.register, t('layanan.lama_tahun', { n: 1 })) : h('td'),
                x.available && x.register
                  ? tombolPesan(true, () => pesan(x))
                  : h('td', { class: 'kanan' }, h('span', { class: 'redup kecil' }, t('layanan.terpakai'))),
              ),
            ),
          ),
        );
        // Kembali dari halaman masuk dengan nama lengkap → langsung buka formulirnya.
        const persis = r.results.find((x) => x.domain === q.toLowerCase() && x.available);
        if (persis && param.get('cari') === q && toko.auth.isLoggedIn()) pesan(persis);
      } catch (e) {
        const f = Galat.perIsian(e);
        if (f.q) {
          ganti(hasil);
          input.galat(f.q);
        } else ganti(hasil, Situs.kotakGalat(e, cari));
      } finally {
        pulih();
      }
    }
    if (param.get('cari')) setTimeout(cari);
    const populer = katalog.domain.tlds.filter((x) => x.popular);
    return [
      h(
        'form',
        {
          class: 'layanan-cari',
          novalidate: true,
          onsubmit: (e) => {
            e.preventDefault();
            void cari();
          },
        },
        input.el,
        tombol,
      ),
      hasil,
      populer.length
        ? h(
            'div',
            { style: { display: 'grid', gap: '12px' } },
            h('h2', { style: { fontSize: '17px' } }, t('layanan.harga_akhiran')),
            tabel(
              [[t('layanan.jenis.domain')], [t('layanan.kol_daftar'), true], [t('layanan.kol_perpanjang'), true]],
              populer.map((x) =>
                h(
                  'tr',
                  null,
                  h('td', null, h('span', { class: 'tebal' }, `.${x.tld}`)),
                  h('td', { class: 'kanan', 'data-label': t('layanan.kol_daftar') }, rupiah(x.register)),
                  h(
                    'td',
                    { class: 'kanan', 'data-label': t('layanan.kol_perpanjang') },
                    x.renew ? rupiah(x.renew) : '-',
                  ),
                ),
              ),
            ),
          )
        : null,
    ];
  }

  /* ---------- Hosting ---------- */
  function hosting() {
    const plans = katalog.hosting.plans;
    const bulan = Object.keys(plans[0]?.prices || {});
    let pilihBulan = bulan.includes(param.get('bulan')) ? param.get('bulan') : bulan[0];
    const wadah = h('div');
    function pesan(p, bln) {
      if (perluMasuk({ jenis: 'hosting', bulan: bln, pilih: p.plan })) return;
      const isianNama = Komponen.isian({
        id: 'ly-nama',
        label: t('layanan.nama_hosting'),
        bantu: t('layanan.nama_hosting_bantu'),
        maxlength: 40,
      });
      Layanan.dialogPesan(ctx, {
        judul: t('layanan.pesan_judul', { nama: p.name }),
        pilihan: Object.entries(p.prices).map(([m, harga]) => ({
          awal: m === bln,
          label: Layanan.lama({ months: Number(m) }),
          harga,
          kirim: { months: Number(m) },
        })),
        isi: isianNama.el,
        isian: { name: isianNama },
        ambil: () => ({ type: 'hosting', plan: p.plan, name: isianNama.input.value.trim().toLowerCase() }),
      });
    }
    const gambar = () =>
      ganti(
        wadah,
        tabel(
          KOLOM,
          plans.map((p) =>
            h(
              'tr',
              { 'data-paket': p.plan },
              nama(
                p.name,
                [t('layanan.disk', { disk: p.disk_gb }), ...(p.features || []).slice(1, 4)].join(' · '),
                p.popular,
              ),
              sel(p.prices[pilihBulan], Layanan.lama({ months: Number(pilihBulan) })),
              tombolPesan(true, () => pesan(p, pilihBulan)),
            ),
          ),
        ),
      );
    gambar();
    const awal = plans.find((p) => p.plan === param.get('pilih'));
    if (awal && toko.auth.isLoggedIn()) setTimeout(() => pesan(awal, pilihBulan));
    return [
      h(
        'div',
        { class: 'layanan-pilih' },
        h(
          'div',
          null,
          h('small', null, t('layanan.lama')),
          Layanan.segmen(
            bulan.map((b) => [b, Layanan.lama({ months: Number(b) })]),
            pilihBulan,
            (b) => {
              pilihBulan = b;
              gambar();
            },
            t('layanan.lama'),
          ),
        ),
      ),
      wadah,
    ];
  }

  /* ---------- GPU ---------- */
  function gpu() {
    const { cards, templates } = katalog.gpu;
    const semuaJam = [...new Set(cards.flatMap((c) => Object.keys(c.prices)))].sort((a, b) => a - b);
    let jam = semuaJam.includes(param.get('jam')) ? param.get('jam') : semuaJam[0];
    const wadah = h('div');
    const kunciKartu = (c) => `${c.gpu}:${c.count}`;
    function pesan(c, j) {
      if (perluMasuk({ jenis: 'gpu', jam: j, pilih: kunciKartu(c) })) return;
      const templat = Layanan.pilihan(
        'ly-templat',
        t('layanan.templat'),
        [...templates]
          .filter((x) => (x.min_vram_gb || 0) <= c.vram_gb)
          .sort((a, b) => (a.min_vram_gb || 0) - (b.min_vram_gb || 0))
          .map((x) => [x.template, x.description ? `${x.name} (${x.description})` : x.name]),
      );
      const ssh = Komponen.isian({
        id: 'ly-ssh',
        label: t('layanan.kunci_ssh'),
        placeholder: 'ssh-ed25519 AAAA…',
        required: false,
      });
      Layanan.dialogPesan(ctx, {
        judul: t('layanan.pesan_judul', { nama: c.count > 1 ? `${c.count}x ${c.name}` : c.name }),
        pilihan: Object.entries(c.prices).map(([x, harga]) => ({
          awal: x === j,
          label: Layanan.lama({ hours: Number(x) }),
          harga,
          kirim: { hours: Number(x) },
        })),
        isi: [templat.el, ssh.el],
        isian: { template: templat, ssh_key: ssh },
        ambil: () => ({
          type: 'gpu',
          gpu: c.gpu,
          count: c.count,
          template: templat.input.value,
          ssh_key: ssh.input.value.trim() || undefined,
        }),
      });
    }
    const gambar = () =>
      ganti(
        wadah,
        tabel(
          KOLOM,
          cards
            .filter((c) => c.prices[jam])
            .sort((a, b) => a.prices[jam].price - b.prices[jam].price)
            .map((c) =>
              h(
                'tr',
                { 'data-paket': kunciKartu(c) },
                nama(
                  c.count > 1 ? `${c.count}x ${c.name}` : c.name,
                  t('layanan.spek_gpu_sub', { vram: c.vram_gb * c.count }),
                  c.popular,
                ),
                sel(c.prices[jam], Layanan.lama({ hours: Number(jam) })),
                tombolPesan(true, () => pesan(c, jam)),
              ),
            ),
        ),
      );
    gambar();
    const awal = cards.find((c) => kunciKartu(c) === param.get('pilih') && c.prices[jam]);
    if (awal && toko.auth.isLoggedIn()) setTimeout(() => pesan(awal, jam));
    return [
      h(
        'div',
        { class: 'layanan-pilih' },
        h(
          'div',
          null,
          h('small', null, t('layanan.lama')),
          Layanan.segmen(
            semuaJam.map((j) => [j, Layanan.lama({ hours: Number(j) })]),
            jam,
            (j) => {
              jam = j;
              gambar();
            },
            t('layanan.lama'),
          ),
        ),
      ),
      wadah,
    ];
  }

  /* ---------- Studio ---------- */
  function studio() {
    const tombol = h(
      'button',
      { type: 'button', class: 'tombol tombol-utama' },
      t('layanan.buka_studio'),
      ikon('eksternal', 'ikon-kecil'),
    );
    tombol.addEventListener('click', async () => {
      if (perluMasuk({ jenis: 'studio' })) return;
      const pulih = Situs.sibuk(tombol);
      try {
        location.assign(await toko.services.portalLink({ type: 'studio' }));
      } catch (e) {
        Situs.toast(Galat.pesan(e), 'galat');
      }
      pulih();
    });
    return [
      h('div', null, tombol),
      tabel(
        [[t('layanan.jenis.studio')], [t('layanan.kol_harga'), true]],
        katalog.studio.tools.map((x) =>
          h(
            'tr',
            null,
            nama(x.name, x.description || ''),
            h(
              'td',
              { class: 'kanan', 'data-label': t('layanan.kol_harga') },
              x.from_price ? t('layanan.mulai', { harga: Format.rupiah(x.from_price) }) : '-',
            ),
          ),
        ),
      ),
    ];
  }

  const PANEL = { vps, domain, hosting, gpu, studio };
  let aktif = jenisAda.includes(param.get('jenis')) ? param.get('jenis') : jenisAda[0];
  const tab = h('div', { class: 'tab', role: 'group', 'aria-label': t('layanan.judul') });
  const panel = h('div', { class: 'layanan-tata', 'data-uji': 'panel-layanan' });
  function gambar() {
    ganti(
      tab,
      jenisAda.map((j) =>
        h(
          'button',
          {
            type: 'button',
            'aria-pressed': String(j === aktif),
            'data-jenis': j,
            onclick: () => {
              aktif = j;
              // Pilihan dari alamat hanya berlaku untuk pembukaan pertama.
              for (const k of [...param.keys()]) param.delete(k);
              history.replaceState(null, '', `?jenis=${j}`);
              gambar();
            },
          },
          t(`layanan.jenis.${j}`),
        ),
      ),
    );
    ganti(panel, h('p', { class: 'layanan-isi' }, t(`layanan.jenis_isi.${aktif}`)), PANEL[aktif]());
  }
  ganti(badan, tab, panel);
  gambar();
});
