/*
 * INTI — jangan diedit (diperbarui otomatis). Ubah tampilan lewat tema/gaya.css, tema/teks.js, tema/tema.js.
 *
 * Kerangka situs: membuat klien SDK dari config.js, memuat data toko, menggambar kepala/kaki,
 * menjaga halaman dasbor (wajib masuk), dan menyediakan alat bantu untuk halaman:
 *   Situs.h()        membuat elemen DOM dengan aman (teks selalu textContent, tidak pernah innerHTML)
 *   Situs.t()        mengambil teks dari tema/teks.js
 *   Situs.tautan()   alamat relatif terhadap akar situs
 *   Situs.toast(), Situs.konfirmasi(), Situs.salin()
 *   Situs.halaman(nama, fn)  dipanggil berkas inti/halaman/*.js
 */
(() => {
  const AKAR = window.TOKO_AKAR || new URL('./', location.href).href;
  const TEKS = window.TEKS || {};
  // Teks bawaan inti: dipakai bila kunci belum ada di tema/teks.js (mis. sesudah pembaruan template).
  const TEKS_BAWAAN = window.TEKS_BAWAAN || {};
  const IKON = window.TOKO_IKON || {};
  const TEMA = window.TOKO_TEMA || {};
  const SVG = 'http://www.w3.org/2000/svg';

  /* ---------- teks ---------- */

  /** t('masuk.judul', { toko: 'X' }) → teks dengan {toko} diganti. */
  function t(jalur, isi) {
    const ambil = (akar) => jalur.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), akar);
    let nilai = ambil(TEKS);
    if (nilai === undefined) nilai = ambil(TEKS_BAWAAN);
    if (nilai === undefined) return jalur;
    if (typeof nilai !== 'string') return nilai;
    if (isi) {
      nilai = nilai.replace(/\{(\w+)\}/g, (m, k) => (isi[k] !== undefined && isi[k] !== null ? String(isi[k]) : m));
    }
    return nilai;
  }

  /* ---------- DOM aman ---------- */

  /**
   * h('a', { href, class, onclick }, 'teks', anak...) — anak string selalu menjadi node teks.
   * Atribut khusus: class, style (objek), dataset (objek), on<event> (fungsi), boolean (hidden, disabled).
   */
  function h(tag, attrs, ...anak) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, String(v));
      }
    }
    tempel(el, anak);
    return el;
  }

  function tempel(el, anak) {
    for (const a of anak.flat(Infinity)) {
      if (a === null || a === undefined || a === false || a === true) continue;
      el.append(a instanceof Node ? a : document.createTextNode(String(a)));
    }
    return el;
  }

  /** Kosongkan elemen lalu isi dengan anak baru. */
  function ganti(el, ...anak) {
    el.replaceChildren();
    return tempel(el, anak);
  }

  /** Ikon SVG dari tema/ikon.js (data tepercaya milik situs, bukan data server). */
  function ikon(nama, kelas) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', `ikon${kelas ? ` ${kelas}` : ''}`);
    svg.innerHTML = IKON[nama] || '';
    return svg;
  }

  function logoGoogle() {
    const s = document.createElement('span');
    s.innerHTML = window.TOKO_LOGO_GOOGLE || '';
    return s.firstElementChild || s;
  }

  /* ---------- alamat ---------- */

  /** Alamat di dalam situs: tautan('harga/') → <akar>harga/ */
  function tautan(jalur) {
    return AKAR + String(jalur || '').replace(/^\/+/, '');
  }

  function pergi(jalur) {
    location.assign(tautan(jalur));
  }

  /** Jalur halaman sekarang relatif terhadap akar (untuk ?ke=). */
  function jalurSekarang() {
    const penuh = location.href.split('#')[0];
    return penuh.startsWith(AKAR) ? penuh.slice(AKAR.length) : '';
  }

  /** ?ke= hanya boleh jalur relatif di situs ini (mencegah open redirect). */
  function jalurAman(ke, cadangan) {
    if (!ke || typeof ke !== 'string') return cadangan;
    // Karakter kontrol/spasi ditolak: browser membuang tab/baris baru dari URL.
    for (const c of ke) {
      const k = c.codePointAt(0);
      if (k < 0x20 || (k >= 0x7f && k <= 0x9f)) return cadangan;
    }
    if (/\s/.test(ke) || ke.includes('\\')) return cadangan;
    if (/^[a-z][a-z0-9+.-]*:/i.test(ke) || ke.startsWith('/')) return cadangan;
    // Hasil akhir wajib tetap di bawah akar situs ini (tanpa '//' hasil '../'); dikembalikan dalam bentuk ternormalkan.
    try {
      const u = new URL(ke, AKAR);
      if (!u.href.startsWith(AKAR) || u.pathname.includes('//')) return cadangan;
      return u.href.slice(AKAR.length) || cadangan;
    } catch {
      return cadangan;
    }
  }

  function urlAman(u) {
    try {
      const x = new URL(u);
      return x.protocol === 'https:' || x.protocol === 'http:' || x.protocol === 'mailto:' || x.protocol === 'tg:'
        ? x.href
        : null;
    } catch {
      return null;
    }
  }

  const param = new URLSearchParams(location.search);

  /* ---------- toast & dialog ---------- */

  let wadahToast = null;
  function toast(teks, jenis) {
    if (!teks) return;
    if (!wadahToast) {
      wadahToast = h('div', { class: 'toast-wadah', role: 'status', 'aria-live': 'polite' });
      document.body.append(wadahToast);
    }
    const el = h(
      'div',
      { class: `toast${jenis === 'galat' ? ' toast-galat' : ''}` },
      ikon(jenis === 'galat' ? 'peringatan' : 'centang', 'ikon-kecil'),
      h('span', null, teks),
    );
    wadahToast.append(el);
    setTimeout(() => el.remove(), jenis === 'galat' ? 6000 : 3500);
  }

  /** Dialog konfirmasi → Promise<boolean>. */
  function konfirmasi({ judul, isi, ya, bahaya }) {
    return new Promise((selesai) => {
      const tombolYa = h('button', { class: `tombol ${bahaya ? 'tombol-bahaya' : 'tombol-utama'}`, value: 'ya' }, ya);
      const tombolBatal = h('button', { class: 'tombol', value: 'batal', type: 'button' }, t('umum.batal'));
      const dlg = h(
        'dialog',
        { class: 'dialog', 'aria-labelledby': 'dialog-judul' },
        h(
          'form',
          { method: 'dialog', class: 'dialog-isi' },
          h('h2', { id: 'dialog-judul' }, judul),
          isi ? h('p', { class: 'redup' }, isi) : null,
          h('div', { class: 'dialog-aksi' }, tombolBatal, tombolYa),
        ),
      );
      tombolBatal.addEventListener('click', () => dlg.close('batal'));
      dlg.addEventListener('close', () => {
        selesai(dlg.returnValue === 'ya');
        dlg.remove();
      });
      document.body.append(dlg);
      dlg.showModal();
      tombolBatal.focus();
    });
  }

  /** Dialog bebas (mis. tampilkan kunci baru). Mengembalikan elemen dialog. */
  function dialog(isi, opsi) {
    const dlg = h(
      'dialog',
      { class: 'dialog', 'aria-label': opsi?.label || '' },
      h('div', { class: 'dialog-isi' }, isi),
    );
    dlg.addEventListener('close', () => {
      opsi?.saatTutup?.();
      dlg.remove();
    });
    if (opsi?.tahan) dlg.addEventListener('cancel', (e) => e.preventDefault());
    document.body.append(dlg);
    dlg.showModal();
    return dlg;
  }

  async function salin(teks, tombol) {
    try {
      await navigator.clipboard.writeText(teks);
    } catch {
      // Cadangan untuk konteks tanpa izin clipboard.
      const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } });
      ta.value = teks;
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (tombol) {
      const label = tombol.querySelector('span');
      if (label) {
        const lama = label.textContent;
        label.textContent = t('umum.tersalin');
        setTimeout(() => {
          label.textContent = lama;
        }, 1600);
      }
    } else {
      toast(t('umum.tersalin'));
    }
  }

  /** Tombol sibuk: nonaktif + pemutar; kembalikan fungsi pemulih. */
  function sibuk(tombol) {
    const isiLama = Array.from(tombol.childNodes);
    tombol.disabled = true;
    tombol.setAttribute('aria-busy', 'true');
    tombol.replaceChildren(h('span', { class: 'putar', 'aria-hidden': 'true' }), ...isiLama);
    return () => {
      tombol.disabled = false;
      tombol.removeAttribute('aria-busy');
      tombol.replaceChildren(...isiLama);
    };
  }

  /* ---------- warna merek ---------- */

  function terapkanWarna(warna) {
    if (!/^#[0-9a-f]{6}$/i.test(warna || '')) return;
    const r = parseInt(warna.slice(1, 3), 16) / 255;
    const g = parseInt(warna.slice(3, 5), 16) / 255;
    const b = parseInt(warna.slice(5, 7), 16) / 255;
    const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const akar = document.documentElement.style;
    akar.setProperty('--warna-merek', warna);
    // Warna terang (kuning, hijau muda) → teks tombol gelap agar kontras tetap AA.
    akar.setProperty('--merek-teks', L > 0.45 ? '#0e1726' : '#ffffff');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', warna);
  }

  /* ---------- kepala & kaki ---------- */

  function logo(store) {
    const nama = store?.name || '';
    const gambar = store?.logo_url ? urlAman(store.logo_url) : null;
    return h(
      'a',
      { class: 'logo', href: tautan('') },
      gambar
        ? h('img', { src: gambar, alt: '', width: 32, height: 32 })
        : nama.trim()
          ? h('span', { class: 'logo-huruf', 'aria-hidden': 'true' }, nama.trim()[0].toUpperCase())
          : null,
      h('span', null, nama),
    );
  }

  const NAV_PUBLIK = [
    ['', 'nav.beranda', 'rumah'],
    ['harga/', 'nav.harga', 'tag'],
    ['model/', 'nav.model', 'model'],
  ];

  function kepala(ctx) {
    const aktif = (j) => (ctx.jalurNav === j ? 'page' : null);
    const aksi = h('div', { class: 'kepala-aksi' });
    const menuHp = h('div', { class: 'menu-hp', id: 'menu-hp', hidden: true });
    const tombolMenu = h(
      'button',
      {
        class: 'tombol tombol-hantu tombol-ikon tombol-menu',
        'aria-expanded': 'false',
        'aria-controls': 'menu-hp',
        'aria-label': t('nav.menu'),
        onclick: () => {
          const buka = menuHp.hidden;
          menuHp.hidden = !buka;
          tombolMenu.setAttribute('aria-expanded', String(buka));
          ganti(tombolMenu, ikon(buka ? 'tutup' : 'menu'));
        },
      },
      ikon('menu'),
    );

    function isiAksi() {
      const sudah = ctx.toko.auth.isLoggedIn();
      ganti(
        aksi,
        sudah
          ? h('a', { class: 'tombol tombol-utama sembunyi-hp', href: tautan('dasbor/') }, t('nav.dasbor'))
          : [
              h('a', { class: 'tombol tombol-hantu sembunyi-hp', href: tautan('masuk/') }, t('nav.masuk')),
              h('a', { class: 'tombol tombol-utama sembunyi-hp', href: tautan('daftar/') }, t('nav.daftar')),
            ],
        tombolMenu,
      );
      ganti(
        menuHp,
        NAV_PUBLIK.map(([j, k, i]) => h('a', { href: tautan(j), 'aria-current': aktif(j) }, ikon(i), t(k))),
        sudah
          ? h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/') }, t('nav.dasbor'))
          : [
              h('a', { href: tautan('masuk/') }, ikon('pengguna'), t('nav.masuk')),
              h('a', { class: 'tombol tombol-utama', href: tautan('daftar/') }, t('nav.daftar')),
            ],
      );
    }
    isiAksi();
    ctx.toko.auth.onChange(isiAksi);

    return h(
      'header',
      { class: 'kepala' },
      h(
        'div',
        { class: 'wadah' },
        logo(ctx.store),
        h(
          'nav',
          { class: 'nav', 'aria-label': 'Utama' },
          NAV_PUBLIK.map(([j, k]) => h('a', { href: tautan(j), 'aria-current': aktif(j) }, t(k))),
        ),
        aksi,
      ),
      menuHp,
    );
  }

  function kaki(ctx) {
    const s = ctx.store || {};
    const c = s.contact || {};
    const kontak = [];
    if (c.email) kontak.push(h('li', null, h('a', { href: `mailto:${c.email}` }, c.email)));
    const wa = c.whatsapp_url && urlAman(c.whatsapp_url);
    if (wa) kontak.push(h('li', null, h('a', { href: wa, rel: 'noopener', target: '_blank' }, t('kaki.whatsapp'))));
    const tg = c.telegram_url && urlAman(c.telegram_url);
    if (tg) kontak.push(h('li', null, h('a', { href: tg, rel: 'noopener', target: '_blank' }, t('kaki.telegram'))));
    if (c.telegram_bot && /^[A-Za-z0-9_]{3,64}$/.test(c.telegram_bot)) {
      kontak.push(
        h(
          'li',
          null,
          h('a', { href: `https://t.me/${c.telegram_bot}`, rel: 'noopener', target: '_blank' }, t('kaki.bot')),
        ),
      );
    }
    return h(
      'footer',
      { class: 'kaki' },
      h(
        'div',
        { class: 'wadah' },
        h('div', null, logo(s), s.tagline ? h('p', { class: 'kaki-tentang' }, s.tagline) : null),
        h(
          'div',
          null,
          h('h3', null, t('kaki.produk')),
          h(
            'ul',
            null,
            h('li', null, h('a', { href: tautan('harga/') }, t('nav.harga'))),
            h('li', null, h('a', { href: tautan('model/') }, t('nav.model'))),
            h('li', null, h('a', { href: tautan('daftar/') }, t('nav.daftar'))),
            h('li', null, h('a', { href: tautan('dasbor/') }, t('nav.dasbor'))),
          ),
        ),
        h(
          'div',
          null,
          h('h3', null, t('kaki.bantuan')),
          h(
            'ul',
            null,
            kontak,
            h('li', null, h('a', { href: tautan('syarat/') }, t('legal.syarat_judul'))),
            h('li', null, h('a', { href: tautan('privasi/') }, t('legal.privasi_judul'))),
          ),
        ),
      ),
      h(
        'div',
        { class: 'kaki-bawah' },
        h(
          'div',
          { class: 'wadah' },
          s.name
            ? t('kaki.hak_cipta', { tahun: new Date().getFullYear(), toko: s.name })
            : t('kaki.hak_cipta_tanpa_nama', { tahun: new Date().getFullYear() }),
        ),
      ),
    );
  }

  /* ---------- dasbor ---------- */

  const MENU_DASBOR = [
    ['dasbor/', 'ringkasan', 'rumah'],
    ['dasbor/isi-saldo/', 'isi_saldo', 'isi'],
    ['dasbor/riwayat/', 'riwayat', 'riwayat'],
    ['dasbor/kunci/', 'kunci', 'kunci'],
    ['dasbor/pemakaian/', 'pemakaian', 'grafik'],
    ['dasbor/chat/', 'chat', 'chat'],
    ['dasbor/akun/', 'akun', 'pengguna'],
  ];

  function tataDasbor(ctx, isi) {
    const sisi = h(
      'nav',
      { class: 'dasbor-sisi', 'aria-label': 'Dasbor' },
      MENU_DASBOR.map(([j, k, i]) =>
        h('a', { href: tautan(j), 'aria-current': ctx.jalurNav === j ? 'page' : null }, ikon(i), t(`dasbor.menu.${k}`)),
      ),
    );
    // Di HP menu bergulir mendatar: geser supaya item aktif terlihat.
    requestAnimationFrame(() => {
      const a = sisi.querySelector('[aria-current="page"]');
      if (a && sisi.scrollWidth > sisi.clientWidth)
        sisi.scrollLeft = a.offsetLeft - (sisi.clientWidth - a.offsetWidth) / 2;
    });
    return h('div', { class: 'wadah' }, h('div', { class: 'dasbor' }, sisi, isi));
  }

  /* ---------- status muat / galat ---------- */

  function memuat(baris) {
    return h(
      'div',
      { class: 'kartu kartu-isi', 'aria-busy': 'true', 'aria-label': t('umum.memuat') },
      Array.from({ length: baris || 3 }, (_, i) =>
        h('span', { class: 'muat', style: { width: `${90 - i * 18}%`, marginTop: i ? '12px' : '0' } }),
      ),
    );
  }

  function kotakGalat(e, ulang) {
    return h(
      'div',
      { class: 'kartu kosong', role: 'alert' },
      ikon('peringatan'),
      h('strong', null, t('umum.gagal_muat')),
      h('span', null, Galat.pesan(e)),
      ulang ? h('button', { class: 'tombol', onclick: ulang }, ikon('segar', 'ikon-kecil'), t('umum.coba_lagi')) : null,
    );
  }

  function lencanaStatus(status) {
    const kelas = {
      pending: 'lencana-peringatan',
      paid: 'lencana-sukses',
      expired: '',
      cancelled: '',
      refunded: 'lencana-merek',
    };
    return h(
      'span',
      { class: `lencana ${kelas[status] ?? ''}` },
      h('span', { class: 'titik' }),
      t(`riwayat.status.${status}`),
    );
  }

  /* ---------- boot ---------- */

  let fnHalaman = null;
  let sudahBoot = false;

  function halaman(_nama, fn) {
    fnHalaman = fn;
    if (!sudahBoot) {
      sudahBoot = true;
      boot().catch((e) => {
        console.error(e);
        const isi = document.getElementById('isi') || document.body;
        ganti(
          isi,
          h(
            'div',
            { class: 'wadah', style: { padding: '48px 20px' } },
            kotakGalat(e, () => location.reload()),
          ),
        );
      });
    }
  }

  async function boot() {
    await window.TOKO_SDK_SIAP;
    if (!window.BangunWebToko) throw new Error('SDK toko tidak termuat. Periksa koneksi lalu muat ulang halaman.');

    const cfg = window.TOKO_CONFIG || {};
    const toko = window.BangunWebToko.createToko({
      apiUrl: cfg.apiUrl || undefined,
      publishableKey: cfg.publishableKey || undefined,
      appVersion: `toko-html/${window.TOKO_HTML_VERSI || '0.0.0'}`,
    });

    const body = document.body;
    const tata = body.dataset.tata || 'biasa'; // biasa | auth | dasbor
    const wajibMasuk = body.hasAttribute('data-wajib-masuk') || tata === 'dasbor';
    const jalur = jalurSekarang().split('?')[0];
    const jalurNav = jalur.replace(/index\.html$/, '');

    const ctx = {
      toko,
      store: null,
      param,
      jalur,
      jalurNav,
      akar: AKAR,
      // alat bantu
      t,
      h,
      ganti,
      ikon,
      tautan,
      pergi,
    };
    window.Situs.ctx = ctx;

    // Sesi lebih dulu (cepat, dari storage) agar halaman dasbor bisa langsung dialihkan bila belum masuk.
    await toko.auth.ready();
    // Tanpa sesi → jangan tinggalkan kunci/riwayat chat di perangkat (komputer bersama).
    if (!toko.auth.isLoggedIn()) window.Chat?.hapusJejak(toko);
    if (wajibMasuk && !toko.auth.isLoggedIn()) {
      location.replace(tautan(`masuk/?ke=${encodeURIComponent(jalurSekarang())}`));
      return;
    }

    // Data toko terakhir disimpan di perangkat: bila server lambat/putus sesaat, merek (nama, logo, warna)
    // tetap tampil dari salinan ini, bukan tampilan polos tanpa nama.
    const kunciStore = `toko:store:${cfg.apiUrl || ''}|${String(cfg.publishableKey || '').slice(0, 24)}`;
    try {
      ctx.store = await toko.store.get();
      simpanStore(kunciStore, ctx.store);
    } catch (e) {
      const salinan = galatSementara(e) ? bacaStore(kunciStore) : null;
      if (salinan) ctx.store = salinan;
      else {
        ctx.galatToko = e;
        ctx.store = { name: '', features: {}, contact: {} };
      }
    }
    terapkanWarna(ctx.store.color);

    // Judul tab: "<halaman> · <toko>"
    const kunciMeta = body.dataset.meta;
    if (ctx.store.name) {
      // Beranda: "<toko> · <tagline>" (sama dengan starter Next), halaman lain "<halaman> · <toko>".
      if (kunciMeta === 'beranda' || !kunciMeta) {
        document.title = ctx.store.tagline ? `${ctx.store.name} · ${ctx.store.tagline}` : ctx.store.name;
      } else document.title = `${t(`meta.${kunciMeta}`, { toko: ctx.store.name })} · ${ctx.store.name}`;
      if (ctx.store.logo_url && urlAman(ctx.store.logo_url)) {
        const ikonTab = document.querySelector('link[rel="icon"]');
        if (ikonTab) ikonTab.href = ctx.store.logo_url;
      }
      const desk = document.querySelector('meta[name="description"]');
      if (desk && (ctx.store.description || ctx.store.tagline)) {
        desk.setAttribute('content', ctx.store.description || ctx.store.tagline);
      }
    }

    // Kerangka
    const banner = [];
    if (toko.isDemo) {
      banner.push(
        h(
          'div',
          { class: 'banner banner-contoh', role: 'note' },
          h('div', { class: 'wadah' }, ikon('info', 'ikon-kecil'), h('span', null, t('contoh.banner'))),
        ),
      );
    }
    // Dibuka langsung dari disk (klik dua kali index.html): API menolak (Origin "null") dan tautan antarhalaman
    // menuju folder. Tampilkan petunjuk unggah ke hosting, bukan pesan "Toko sedang disiapkan".
    if (location.protocol === 'file:') banner.push(bannerBerkas());
    else if (ctx.galatToko) banner.push(bannerGalat(ctx.galatToko));

    const isi = h('main', { id: 'isi', tabindex: '-1' });
    const lompat = h('a', { class: 'lompat', href: '#isi' }, t('umum.lewati'));
    // Tata auth tanpa kaki. Jangan masukkan null ke replaceChildren: DOM mengubahnya jadi teks "null".
    body.replaceChildren(lompat, ...banner, kepala(ctx), isi, ...(tata === 'auth' ? [] : [kaki(ctx)]));
    body.classList.add(`tata-${tata}`);

    // Keluar di tab lain → tinggalkan halaman dasbor.
    toko.auth.onChange((s) => {
      if (!s) window.Chat?.hapusJejak(toko);
      if (!s && wajibMasuk && !window.Situs.sedangKeluar) location.replace(tautan('masuk/'));
    });

    let wadahHalaman = isi;
    if (tata === 'dasbor') {
      const isiDasbor = h('section', { class: 'dasbor-isi' });
      isi.append(tataDasbor(ctx, isiDasbor));
      wadahHalaman = isiDasbor;
    }

    if (fnHalaman) await fnHalaman(ctx, wadahHalaman);
    TEMA.sesudahRender?.(body.dataset.halaman, ctx);
  }

  /** Petunjuk teknis hanya untuk pengembang: localhost/127.x/[::1]/*.local atau ?debug di alamat. */
  function modePengembang() {
    const host = location.hostname;
    return (
      host === 'localhost' ||
      host === '[::1]' ||
      /^127\./.test(host) ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      param.has('debug')
    );
  }

  function bannerBerkas() {
    return h(
      'div',
      { class: 'banner banner-galat', role: 'alert' },
      h(
        'div',
        { class: 'wadah' },
        ikon('peringatan', 'ikon-kecil'),
        h('span', null, [h('strong', null, t('galat_berkas.judul')), ' ', t('galat_berkas.isi')]),
      ),
    );
  }

  const UMUR_STORE = 7 * 24 * 3600 * 1000;
  function simpanStore(kunci, store) {
    try {
      localStorage.setItem(kunci, JSON.stringify({ w: Date.now(), s: store }));
    } catch {}
  }
  function bacaStore(kunci) {
    try {
      const d = JSON.parse(localStorage.getItem(kunci) || 'null');
      return d?.s?.name && Date.now() - d.w < UMUR_STORE ? d.s : null;
    } catch {
      return null;
    }
  }
  /** Galat yang kemungkinan sesaat (jaringan, waktu habis, server 5xx), bukan salah pasang (origin/kunci). */
  function galatSementara(e) {
    return !!e && (e.code === 'timeout' || e.code === 'network_error' || (e.status || 0) >= 500);
  }

  function bannerGalat(e) {
    const asal = location.origin;
    let teks = [Galat.pesan(e)];
    if (e && e.code === 'origin_not_allowed') {
      teks = modePengembang()
        ? [h('strong', null, t('galat_origin.judul')), ' ', t('galat_origin.isi', { origin: asal })]
        : [t('galat_origin.pengunjung', { origin: asal })];
    }
    return h(
      'div',
      { class: 'banner banner-galat', role: 'alert' },
      h(
        'div',
        { class: 'wadah' },
        ikon('peringatan', 'ikon-kecil'),
        h('span', null, teks),
        galatSementara(e)
          ? h(
              'button',
              { type: 'button', class: 'tombol tombol-kecil', onclick: () => location.reload() },
              t('umum.coba_lagi'),
            )
          : null,
      ),
    );
  }

  window.Situs = {
    t,
    h,
    ganti,
    tempel,
    ikon,
    logoGoogle,
    tautan,
    pergi,
    jalurAman,
    jalurSekarang,
    urlAman,
    param,
    toast,
    konfirmasi,
    dialog,
    salin,
    sibuk,
    memuat,
    kotakGalat,
    lencanaStatus,
    halaman,
    ctx: null,
    /** true selama keluar yang disengaja (halaman akun) agar tidak dialihkan ke /masuk. */
    sedangKeluar: false,
  };
})();
