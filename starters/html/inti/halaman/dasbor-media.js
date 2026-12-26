/*
 * INTI — jangan diedit. Lagu, video & suara (v1.6): buat musik, suara (TTS), dan video AI langsung dari browser
 * lewat gerbang AI toko (`toko.ai.gateway`) dengan kunci "Chat website" pelanggan. Harga = `price` dari API.
 * Hasil disimpan di perangkat ini (IndexedDB, 7 hari); video yang belum selesai dilanjutkan saat halaman dibuka lagi.
 */
Situs.halaman('dasbor-media', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti, param } = Situs;
  const { toko } = ctx;
  if (!Konfigurasi.fitur('media')) {
    location.replace(tautan('dasbor/'));
    return;
  }
  const judul = () => Komponen.judulDasbor(t('media.judul'), t('media.sub'));
  ganti(isi, judul(), Situs.memuat(6));

  let p;
  let semua;
  try {
    [p, semua] = await Promise.all([toko.me.get(), toko.store.models()]);
  } catch (e) {
    ganti(
      isi,
      judul(),
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }

  // [category API, ikon, kunci teks]
  const JENIS = [
    ['music', 'musik', 'musik'],
    ['speech', 'suara', 'suara'],
    ['video', 'video', 'video'],
  ];
  const perJenis = {};
  for (const [c] of JENIS)
    perJenis[c] = semua.filter(
      (m) => Katalog.media(m) && m.category === c && (!m.requires_purchase || p.has_purchased),
    );
  const adaJenis = JENIS.filter(([c]) => perJenis[c].length);

  if (!adaJenis.length) {
    ganti(
      isi,
      judul(),
      h(
        'div',
        { class: 'kartu kosong' },
        ikon('musik'),
        h('strong', null, t('media.kosong_judul')),
        h('p', null, t('media.kosong_isi')),
        h('a', { class: 'tombol', href: tautan('model/') }, t('media.lihat_model')),
      ),
    );
    return;
  }

  /* ---------- simpanan di perangkat ---------- */
  const awalan = `${toko.apiUrl}:${p.id}`;
  const kunciAntre = `toko-media-video:${awalan}`;
  const kunciModel = `toko-media-model:${awalan}`;
  const UMUR = 7 * 86400000;
  const MAKS_HASIL = 30;

  const db = (() => {
    let janji = null;
    const buka = () => {
      janji ??= new Promise((ok, no) => {
        const r = indexedDB.open('toko-media', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('hasil', { keyPath: 'id' });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
      return janji;
    };
    const kerja = async (mode, fn) => {
      const d = await buka();
      return new Promise((ok, no) => {
        const tx = d.transaction('hasil', mode);
        const r = fn(tx.objectStore('hasil'));
        tx.oncomplete = () => ok(r?.result);
        tx.onerror = () => no(tx.error);
      });
    };
    return {
      semua: async () => {
        try {
          const x = (await kerja('readonly', (s) => s.getAll())) || [];
          return x.filter((a) => a.pemilik === awalan);
        } catch {
          return [];
        }
      },
      simpan: (a) => kerja('readwrite', (s) => s.put(a)).catch(() => undefined),
      hapus: (id) => kerja('readwrite', (s) => s.delete(id)).catch(() => undefined),
    };
  })();

  const bacaAntre = () => {
    try {
      const a = JSON.parse(localStorage.getItem(kunciAntre) || '[]');
      return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && Date.now() - x.t < 86400000) : [];
    } catch {
      return [];
    }
  };
  const tulisAntre = (a) => {
    try {
      localStorage.setItem(kunciAntre, JSON.stringify(a.slice(-10)));
    } catch {
      /* storage penuh/diblokir */
    }
  };

  /* ---------- penghalang ---------- */
  let penghalang = null;
  if (!p.email_verified) {
    penghalang = h(
      'div',
      { class: 'pesan pesan-peringatan', style: { alignItems: 'center', flexWrap: 'wrap' } },
      ikon('surat', 'ikon-kecil'),
      h('span', { style: { flex: '1' } }, t('media.perlu_verifikasi')),
      h('a', { class: 'tombol tombol-kecil', href: tautan('verifikasi/') }, t('dasbor.verifikasi_tombol')),
    );
  } else if (!p.balance || p.balance.tokens <= 0) {
    penghalang = h(
      'div',
      { class: 'pesan pesan-peringatan', style: { alignItems: 'center', flexWrap: 'wrap' } },
      ikon('dompet', 'ikon-kecil'),
      h('span', { style: { flex: '1' } }, t('media.perlu_saldo')),
      h('a', { class: 'tombol tombol-kecil tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
    );
  }

  /* ---------- keadaan awal ---------- */
  const modelAwal = semua.find((m) => m.id === param.get('model'));
  let jenis =
    (modelAwal && perJenis[modelAwal.category]?.length && modelAwal.category) ||
    (perJenis[param.get('jenis')]?.length && param.get('jenis')) ||
    adaJenis[0][0];
  const pilihan = {};
  try {
    Object.assign(pilihan, JSON.parse(localStorage.getItem(kunciModel) || '{}'));
  } catch {
    /* abaikan */
  }
  if (modelAwal && perJenis[modelAwal.category]?.some((m) => m.id === modelAwal.id))
    pilihan[modelAwal.category] = modelAwal.id;
  const modelIni = () => perJenis[jenis].find((m) => m.id === pilihan[jenis]) || perJenis[jenis][0];

  /* ---------- isian ---------- */
  let nomorIsian = 0;
  /** Label + isian. Isian form (input/textarea/select) diberi <label for>; grup tombol memakai aria-labelledby. */
  const isian = (label, el, kanan) => {
    const id = `media-isian-${++nomorIsian}`;
    const formulir = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (formulir) el.id = id;
    else el.setAttribute('aria-labelledby', `${id}-l`);
    return h(
      'div',
      null,
      h(
        formulir ? 'label' : 'div',
        { class: 'label media-label', for: formulir ? id : null, id: `${id}-l` },
        h('span', null, label),
        kanan ? h('span', { 'aria-hidden': 'true' }, kanan) : null,
      ),
      el,
    );
  };
  const hitung = (el, maks) => {
    const s = h('span', { class: 'media-redup' });
    const segar = () => {
      s.textContent = maks ? `${Format.angka(el.value.length)}/${Format.angka(maks)}` : Format.angka(el.value.length);
    };
    el.addEventListener('input', segar);
    segar();
    s.segar = segar;
    return s;
  };
  const chip = (nilai, label, aktif) =>
    h('button', { type: 'button', 'data-nilai': nilai, 'aria-pressed': aktif ? 'true' : 'false' }, label);
  const grupChip = (daftar, nilaiAwal, onUbah) => {
    const g = h(
      'div',
      { class: 'media-chip', role: 'group' },
      daftar.map(([v, l]) => chip(v, l, v === nilaiAwal)),
    );
    g.nilai = nilaiAwal;
    g.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-nilai]');
      if (!b) return;
      for (const x of g.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
      g.nilai = b.dataset.nilai;
      onUbah?.(g.nilai);
    });
    return g;
  };

  // Musik
  const gaya = h('input', { class: 'input', maxlength: 400, placeholder: t('media.gaya_contoh') });
  const lirik = h('textarea', { class: 'input', rows: 6, maxlength: 3000, placeholder: t('media.lirik_contoh') });
  const instrumen = h('input', { type: 'checkbox' });
  const gayaCepat = h(
    'div',
    { class: 'media-chip' },
    String(t('media.gaya_cepat'))
      .split('|')
      .filter(Boolean)
      .map((g) =>
        h(
          'button',
          {
            type: 'button',
            onclick: () => {
              gaya.value = gaya.value.trim() ? `${gaya.value.trim()}, ${g.toLowerCase()}` : g.toLowerCase();
              gaya.dispatchEvent(new Event('input'));
            },
          },
          g,
        ),
      ),
  );
  // Suara
  const teks = h('textarea', { class: 'input', rows: 6, placeholder: t('media.teks_contoh') });
  const wadahSuara = h('div');
  // Video
  const adegan = h('textarea', { class: 'input', rows: 4, maxlength: 1500, placeholder: t('media.adegan_contoh') });
  const wadahRasio = h('div');
  const wadahDurasi = h('div');
  const foto = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', class: 'media-berkas' });
  const labelFoto = h('span', null, t('media.foto_pilih'));
  const wadahFoto = h(
    'div',
    null,
    h('div', { class: 'label media-label' }, h('span', null, t('media.foto')), h('span', { class: 'media-redup' })),
    h('label', { class: 'media-unggah' }, ikon('gambar'), labelFoto, foto),
  );
  foto.addEventListener('change', () => {
    labelFoto.textContent = foto.files?.[0]?.name || t('media.foto_pilih');
  });

  let pilihSuara = null;
  let pilihRasio = null;
  let pilihDurasi = null;

  const daftarModel = h('div', { class: 'media-model', role: 'radiogroup', 'aria-label': t('media.model') });
  const biayaNilai = h('b');
  const biayaKet = h('small');
  const biaya = h(
    'div',
    { class: 'media-biaya' },
    h('span', null, t('media.perkiraan'), h('br'), biayaKet),
    biayaNilai,
  );
  const tombolBuat = h('button', { type: 'submit', class: 'tombol tombol-utama media-kirim' });
  const galatForm = h('p', { class: 'media-galat', role: 'alert', hidden: true });
  const catatan = h('p', { class: 'media-catatan' }, ikon('info', 'ikon-kecil'), h('span'));
  const bagian = {
    music: h('div', { class: 'media-bag' }),
    speech: h('div', { class: 'media-bag' }),
    video: h('div', { class: 'media-bag' }),
  };
  bagian.music.append(
    isian(t('media.gaya'), gaya, hitung(gaya, 400)),
    gayaCepat,
    isian(t('media.lirik'), lirik, hitung(lirik, 3000)),
    h('label', { class: 'media-saklar' }, instrumen, h('span', null, t('media.instrumental'))),
  );
  const hitungTeks = h('span', { class: 'media-redup' });
  bagian.speech.append(wadahSuara, isian(t('media.teks'), teks, hitungTeks));
  bagian.video.append(isian(t('media.adegan'), adegan, hitung(adegan, 1500)), wadahDurasi, wadahRasio, wadahFoto);

  const form = h(
    'form',
    { class: 'kartu media-form', novalidate: true },
    isian(t('media.model'), daftarModel),
    bagian.music,
    bagian.speech,
    bagian.video,
    biaya,
    galatForm,
    tombolBuat,
    catatan,
  );

  function hargaKini(m) {
    const md = m.media || {};
    if (jenis === 'video') {
      const d = (md.durations || []).find((x) => String(x.seconds) === pilihDurasi?.nilai);
      return { rp: d?.price ?? m.price, ket: m.unit_label };
    }
    if (jenis === 'speech') {
      const n = teks.value.trim().length;
      return {
        rp: n ? Math.max(1, Math.ceil((m.price * n) / 1000)) : m.price,
        ket: n ? t('media.n_karakter', { n: Format.angka(n) }) : m.unit_label,
        kira: n > 0,
      };
    }
    return { rp: m.price, ket: m.unit_label };
  }

  function segarBiaya() {
    const m = modelIni();
    const hb = hargaKini(m);
    biayaNilai.textContent = (hb.kira ? '± ' : '') + Format.rupiah(hb.rp);
    const saldo = p.balance?.display ? t('media.saldo', { saldo: p.balance.display }) : '';
    biayaKet.textContent = [hb.ket, saldo].filter(Boolean).join(' · ');
    const maks = m.media?.max_characters || 5000;
    const n = teks.value.length;
    hitungTeks.textContent = `${Format.angka(n)}/${Format.angka(maks)}`;
    hitungTeks.classList.toggle('media-lebih', jenis === 'speech' && n > maks);
  }
  teks.addEventListener('input', segarBiaya);

  function kartuModel(m) {
    const md = m.media || {};
    let ciri = '';
    if (jenis === 'music') ciri = md.songs_per_request ? t('media.ciri_lagu', { n: md.songs_per_request }) : '';
    else if (jenis === 'speech')
      ciri = [
        md.voices_count ? t('media.ciri_suara', { n: md.voices_count }) : '',
        md.language === 'multi' ? t('media.multi_bahasa') : md.language || '',
      ]
        .filter(Boolean)
        .join(' · ');
    else
      ciri = [
        md.durations?.length > 1
          ? md.durations.map((d) => d.seconds).join('/') + t('media.detik_singkat')
          : md.duration_seconds
            ? `${md.duration_seconds}${t('media.detik_singkat')}`
            : '',
        md.resolutions?.[0] || '',
        md.image_input === 'wajib' ? t('media.perlu_foto') : '',
      ]
        .filter(Boolean)
        .join(' · ');
    const aktif = m.id === modelIni().id;
    return h(
      'button',
      {
        type: 'button',
        class: 'media-m',
        role: 'radio',
        'aria-checked': aktif ? 'true' : 'false',
        onclick: () => {
          pilihan[jenis] = m.id;
          try {
            localStorage.setItem(kunciModel, JSON.stringify(pilihan));
          } catch {
            /* abaikan */
          }
          gambarForm();
        },
      },
      Katalog.logo(m),
      h('span', { class: 'media-m-nama' }, h('strong', null, m.name), ciri ? h('small', null, ciri) : null),
      h(
        'span',
        { class: 'media-m-harga' },
        h('strong', null, Format.rupiah(m.price)),
        h('small', null, m.unit_label || ''),
      ),
    );
  }

  const labelRasio = (r) => {
    const x = String(t(`media.rasio.${r}`));
    return x.startsWith('media.') ? r : x;
  };

  function gambarForm() {
    const m = modelIni();
    const md = m.media || {};
    for (const [c] of JENIS) bagian[c].hidden = c !== jenis;
    ganti(daftarModel, perJenis[jenis].map(kartuModel));
    if (jenis === 'speech') {
      const suara = md.voices || [];
      pilihSuara = suara.length
        ? grupChip(
            suara.map((v) => [v.id, v.name]),
            suara.some((v) => v.id === pilihSuara?.nilai) ? pilihSuara.nilai : suara[0].id,
          )
        : null;
      ganti(wadahSuara, pilihSuara ? isian(t('media.suara'), pilihSuara) : null);
      teks.maxLength = md.max_characters || 5000;
    }
    if (jenis === 'video') {
      const rasio = md.aspect_ratios || [];
      pilihRasio = rasio.length
        ? grupChip(
            rasio.map((r) => [r, labelRasio(r)]),
            rasio[0],
          )
        : null;
      ganti(wadahRasio, pilihRasio ? isian(t('media.rasio_judul'), pilihRasio) : null);
      const dur = md.durations?.length
        ? md.durations
        : md.duration_seconds
          ? [{ seconds: md.duration_seconds, price: m.price }]
          : [];
      pilihDurasi =
        dur.length > 1
          ? grupChip(
              dur.map((d) => [String(d.seconds), `${d.seconds} ${t('media.detik')} · ${Format.rupiah(d.price)}`]),
              String(dur[0].seconds),
              segarBiaya,
            )
          : null;
      ganti(wadahDurasi, pilihDurasi ? isian(t('media.durasi'), pilihDurasi) : null);
      wadahFoto.hidden = !md.image_input;
      wadahFoto.querySelector('.media-redup').textContent =
        md.image_input === 'wajib' ? t('media.wajib') : t('media.opsional');
    }
    ganti(
      tombolBuat,
      ikon(JENIS.find(([c]) => c === jenis)[1], 'ikon-kecil'),
      h('span', null, t(`media.buat.${jenis}`)),
    );
    catatan.lastChild.textContent = t(`media.catatan.${jenis}`);
    galatForm.hidden = true;
    segarBiaya();
  }

  const tab = h(
    'div',
    { class: 'tab media-tab', role: 'tablist', 'aria-label': t('media.jenis') },
    adaJenis.map(([c, ik, k]) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          'data-jenis': c,
          'aria-selected': c === jenis ? 'true' : 'false',
          onclick: () => {
            jenis = c;
            for (const b of tab.querySelectorAll('button'))
              b.setAttribute('aria-selected', String(b.dataset.jenis === c));
            const u = new URL(location.href);
            u.searchParams.set('jenis', c);
            u.searchParams.delete('model');
            history.replaceState(null, '', u);
            gambarForm();
          },
        },
        ikon(ik),
        t(`media.tab.${k}`),
        h('b', null, String(perJenis[c].length)),
      ),
    ),
  );

  /* ---------- hasil ---------- */
  const daftarHasil = h('div', { class: 'media-daftar' });
  const kosongHasil = h('p', { class: 'media-kosong' }, t('media.hasil_kosong'));
  const urlBlob = new Map();
  const blobUrl = (a) => {
    if (!urlBlob.has(a.id)) urlBlob.set(a.id, URL.createObjectURL(a.blob));
    return urlBlob.get(a.id);
  };
  const jam = (ms) =>
    new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ekstensi = (tipe) =>
    ({ 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'video/mp4': 'mp4', 'image/svg+xml': 'svg' })[
      tipe
    ] || (tipe.split('/')[1] || 'bin').replace(/[^a-z0-9]/g, '');

  function segarKosong() {
    kosongHasil.hidden = !!daftarHasil.querySelector('.media-item');
  }

  function pemutar(a) {
    const url = blobUrl(a);
    const tipe = a.blob.type || '';
    if (tipe.startsWith('video/'))
      return h('video', { class: 'media-layar', src: url, controls: true, playsinline: true, preload: 'metadata' });
    if (tipe.startsWith('image/')) return h('img', { class: 'media-layar', src: url, alt: t('media.contoh_video') });
    return h('audio', { src: url, controls: true, preload: 'metadata' });
  }

  function kartuHasil(a) {
    const video = a.jenis === 'video';
    const tombolHapus = h(
      'button',
      {
        type: 'button',
        class: 'tombol tombol-hantu tombol-kecil',
        onclick: async () => {
          await db.hapus(a.id);
          const u = urlBlob.get(a.id);
          if (u) URL.revokeObjectURL(u);
          urlBlob.delete(a.id);
          el.remove();
          segarKosong();
        },
      },
      ikon('sampah', 'ikon-kecil'),
      t('media.hapus'),
    );
    const el = h(
      'article',
      { class: `media-item${video ? ' media-item-video' : ''}` },
      video
        ? null
        : h('div', { class: 'media-sampul', 'aria-hidden': 'true' }, ikon(a.jenis === 'music' ? 'musik' : 'suara')),
      h(
        'div',
        { class: 'media-item-isi' },
        video ? pemutar(a) : null,
        h(
          'div',
          { class: 'media-item-judul' },
          h('strong', null, a.judul),
          h('span', { class: 'lencana lencana-sukses' }, h('span', { class: 'titik' }), t('media.selesai')),
        ),
        h('div', { class: 'media-meta' }, [a.nama, a.ket, a.biaya, jam(a.t)].filter(Boolean).join(' · ')),
        video ? null : pemutar(a),
        h(
          'div',
          { class: 'media-aksi' },
          h(
            'a',
            { class: 'tombol tombol-kecil', href: blobUrl(a), download: `${a.berkas}.${ekstensi(a.blob.type || '')}` },
            ikon('unduh', 'ikon-kecil'),
            t('media.unduh'),
          ),
          a.isian
            ? h(
                'button',
                { type: 'button', class: 'tombol tombol-hantu tombol-kecil', onclick: () => pakaiLagi(a) },
                ikon('segar', 'ikon-kecil'),
                t('media.pakai_lagi'),
              )
            : null,
          tombolHapus,
        ),
      ),
    );
    return el;
  }

  function kartuProses(judulTeks, ketTeks) {
    const status = h('span', null, ketTeks);
    const el = h(
      'article',
      { class: 'media-item media-item-proses', 'aria-busy': 'true' },
      h(
        'div',
        { class: 'media-proses' },
        h('span', { class: 'media-putar', 'aria-hidden': 'true' }),
        h('div', null, h('strong', null, judulTeks), h('small', null, status)),
      ),
    );
    daftarHasil.prepend(el);
    segarKosong();
    return {
      status: (x) => {
        status.textContent = x;
      },
      galat: (pesan) => {
        el.removeAttribute('aria-busy');
        ganti(
          el,
          h(
            'div',
            { class: 'pesan pesan-galat', role: 'alert' },
            ikon('peringatan', 'ikon-kecil'),
            h('span', { style: { flex: '1' } }, h('strong', null, judulTeks), h('br'), pesan),
            h(
              'button',
              {
                type: 'button',
                class: 'tombol tombol-hantu tombol-kecil',
                onclick: () => {
                  el.remove();
                  segarKosong();
                },
              },
              t('umum.tutup'),
            ),
          ),
        );
      },
      jadi: (a) => {
        el.replaceWith(kartuHasil(a));
        segarKosong();
      },
    };
  }

  function pakaiLagi(a) {
    const x = a.isian || {};
    if (perJenis[a.jenis]?.some((m) => m.id === a.model)) pilihan[a.jenis] = a.model;
    tab.querySelector(`[data-jenis="${a.jenis}"]`)?.click();
    if (a.jenis === 'music') {
      gaya.value = x.prompt || '';
      lirik.value = x.lyrics || '';
      instrumen.checked = !!x.instrumental;
    } else if (a.jenis === 'speech') teks.value = x.input || '';
    else adegan.value = x.prompt || '';
    for (const el of [gaya, lirik, teks, adegan]) el.dispatchEvent(new Event('input'));
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- pembuatan ---------- */
  let apiKey = null;
  const kunci = async () => {
    apiKey ??= await Chat.siapkanKunci(toko, p.id, t('chat.nama_kunci'));
    return apiKey;
  };
  /** Panggil gerbang; kunci dicabut di tempat lain (401) → buat ulang sekali. */
  async function gerbang(i) {
    try {
      return await toko.ai.gateway({ ...i, apiKey: await kunci() });
    } catch (e) {
      if (e?.status !== 401) throw e;
      Chat.lupakanKunci(toko, p.id);
      apiKey = null;
      return toko.ai.gateway({ ...i, apiKey: await kunci() });
    }
  }
  // Galat yang artinya permintaan mungkin sudah diproses (dan ditagih) di server: jangan sarankan langsung ulang.
  const mungkinDiproses = (e) =>
    [502, 504, 524].includes(e?.status) || e?.code === 'timeout' || e?.code === 'network_error';
  const pesanGalat = (e) => (mungkinDiproses(e) ? t('media.mungkin_diproses') : Galat.pesan(e));

  async function saldoSesudah(rpSebelum, cadangan) {
    try {
      ctx.segarkanSaldo?.();
      const b = (await toko.me.get()).balance;
      p.balance = b;
      segarBiaya();
      const selisih = typeof rpSebelum === 'number' && typeof b?.rupiah === 'number' ? rpSebelum - b.rupiah : 0;
      return selisih > 0 ? Format.rupiah(selisih) : cadangan;
    } catch {
      return cadangan;
    }
  }

  const b64Blob = (b, tipe) => {
    const s = atob(b);
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new Blob([u], { type: tipe });
  };
  const TIPE_AUDIO = {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    flac: 'audio/flac',
  };
  const namaBerkas = (s) =>
    String(s || 'hasil')
      .replace(/[^\w\- ]+/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'hasil';
  const ringkas = (s, n = 48) => {
    const x = String(s || '')
      .trim()
      .replace(/\s+/g, ' ');
    return x.length > n ? `${x.slice(0, n - 1)}…` : x;
  };
  const bacaFoto = (f) =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = () => no(r.error);
      r.readAsDataURL(f);
    });

  async function simpanHasil(a) {
    const lengkap = { pemilik: awalan, t: Date.now(), ...a };
    await db.simpan(lengkap);
    try {
      localStorage.setItem(`toko-media-ada:${awalan}`, '1');
    } catch {
      /* abaikan */
    }
    // batasi jumlah & umur
    const x = (await db.semua()).sort((p1, p2) => p2.t - p1.t);
    for (const lama of x.slice(MAKS_HASIL)) await db.hapus(lama.id);
    return lengkap;
  }

  async function buatMusik(m, c, rpSebelum) {
    const body = { model: m.id, prompt: gaya.value.trim() };
    if (instrumen.checked) body.instrumental = true;
    else if (lirik.value.trim()) body.lyrics = lirik.value.trim();
    c.status(t('media.proses.music'));
    const r = await gerbang({ path: '/music/generations', body, timeoutMs: 900_000 });
    const j = await r.json();
    if (!Array.isArray(j?.data) || !j.data.length) throw new Error(t('media.hasil_kosong_server'));
    const biayaTeks = await saldoSesudah(rpSebelum, Format.rupiah(m.price));
    const hasil = [];
    for (const [i, x] of j.data.entries()) {
      if (!x?.b64_json) continue;
      const judulLagu = x.title || `${ringkas(body.prompt, 32)} (${i + 1})`;
      hasil.push(
        await simpanHasil({
          id: `m-${Date.now()}-${i}`,
          jenis: 'music',
          model: m.id,
          nama: m.name,
          judul: judulLagu,
          ket: x.duration
            ? `${Math.floor(x.duration / 60)}:${String(Math.round(x.duration % 60)).padStart(2, '0')}`
            : '',
          biaya: i === 0 ? biayaTeks : t('media.termasuk'),
          berkas: namaBerkas(judulLagu),
          isian: { prompt: body.prompt, lyrics: body.lyrics || '', instrumental: !!body.instrumental },
          blob: b64Blob(x.b64_json, TIPE_AUDIO[x.format] || 'audio/mpeg'),
        }),
      );
    }
    c.jadi(hasil[0]);
    for (const a of hasil.slice(1)) daftarHasil.querySelector('.media-item')?.after(kartuHasil(a));
  }

  async function buatSuara(m, c, rpSebelum) {
    const body = { model: m.id, input: teks.value.trim() };
    if (pilihSuara?.nilai) body.voice = pilihSuara.nilai;
    c.status(t('media.proses.speech'));
    const r = await gerbang({ path: '/audio/speech', body, timeoutMs: 180_000 });
    const blob = await r.blob();
    const suara = (m.media?.voices || []).find((v) => v.id === body.voice);
    c.jadi(
      await simpanHasil({
        id: `s-${Date.now()}`,
        jenis: 'speech',
        model: m.id,
        nama: m.name,
        judul: ringkas(body.input),
        ket: suara?.name || '',
        biaya: await saldoSesudah(rpSebelum, Format.rupiah(hargaKini(m).rp)),
        berkas: namaBerkas(`suara-${ringkas(body.input, 24)}`),
        isian: { input: body.input },
        blob,
      }),
    );
  }

  async function buatVideo(m, c, rpSebelum) {
    const body = { model: m.id, prompt: adegan.value.trim() };
    if (pilihDurasi?.nilai) body.duration = Number(pilihDurasi.nilai);
    else if (m.media?.duration_seconds) body.duration = m.media.duration_seconds;
    if (pilihRasio?.nilai) body.aspect_ratio = pilihRasio.nilai;
    const f = foto.files?.[0];
    if (f) body.image_url = await bacaFoto(f);
    c.status(t('media.mengirim'));
    const r = await gerbang({ path: '/videos/generations', body, timeoutMs: 120_000 });
    const j = await r.json();
    if (!j?.id) throw new Error(t('media.hasil_kosong_server'));
    const tugas = {
      id: String(j.id),
      model: m.id,
      nama: m.name,
      judul: ringkas(body.prompt),
      ket: [body.aspect_ratio, body.duration ? `${body.duration} ${t('media.detik')}` : ''].filter(Boolean).join(' · '),
      isian: { prompt: body.prompt },
      rp: rpSebelum,
      harga: hargaKini(m).rp,
      t: Date.now(),
    };
    tulisAntre([...bacaAntre(), tugas]);
    saldoSesudah(rpSebelum, '');
    await pantauVideo(tugas, c);
  }

  const tidur = (ms) => new Promise((s) => setTimeout(s, ms));
  async function pantauVideo(tg, c) {
    c.status(t('media.proses.video'));
    let gagalBeruntun = 0;
    const lepas = () => tulisAntre(bacaAntre().filter((x) => x.id !== tg.id));
    for (let n = 0; n < 240; n++) {
      let j = null;
      try {
        j = await (await gerbang({ path: `/videos/${encodeURIComponent(tg.id)}`, timeoutMs: 30_000 })).json();
      } catch (e) {
        // 429 / 5xx / jaringan = sementara: video tetap diproses di server.
        if (e?.status === 429 || !e?.status || e.status >= 500) {
          gagalBeruntun++;
          c.status(`${t('media.proses.video')} ${t('media.cek_ulang')}`);
          await tidur(Math.min(60_000, 8000 * 1.5 ** Math.min(gagalBeruntun, 6)));
          continue;
        }
        lepas();
        throw e;
      }
      gagalBeruntun = 0;
      if (j?.status === 'done' || j?.status === 'completed' || j?.status === 'succeeded') {
        const blob = await (
          await gerbang({ path: `/videos/${encodeURIComponent(tg.id)}/content`, timeoutMs: 300_000 })
        ).blob();
        lepas();
        c.jadi(
          await simpanHasil({
            id: `v-${tg.id}`,
            jenis: 'video',
            model: tg.model,
            nama: tg.nama,
            judul: tg.judul,
            ket: tg.ket,
            biaya: await saldoSesudah(tg.rp, tg.harga ? Format.rupiah(tg.harga) : ''),
            berkas: namaBerkas(`video-${tg.judul}`),
            isian: tg.isian,
            blob,
          }),
        );
        return;
      }
      if (!['queued', 'pending', 'rendering', 'processing', 'in_progress', 'running'].includes(j?.status)) {
        lepas();
        saldoSesudah(null, '');
        throw new Error(
          (j?.failure_reason || j?.error?.message || t('media.video_gagal')) +
            (j?.refunded ? ` ${t('media.dikembalikan')}` : ''),
        );
      }
      c.status(t('media.proses.video'));
      await tidur(8000);
    }
    c.galat(t('media.terlalu_lama'));
  }

  function periksa(m) {
    if (penghalang) return t(p.email_verified ? 'media.perlu_saldo' : 'media.perlu_verifikasi');
    if (jenis === 'music' && !gaya.value.trim()) return t('media.wajib_gaya');
    if (jenis === 'speech') {
      const n = teks.value.trim().length;
      if (!n) return t('media.wajib_teks');
      const maks = m.media?.max_characters || 5000;
      if (n > maks) return t('media.terlalu_panjang', { maks: Format.angka(maks) });
    }
    if (jenis === 'video') {
      if (!adegan.value.trim()) return t('media.wajib_adegan');
      const f = foto.files?.[0];
      if (m.media?.image_input === 'wajib' && !f) return t('media.wajib_foto');
      if (f && f.size > 6 * 1024 * 1024) return t('media.foto_besar');
    }
    return '';
  }

  let sibuk = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sibuk) return;
    const m = modelIni();
    const g = periksa(m);
    galatForm.hidden = !g;
    galatForm.textContent = g;
    if (g) return;
    const j = jenis;
    // Video berjalan di latar: boleh membuat lagi. Musik/suara: tunggu selesai.
    sibuk = j !== 'video';
    tombolBuat.disabled = sibuk;
    const c = kartuProses(`${t(`media.tab.${JENIS.find(([x]) => x === j)[2]}`)} · ${m.name}`, t('media.menyiapkan'));
    const rpSebelum = p.balance?.rupiah;
    try {
      if (j === 'music') await buatMusik(m, c, rpSebelum);
      else if (j === 'speech') await buatSuara(m, c, rpSebelum);
      else await buatVideo(m, c, rpSebelum);
    } catch (err) {
      c.galat(err instanceof Error && !err.code ? err.message : pesanGalat(err));
      saldoSesudah(null, '');
    } finally {
      sibuk = false;
      tombolBuat.disabled = false;
    }
  });

  /* ---------- susun ---------- */
  gambarForm();
  ganti(
    isi,
    judul(),
    penghalang,
    adaJenis.length > 1 ? tab : null,
    h(
      'div',
      { class: 'media-dua' },
      form,
      h(
        'section',
        { class: 'kartu media-hasil', 'aria-live': 'polite', 'aria-label': t('media.hasil') },
        h('div', { class: 'media-hasil-k' }, h('h2', null, t('media.hasil')), h('small', null, t('media.hasil_ket'))),
        kosongHasil,
        daftarHasil,
      ),
    ),
  );

  // Hasil tersimpan (≤ 7 hari) + video yang belum selesai.
  const tersimpan = (await db.semua()).sort((a, b) => b.t - a.t);
  for (const a of tersimpan) {
    if (Date.now() - a.t > UMUR) await db.hapus(a.id);
    else daftarHasil.append(kartuHasil(a));
  }
  segarKosong();
  for (const tg of bacaAntre()) {
    const c = kartuProses(`${t('media.tab.video')} · ${tg.nama}`, t('media.proses.video'));
    pantauVideo(tg, c).catch((err) => c.galat(err instanceof Error && !err.code ? err.message : pesanGalat(err)));
  }
});
