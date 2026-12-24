/* INTI — jangan diedit. Isi saldo: pilih paket / nominal bebas, kupon, ringkasan, buat tagihan QRIS. */
Situs.halaman('dasbor-isi-saldo', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, param, store } = ctx;

  ganti(isi, Komponen.judulDasbor(t('isi_saldo.judul'), t('isi_saldo.sub')), Situs.memuat(5));

  let data;
  try {
    data = await toko.store.packages();
  } catch (e) {
    ganti(
      isi,
      Komponen.judulDasbor(t('isi_saldo.judul'), t('isi_saldo.sub')),
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }
  const pelanggan = toko.auth.session()?.customer;
  const bebas = store.features?.custom_amount !== false ? data.custom_amount : null;

  // Keadaan pilihan
  let slug = data.packages.some((p) => p.slug === param.get('paket')) ? param.get('paket') : null;
  let nominal = null;
  let kupon = null; // { kode, hasil }
  if (!slug && !(param.get('bebas') && bebas)) {
    slug = (data.packages.find((p) => p.badge) || data.packages[0])?.slug || null;
  }

  const gridPaket = h('div', { class: 'grid-paket' });
  function gambarPaket() {
    ganti(
      gridPaket,
      data.packages.map((p) =>
        Komponen.kartuPaket(p, ctx, {
          aksi: 'pilih',
          terpilih: p.slug === slug,
          onPilih: () => {
            slug = p.slug;
            nominal = null;
            if (inputBebas) inputBebas.input.value = '';
            if (kupon) cekKupon(kupon.kode);
            gambarPaket();
            gambarRingkasan();
          },
        }),
      ),
    );
  }

  let inputBebas = null;
  let kartuBebas = null;
  if (bebas) {
    inputBebas = Komponen.isian({
      id: 'nominal',
      label: t('isi_saldo.bebas_isian'),
      type: 'number',
      inputmode: 'numeric',
      required: false,
      bantu: t('isi_saldo.bebas_bantu', {
        min: Format.rupiah(bebas.min),
        maks: Format.rupiah(bebas.max),
        langkah: Format.rupiah(bebas.step || 1000),
      }),
    });
    // tema/tema.js → isi_saldo.nominal_cepat; yang di luar batas toko tidak ditampilkan.
    const cepat = Konfigurasi.nominalCepat().filter(
      (n) => n >= bebas.min && n <= bebas.max && n % (bebas.step || 1) === 0,
    );
    Object.assign(inputBebas.input, { min: bebas.min, max: bebas.max, step: bebas.step || 1000 });
    // ?bebas=1&nominal=25000 (dari tabel paket di beranda/harga) → isian langsung terisi.
    const awalNominal = Number(param.get('nominal'));
    if (param.get('bebas') && Number.isFinite(awalNominal) && awalNominal > 0) {
      inputBebas.input.value = String(Math.round(awalNominal));
      nominal = Math.round(awalNominal);
      slug = null;
    }
    inputBebas.input.addEventListener('input', () => {
      const n = Number(inputBebas.input.value);
      nominal = Number.isFinite(n) && n > 0 ? n : null;
      if (nominal) {
        slug = null;
        kupon = null;
        ganti(hasilKupon);
        gambarPaket();
      }
      gambarRingkasan();
    });
    kartuBebas = h(
      'section',
      { class: 'kartu kartu-isi', style: { display: 'grid', gap: '14px' } },
      h('h2', { style: { fontSize: '16px' } }, t('isi_saldo.bebas')),
      cepat.length
        ? h(
            'div',
            { class: 'chip-baris' },
            cepat.map((n) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'chip',
                  onclick: () => {
                    inputBebas.input.value = String(n);
                    inputBebas.input.dispatchEvent(new Event('input'));
                  },
                },
                Format.rupiah(n),
              ),
            ),
          )
        : null,
      inputBebas.el,
    );
  }

  // Kupon (hanya untuk paket)
  const hasilKupon = h('div', { 'aria-live': 'polite' });
  const inputKupon = h('input', {
    class: 'input',
    id: 'kupon',
    autocomplete: 'off',
    maxlength: 40,
    style: { flex: '1' },
  });
  const tombolKupon = h('button', { type: 'button', class: 'tombol' }, t('isi_saldo.kupon_pakai'));
  async function cekKupon(kode) {
    if (!kode || !slug) return;
    const pulih = Situs.sibuk(tombolKupon);
    try {
      const r = await toko.store.checkCoupon(kode, slug);
      kupon = r.valid ? { kode, hasil: r } : null;
      ganti(
        hasilKupon,
        r.valid
          ? h(
              'div',
              { class: 'pesan pesan-sukses' },
              ikon('centang', 'ikon-kecil'),
              h('span', null, t('harga.kupon_berlaku', { total: Format.rupiah(r.total) })),
            )
          : h(
              'div',
              { class: 'pesan pesan-galat' },
              ikon('info', 'ikon-kecil'),
              h('span', null, r.message || t('harga.kupon_tidak')),
            ),
      );
    } catch (e) {
      kupon = null;
      ganti(
        hasilKupon,
        h('div', { class: 'pesan pesan-galat' }, ikon('peringatan', 'ikon-kecil'), h('span', null, Galat.pesan(e))),
      );
    } finally {
      pulih();
      gambarRingkasan();
    }
  }
  tombolKupon.addEventListener('click', () => cekKupon(inputKupon.value.trim()));
  inputKupon.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      cekKupon(inputKupon.value.trim());
    }
  });
  const kartuKupon = data.coupons_enabled
    ? h(
        'section',
        { class: 'kartu kartu-isi', style: { display: 'grid', gap: '12px' } },
        h('label', { for: 'kupon', class: 'label' }, t('isi_saldo.kupon')),
        h('div', { style: { display: 'flex', gap: '8px' } }, inputKupon, tombolKupon),
        hasilKupon,
      )
    : null;

  // Ringkasan + tombol bayar
  const ringkasan = h('div', { class: 'rincian', style: { padding: '0' } });
  const pesanBayar = Komponen.kotakPesan();
  const tombolBayar = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'button' },
    ikon('qr', 'ikon-kecil'),
    t('isi_saldo.bayar'),
  );

  // Bilah bayar lengket (HP/tablet, lihat .bilah-bayar di gaya.css): total + tombol Bayar selalu terlihat
  // selama kartu Ringkasan belum tampil di layar. Di PC kartu Ringkasan sudah lengket di kanan.
  const bilahNama = h('span', { class: 'bilah-bayar-nama' });
  const bilahTotal = h('strong', { class: 'bilah-bayar-total angka' });
  const bilahTombol = h(
    'button',
    { class: 'tombol tombol-utama', type: 'button' },
    ikon('qr', 'ikon-kecil'),
    t('isi_saldo.bayar_singkat'),
  );
  const bilah = h(
    'section',
    { class: 'bilah-bayar', 'aria-label': t('isi_saldo.ringkasan') },
    h('div', { class: 'bilah-bayar-teks' }, bilahNama, bilahTotal),
    bilahTombol,
  );

  function gambarRingkasan() {
    const p = data.packages.find((x) => x.slug === slug);
    const baris = (a, b, kuat) =>
      h('div', { class: 'baris' }, h('span', null, a), kuat ? h('strong', null, b) : h('span', null, b));
    if (p) {
      const k = kupon?.hasil;
      ganti(
        ringkasan,
        baris(t('isi_saldo.harga'), Format.rupiah(p.price)),
        k ? baris(t('isi_saldo.potongan_kupon'), Format.rupiah(k.price)) : null,
        baris(t('isi_saldo.biaya'), Format.rupiah(k ? k.fee : p.fee)),
        h('div', { class: 'rincian-garis' }),
        baris(t('isi_saldo.total'), Format.rupiah(k ? k.total : p.total), true),
        baris(t('isi_saldo.diterima'), p.display_value),
      );
      tombolBayar.disabled = false;
      bilahNama.textContent = `${p.name} · ${t('isi_saldo.total')}`;
      bilahTotal.textContent = Format.rupiah(k ? k.total : p.total);
    } else if (nominal && bebas) {
      const valid = nominal >= bebas.min && nominal <= bebas.max && nominal % (bebas.step || 1) === 0;
      ganti(
        ringkasan,
        baris(t('isi_saldo.harga'), Format.rupiah(nominal)),
        h('p', { class: 'redup kecil' }, t('isi_saldo.biaya_bebas')),
      );
      tombolBayar.disabled = !valid;
      bilahNama.textContent = t('isi_saldo.bebas');
      bilahTotal.textContent = Format.rupiah(nominal);
      inputBebas.galat(valid ? '' : inputBebas.el.querySelector('.isian-bantu').textContent);
    } else {
      ganti(ringkasan, h('p', { class: 'redup kecil' }, t('isi_saldo.belum_pilih')));
      tombolBayar.disabled = true;
      bilahNama.textContent = t('isi_saldo.belum_pilih');
      bilahTotal.textContent = '';
    }
    bilahTombol.disabled = tombolBayar.disabled;
  }

  async function bayar(dariBilah) {
    pesanBayar.tampil();
    const pulih = Situs.sibuk(tombolBayar);
    const pulihBilah = Situs.sibuk(bilahTombol);
    try {
      const order = await Bayar.buat(toko, slug ? { package: slug, coupon: kupon?.kode } : { amount: nominal });
      location.assign(tautan(`dasbor/tagihan/?id=${order.id}`));
    } catch (e) {
      pulih();
      pulihBilah();
      if (e.code === 'email_unverified') {
        pesanBayar.tampil('peringatan', Galat.pesan(e));
      } else {
        pesanBayar.tampil('galat', Galat.pesan(e));
      }
      // Pesan galat ada di kartu Ringkasan: bawa pelanggan ke sana bila bayar dari bilah bawah.
      if (dariBilah) kolomKanan.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  tombolBayar.addEventListener('click', () => bayar(false));
  bilahTombol.addEventListener('click', () => bayar(true));

  gambarPaket();
  gambarRingkasan();

  const kolomKanan = h(
    'aside',
    { class: 'kartu', style: { position: 'sticky', top: 'calc(var(--tinggi-kepala) + 72px)' } },
    h('div', { class: 'kartu-kepala' }, h('h2', null, t('isi_saldo.ringkasan'))),
    h('div', { class: 'kartu-isi', style: { display: 'grid', gap: '16px' } }, ringkasan, pesanBayar.el, tombolBayar),
  );

  ganti(
    isi,
    Komponen.judulDasbor(t('isi_saldo.judul'), t('isi_saldo.sub')),
    pelanggan && !pelanggan.email_verified ? Komponen.bannerVerifikasi() : null,
    Konfigurasi.bonusIsi(store).map((b) =>
      h(
        'div',
        { class: 'pesan pesan-info' },
        ikon('hadiah', 'ikon-kecil'),
        h(
          'span',
          null,
          h('strong', null, b.title),
          ` ${t('hadiah.bonus_isi', { min: Format.rupiah(b.min_purchase), nilai: b.display_value })}`,
        ),
      ),
    ),
    h(
      'div',
      { class: 'isi-saldo-tata' },
      h(
        'div',
        { style: { display: 'grid', gap: '20px', minWidth: '0' } },
        h('h2', { class: 'label' }, t('isi_saldo.pilih')),
        gridPaket,
        kartuBebas,
        kartuKupon,
      ),
      kolomKanan,
    ),
    bilah,
  );
  // Sembunyikan bilah saat kartu Ringkasan (dengan tombol aslinya) sudah terlihat.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([m]) => {
      bilah.hidden = m.isIntersecting;
    }).observe(kolomKanan);
  }
  if (param.get('bebas') && inputBebas) inputBebas.input.focus();
});
