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
  // Ikon bawaan inti: dipakai bila nama ikon belum ada di tema/ikon.js (mis. sesudah pembaruan template).
  const IKON_BAWAAN = window.TOKO_IKON_BAWAAN || {};
  const TEMA = window.TOKO_TEMA || {};
  const SVG = 'http://www.w3.org/2000/svg';
  // Pengaturan mitra di tema/tema.js (merek, menu, fitur, kontak, pengumuman, analitik, tautan aplikasi).
  const Atur = window.Konfigurasi;
  Atur.pasangTampilan();
  Atur.pasangAnalitik();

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
    svg.innerHTML = IKON[nama] || IKON_BAWAAN[nama] || '';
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
    const lum = (rr, gg, bb) => 0.2126 * lin(rr) + 0.7152 * lin(gg) + 0.0722 * lin(bb);
    const L = lum(r, g, b);
    const akar = document.documentElement.style;
    akar.setProperty('--warna-merek', warna);
    // Teks tombol: putih atau gelap, mana yang kontrasnya lebih tinggi (amber/oranye/hijau 500 → gelap).
    const kontras = (a, c) => (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
    akar.setProperty('--merek-teks', kontras(L, 1) >= kontras(L, 0.0088) ? '#ffffff' : '#0e1726');
    // Teks aksen (tautan, label) di latar putih: gelapkan warna merek sampai kontras ≥ 4,5 (AA).
    let k = 0;
    while (k < 0.9 && kontras(lum(r * (1 - k), g * (1 - k), b * (1 - k)), 1) < 4.6) k += 0.04;
    if (k > 0) {
      const hx = (c) =>
        Math.round(c * (1 - k) * 255)
          .toString(16)
          .padStart(2, '0');
      akar.setProperty('--tautan-terang', `#${hx(r)}${hx(g)}${hx(b)}`);
    } else akar.removeProperty('--tautan-terang');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', warna);
  }

  /* ---------- kepala & kaki ---------- */

  function logo(store) {
    const nama = store?.name || '';
    const gambar = store?.logo_url ? window.Katalog?.logoAman(store.logo_url) || null : null;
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
    ['model/', 'nav.model', 'model'],
    ['harga/', 'nav.harga', 'tag'],
    ['panduan/', 'nav.panduan', 'buku'],
    ['#kalkulator', 'nav.kalkulator', 'kalkulator'],
    ['#faq', 'nav.faq', 'info'],
  ];

  /** Menu publik + "Layanan" (alamat toko) bila mitra menjualnya. Alamat hanya https dari server toko. */
  function navPublik(store) {
    const url = urlLayanan(store);
    const semua = layananDiSini(store)
      ? [...NAV_PUBLIK.slice(0, 2), ['layanan/', 'nav.layanan', 'lapis'], ...NAV_PUBLIK.slice(2)]
      : url
        ? [...NAV_PUBLIK, [url, 'nav.layanan', 'lapis']]
        : NAV_PUBLIK;
    const { bawaan, tambah } = Atur.menu(semua);
    // Bagian beranda yang disembunyikan tidak perlu ada di menu.
    const bagian = Atur.bagianBeranda();
    return [
      ...bawaan.filter(([j]) => !j.startsWith('#') || bagian.includes(j.slice(1))).map(([j, k, i]) => [j, t(k), i]),
      ...tambah.map((x) => [x.alamat, x.teks, x.alamat.startsWith('https://') ? 'eksternal' : 'kanan']),
    ];
  }

  /**
   * Halaman Layanan ada di situs ini (template v1.3) dan toko menjual layanan yang bisa dipesan lewat API.
   * Situs lama yang hanya menerima pembaruan inti belum punya foldernya: menu tetap membuka alamat toko.
   */
  function layananDiSini(store) {
    return TEMA.layanan === true && store?.features?.service_orders === true;
  }

  function urlLayanan(store) {
    const u = store?.services_url && urlAman(store.services_url);
    return u?.startsWith('https://') ? u : null;
  }

  const hrefNav = (j) => (/^(https|mailto|tg):/.test(j) ? j : tautan(j));

  /** Mitra yang sudah memasang tautan Layanan sendiri lewat tema/tema.js: sisakan satu saja per menu. */
  function rapikanLayanan(store) {
    const url = urlLayanan(store);
    if (!url || layananDiSini(store)) return;
    for (const s of ['.kepala .nav', '#menu-hp']) {
      const sama = [...document.querySelectorAll(`${s} a`)].filter((a) => a.href === url);
      for (const a of sama.slice(1)) a.remove();
    }
  }

  function kepala(ctx) {
    const aktif = (j) => (ctx.jalurNav === j || (j === 'model/' && ctx.jalurNav.startsWith('model/')) ? 'page' : null);
    const aksi = h('div', { class: 'kepala-aksi' });
    const menuHp = h('div', { class: 'menu-hp', id: 'menu-hp', hidden: true });
    const tombolMenu = h(
      'button',
      {
        type: 'button',
        class: 'tombol tombol-ikon tombol-menu',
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
    // Tautan jangkar (#kalkulator) menutup menu HP sesudah diklik.
    menuHp.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        menuHp.hidden = true;
        tombolMenu.setAttribute('aria-expanded', 'false');
        ganti(tombolMenu, ikon('menu'));
      }
    });

    function isiAksi() {
      const sudah = ctx.toko.auth.isLoggedIn();
      ganti(
        aksi,
        sudah
          ? h('a', { class: 'tombol tombol-utama tombol-kecil sembunyi-hp', href: tautan('dasbor/') }, t('nav.dasbor'))
          : [
              h('a', { class: 'tombol tombol-hantu tombol-kecil sembunyi-hp', href: tautan('masuk/') }, t('nav.masuk')),
              h('a', { class: 'tombol tombol-utama tombol-kecil', href: tautan('daftar/') }, t('nav.daftar_gratis')),
            ],
        tombolMenu,
      );
      ganti(
        menuHp,
        navPublik(ctx.store).map(([j, k, i]) => h('a', { href: hrefNav(j), 'aria-current': aktif(j) }, ikon(i), k)),
        sudah
          ? h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/') }, t('nav.dasbor'))
          : [
              h('a', { href: tautan('masuk/') }, ikon('pengguna'), t('nav.masuk')),
              h('a', { class: 'tombol tombol-utama', href: tautan('daftar/') }, t('nav.daftar_gratis')),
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
          navPublik(ctx.store).map(([j, k]) => h('a', { href: hrefNav(j), 'aria-current': aktif(j) }, k)),
        ),
        aksi,
      ),
      menuHp,
    );
  }

  function kontakToko(store) {
    const c = store?.contact || {};
    const o = [];
    if (c.email) o.push(h('li', null, h('a', { href: `mailto:${c.email}` }, c.email)));
    const wa = c.whatsapp_url && urlAman(c.whatsapp_url);
    if (wa) o.push(h('li', null, h('a', { href: wa, rel: 'noopener', target: '_blank' }, t('kaki.whatsapp'))));
    const tg = c.telegram_url && urlAman(c.telegram_url);
    if (tg) o.push(h('li', null, h('a', { href: tg, rel: 'noopener', target: '_blank' }, t('kaki.telegram'))));
    if (c.telegram_bot && /^[A-Za-z0-9_]{3,64}$/.test(c.telegram_bot)) {
      o.push(
        h(
          'li',
          null,
          h(
            'a',
            { href: `https://t.me/${c.telegram_bot}`, rel: 'noopener', target: '_blank' },
            `${t('kaki.bot')} @${c.telegram_bot}`,
          ),
        ),
      );
    }
    for (const [nama, url] of Atur.sosmed())
      o.push(h('li', null, h('a', { href: url, rel: 'noopener', target: '_blank' }, nama)));
    return o;
  }

  /** Tautan unduh aplikasi (tema/tema.js → aplikasi). */
  function tautanAplikasi() {
    return Atur.aplikasi().map(([jenis, url]) =>
      h('li', null, h('a', { href: url, rel: 'noopener', target: '_blank' }, t(`aplikasi.${jenis}`))),
    );
  }

  function barisPengumuman(store) {
    const p = Atur.pengumuman() || Atur.bannerPanel(store);
    if (!p) return null;
    const alamat = p.alamat ? hrefNav(p.alamat) : null;
    const el = h(
      'aside',
      { class: 'banner banner-pengumuman', 'aria-label': t('pengumuman.label') },
      h(
        'div',
        { class: 'wadah' },
        h('span', null, p.teks, alamat ? [' ', h('a', { href: alamat }, p.tombol || t('pengumuman.lihat'))] : null),
        p.tutup
          ? h(
              'button',
              {
                type: 'button',
                class: 'banner-tutup',
                'aria-label': t('umum.tutup'),
                onclick: () => {
                  p.tutup();
                  el.remove();
                },
              },
              ikon('tutup', 'ikon-kecil'),
            )
          : null,
      ),
    );
    return el;
  }

  /** Popup dari panel mitra (menu Tampilan): sekali per isi, per perangkat. */
  function popupPanel(store) {
    const p = Atur.popupPanel(store);
    if (!p) return;
    const alamat = p.alamat ? hrefNav(p.alamat) : null;
    const gambar = p.gambar ? h('img', { src: p.gambar, alt: p.judul || '', class: 'popup-gambar' }) : null;
    const dlg = dialog(
      [
        gambar && alamat ? h('a', { href: alamat }, gambar) : gambar,
        p.judul ? h('h2', null, p.judul) : null,
        p.teks ? h('p', { class: 'redup' }, p.teks) : null,
        h(
          'div',
          { class: 'dialog-aksi' },
          h('button', { type: 'button', class: 'tombol', onclick: () => dlg.close() }, t('umum.tutup')),
          alamat ? h('a', { class: 'tombol tombol-utama', href: alamat }, p.tombol) : null,
        ),
      ],
      { label: p.judul || t('pengumuman.label'), saatTutup: p.ingat },
    );
  }

  function tombolWa(store) {
    const w = Atur.tombolWa(store);
    return w
      ? h(
          'a',
          { class: 'wa-melayang', href: w.alamat, target: '_blank', rel: 'noopener', 'aria-label': t('kaki.whatsapp') },
          ikon('whatsapp'),
        )
      : null;
  }

  function kaki(ctx) {
    const s = ctx.store || {};
    const li = (j, k) => h('li', null, h('a', { href: tautan(j) }, t(k)));
    const ada = (nama) => Atur.menuTampil(nama);
    const unduh = tautanAplikasi();
    const catatan = Atur.catatanKaki();
    return h(
      'footer',
      { class: 'kaki' },
      h(
        'div',
        { class: 'wadah' },
        h('div', null, logo(s), h('p', { class: 'kaki-tentang' }, s.tagline || t('kaki.tentang_cadangan'))),
        h(
          'div',
          null,
          h('h3', null, t('kaki.produk')),
          h(
            'ul',
            null,
            ada('model') && li('model/', 'nav.model'),
            ada('harga') && li('harga/', 'nav.harga'),
            ada('kalkulator') && Atur.bagianBeranda().includes('kalkulator') && li('#kalkulator', 'nav.kalkulator'),
            layananDiSini(s) && ada('layanan')
              ? li('layanan/', 'nav.layanan')
              : urlLayanan(s) && ada('layanan')
                ? h('li', null, h('a', { href: urlLayanan(s) }, t('nav.layanan')))
                : null,
            li('dasbor/', 'nav.dasbor'),
          ),
        ),
        h(
          'div',
          null,
          h('h3', null, t('kaki.developer')),
          h(
            'ul',
            null,
            ada('panduan') && li('panduan/', 'kaki.panduan'),
            ada('panduan') && li('panduan/#kode', 'kaki.contoh_kode'),
            li('dasbor/kunci/', 'dasbor.menu.kunci'),
          ),
          unduh.length ? [h('h3', { class: 'kaki-unduh' }, t('aplikasi.judul')), h('ul', null, unduh)] : null,
        ),
        h(
          'div',
          null,
          h('h3', null, t('kaki.bantuan')),
          h('ul', null, kontakToko(s), li('syarat/', 'legal.syarat_judul'), li('privasi/', 'legal.privasi_judul')),
        ),
      ),
      h(
        'div',
        { class: 'kaki-bawah' },
        h(
          'div',
          { class: 'wadah' },
          h(
            'span',
            null,
            s.name
              ? t('kaki.hak_cipta', { tahun: new Date().getFullYear(), toko: s.name })
              : t('kaki.hak_cipta_tanpa_nama', { tahun: new Date().getFullYear() }),
          ),
          catatan ? h('span', null, catatan) : null,
          h('span', null, t('kaki.merek_logo')),
        ),
      ),
    );
  }

  /* ---------- dasbor ---------- */

  // [jalur, kunci teks dasbor.menu.*, ikon, halaman <body data-halaman>]
  const GRUP_DASBOR = [
    [
      null,
      [
        ['dasbor/', 'ringkasan', 'kisi', 'dasbor-ringkasan'],
        ['dasbor/chat/', 'chat', 'chat', 'dasbor-chat'],
        ['dasbor/media/', 'media', 'musik', 'dasbor-media'],
      ],
    ],
    [
      'api',
      [
        ['dasbor/kunci/', 'kunci', 'kunci', 'dasbor-kunci'],
        ['dasbor/pemakaian/', 'pemakaian', 'grafik', 'dasbor-pemakaian'],
        ['panduan/', 'panduan', 'buku', 'panduan'],
      ],
    ],
    [
      'layanan',
      [
        ['dasbor/layanan/', 'layanan', 'lapis', 'dasbor-layanan'],
        ['layanan/', 'pesan_layanan', 'tambah', 'layanan'],
      ],
    ],
    [
      'saldo',
      [
        ['dasbor/isi-saldo/', 'isi_saldo', 'dompet', 'dasbor-isi-saldo'],
        ['dasbor/hadiah/', 'hadiah', 'hadiah', 'dasbor-hadiah'],
        ['dasbor/riwayat/', 'riwayat', 'riwayat', 'dasbor-riwayat'],
        ['dasbor/tagihan/', 'tagihan', 'struk', 'dasbor-tagihan'],
      ],
    ],
    ['akun', [['dasbor/akun/', 'akun', 'pengguna', 'dasbor-akun']]],
  ];
  // Navigasi bawah di HP: 5 tujuan paling sering.
  const NAV_BAWAH = [
    ['dasbor/', 'ringkasan', 'kisi'],
    ['dasbor/kunci/', 'kunci_pendek', 'kunci'],
    ['dasbor/chat/', 'chat', 'chat'],
    ['dasbor/isi-saldo/', 'saldo_pendek', 'dompet'],
    ['dasbor/akun/', 'akun_pendek', 'pengguna'],
  ];

  function inisial(nama) {
    const kata = String(nama || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return ((kata[0]?.[0] || '') + (kata[1]?.[0] || '')).toUpperCase() || '?';
  }

  function grupNav(ctx) {
    return GRUP_DASBOR.filter(([grup]) => grup !== 'layanan' || layananDiSini(ctx.store)).map(([grup, semua]) => {
      const daftar = semua.filter(
        ([j]) =>
          (j !== 'dasbor/chat/' || Atur.fitur('chat')) &&
          (j !== 'dasbor/media/' || Atur.fitur('media')) &&
          (j !== 'panduan/' || Atur.menuTampil('panduan')) &&
          (j !== 'dasbor/hadiah/' || Atur.hadiahDiSini(ctx.store)),
      );
      return h(
        'div',
        { class: 'grup-nav' },
        grup ? h('small', null, t(`dasbor.grup.${grup}`)) : null,
        daftar.map(([j, k, i]) =>
          h(
            'a',
            { href: tautan(j), 'aria-current': ctx.jalurNav === j ? 'page' : null },
            ikon(i),
            t(`dasbor.menu.${k}`),
          ),
        ),
      );
    });
  }

  /** Kerangka dasbor: sidebar bergrup (PC), bilah atas + nav bawah + laci menu (HP). */
  function tataDasbor(ctx, isi, banner) {
    const pelanggan = ctx.toko.auth.session()?.customer || {};
    const nama = pelanggan.name || '';
    const halamanIni = document.body.dataset.halaman;
    const entri = GRUP_DASBOR.flatMap(([, d]) => d).find((x) => x[3] === halamanIni);
    const judul = entri ? t(`dasbor.menu.${entri[1]}`) : t('nav.dasbor');

    const kakiSisiDari = (p) =>
      h(
        'a',
        { class: 'das-sisi-kaki', href: tautan('dasbor/akun/'), style: { color: 'inherit' } },
        h('span', { class: 'avatar', 'aria-hidden': 'true' }, inisial(p.name)),
        h('div', null, h('strong', null, p.name || ''), h('span', null, p.email || '')),
      );
    const kakiSisi = () => kakiSisiDari({ name: nama, email: pelanggan.email });

    const laci = h(
      'dialog',
      { class: 'das-laci', 'aria-label': t('nav.menu') },
      h(
        'div',
        { class: 'das-laci-atas' },
        logo(ctx.store),
        h(
          'button',
          {
            type: 'button',
            class: 'tombol tombol-hantu tombol-ikon',
            'aria-label': t('umum.tutup'),
            onclick: () => laci.close(),
          },
          ikon('tutup'),
        ),
      ),
      grupNav(ctx),
      h('div', { class: 'grup-nav' }, h('a', { href: tautan('') }, ikon('rumah'), t('dasbor.ke_situs'))),
    );
    laci.addEventListener('click', (e) => {
      if (e.target === laci) laci.close();
    });

    const saldoPil = h(
      'a',
      { class: 'saldo-pil', href: tautan('dasbor/isi-saldo/'), 'aria-label': t('dasbor.saldo') },
      ikon('dompet'),
      h('span', { 'data-uji': 'saldo-atas' }, '…'),
    );
    ctx.segarkanSaldo = () =>
      ctx
        .ambilPelanggan(true)
        .then((p) => {
          saldoPil.lastChild.textContent = p.balance?.display || Format.angka(p.balance?.tokens);
          // Nama/email terbaru (mis. sesudah ganti nama di perangkat lain).
          const kaki = document.querySelector('.das-sisi-kaki');
          if (kaki && p.name) kaki.replaceWith(kakiSisiDari(p));
        })
        .catch(() => {
          saldoPil.lastChild.textContent = '-';
        });
    ctx.segarkanSaldo();

    const atas = h(
      'header',
      { class: 'das-atas' },
      h(
        'button',
        {
          type: 'button',
          class: 'tombol tombol-ikon tombol-menu',
          'aria-label': t('nav.menu'),
          onclick: () => laci.showModal(),
        },
        ikon('menu'),
      ),
      h('div', { class: 'das-atas-judul' }, judul),
      h(
        'div',
        { class: 'das-atas-kanan' },
        saldoPil,
        h(
          'a',
          { class: 'tombol tombol-utama tombol-kecil sembunyi-hp', href: tautan('dasbor/isi-saldo/') },
          ikon('tambah', 'ikon-kecil'),
          t('dasbor.isi_saldo'),
        ),
      ),
    );

    const navBawah = h(
      'nav',
      { class: 'nav-bawah', 'aria-label': 'Dasbor' },
      NAV_BAWAH.filter(([j]) => j !== 'dasbor/chat/' || Atur.fitur('chat')).map(([j, k, i]) =>
        h('a', { href: tautan(j), 'aria-current': ctx.jalurNav === j ? 'page' : null }, ikon(i), t(`dasbor.menu.${k}`)),
      ),
    );

    return h(
      'div',
      { class: 'das' },
      h(
        'div',
        { class: 'das-kolom' },
        h('aside', { class: 'das-sisi', 'aria-label': 'Dasbor' }, logo(ctx.store), grupNav(ctx), kakiSisi()),
      ),
      h('div', { class: 'das-utama' }, banner, atas, isi),
      navBawah,
      laci,
    );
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
    // Data pelanggan dipakai bersama kerangka dasbor (saldo di bilah atas) dan halaman: satu permintaan saja.
    let janjiPelanggan = null;
    ctx.ambilPelanggan = (segar) => {
      if (!janjiPelanggan || segar) {
        janjiPelanggan = toko.me.get();
        janjiPelanggan.catch(() => {
          janjiPelanggan = null;
        });
      }
      return janjiPelanggan;
    };
    ctx.segarkanSaldo = () => Promise.resolve();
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
    ctx.store = Atur.terapkan(ctx.store);
    terapkanWarna(ctx.store.color);

    // Judul tab: "<halaman> · <toko>"
    const kunciMeta = body.dataset.meta;
    if (ctx.store.name) {
      // Beranda: "<toko> · <tagline>" (sama dengan starter Next), halaman lain "<halaman> · <toko>".
      if (kunciMeta === 'beranda' || !kunciMeta) {
        document.title = ctx.store.tagline ? `${ctx.store.name} · ${ctx.store.tagline}` : ctx.store.name;
      } else document.title = `${t(`meta.${kunciMeta}`, { toko: ctx.store.name })} · ${ctx.store.name}`;
      if (ctx.store.logo_url && window.Katalog?.logoAman(ctx.store.logo_url)) {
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
    const umum = barisPengumuman(ctx.store);
    if (umum) banner.push(umum);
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

    const lompat = h('a', { class: 'lompat', href: `${location.pathname}${location.search}#isi` }, t('umum.lewati'));
    let wadahHalaman;
    if (tata === 'dasbor') {
      // Dasbor: kerangka bersidebar sendiri (tanpa kepala/kaki situs publik).
      wadahHalaman = h('main', { id: 'isi', class: 'dasbor-isi', tabindex: '-1' });
      body.replaceChildren(lompat, tataDasbor(ctx, wadahHalaman, banner));
    } else {
      wadahHalaman = h('main', { id: 'isi', tabindex: '-1' });
      // Tata auth tanpa kaki. Jangan masukkan null ke replaceChildren: DOM mengubahnya jadi teks "null".
      body.replaceChildren(lompat, ...banner, kepala(ctx), wadahHalaman, ...(tata === 'auth' ? [] : [kaki(ctx)]));
      const wa = tata === 'biasa' ? tombolWa(ctx.store) : null;
      if (wa) body.append(wa);
      if (tata === 'biasa') popupPanel(ctx.store);
    }
    body.classList.add(`tata-${tata}`);

    // Keluar di tab lain → tinggalkan halaman dasbor.
    toko.auth.onChange((s) => {
      if (!s) window.Chat?.hapusJejak(toko);
      if (!s && wajibMasuk && !window.Situs.sedangKeluar) location.replace(tautan('masuk/'));
    });

    if (fnHalaman) await fnHalaman(ctx, wadahHalaman);
    TEMA.sesudahRender?.(body.dataset.halaman, ctx);
    rapikanLayanan(ctx.store);
  }

  /** Petunjuk teknis hanya untuk pengembang: localhost/127.x/[::1]/*.local atau ?debug di alamat. */
  function modePengembang() {
    // Aplikasi Android/desktop juga beralamat localhost, tetapi penggunanya pelanggan.
    if (window.TOKO_APLIKASI) return false;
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
    layananDiSini,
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
