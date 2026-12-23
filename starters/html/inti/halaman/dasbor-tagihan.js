/* INTI — jangan diedit. Tagihan QRIS: QR, total, hitung mundur, status langsung, simpan QR, batalkan. */
Situs.halaman('dasbor-tagihan', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, param } = ctx;
  const id = Number(param.get('id'));

  const judul = () => Komponen.judulDasbor(t('tagihan.judul', { id: id || '' }), null);
  // Tanpa ?id= → daftar tagihan (pesanan terbaru); pilih satu untuk melihat QR atau bukti bayar.
  if (!param.get('id')) {
    const kepala = () => Komponen.judulDasbor(t('tagihan.daftar_judul'), t('tagihan.daftar_sub'));
    ganti(isi, kepala(), Situs.memuat(5));
    try {
      const [r, paket] = await Promise.all([
        toko.orders.list({ type: 'all', limit: 50 }),
        toko.store.packages().catch(() => ({ packages: [] })),
      ]);
      const nama = Object.fromEntries((paket.packages || []).map((p) => [p.slug, p.name]));
      ganti(
        isi,
        kepala(),
        r.orders.length
          ? h('section', { class: 'kartu' }, Komponen.tabelPesanan(r.orders, nama))
          : h(
              'div',
              { class: 'kartu kosong' },
              ikon('struk'),
              h('strong', null, t('riwayat.kosong')),
              h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
            ),
      );
    } catch (e) {
      ganti(
        isi,
        kepala(),
        Situs.kotakGalat(e, () => location.reload()),
      );
    }
    return;
  }
  if (!Number.isInteger(id) || id <= 0) {
    ganti(isi, judul(), Situs.kotakGalat({ code: 'not_found', message: t('tak_ada.isi') }));
    return;
  }
  ganti(isi, judul(), Situs.memuat(6));

  const henti = new AbortController();
  let pewaktu = null;
  window.addEventListener('pagehide', () => {
    henti.abort();
    clearInterval(pewaktu);
  });

  // Tombol Kembali di HP memulihkan halaman beku (pemantauan sudah berhenti): muat ulang.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });

  let pesanan;
  try {
    pesanan = await toko.orders.get(id);
  } catch (e) {
    ganti(
      isi,
      judul(),
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }

  function hasil(o, pelanggan) {
    clearInterval(pewaktu);
    const peta = {
      paid: ['centang', 'tagihan.lunas_judul', null, ''],
      expired: ['waktu', 'tagihan.kedaluwarsa_judul', 'tagihan.kedaluwarsa_isi', 'lingkar-gagal'],
      cancelled: ['tutup', 'tagihan.batal_judul', 'tagihan.batal_isi', 'lingkar-gagal'],
      refunded: ['segar', 'tagihan.dikembalikan_judul', null, 'lingkar-gagal'],
    };
    const [ik, kJudul, kIsi, kelas] = peta[o.status] || peta.expired;
    const saldo = pelanggan?.balance?.display;
    const teks =
      o.service && o.status === 'paid'
        ? t(o.service.action === 'new' ? 'layanan.lunas_isi' : 'layanan.lunas_perpanjang', { nama: o.title })
        : o.service && o.status === 'refunded'
          ? t('layanan.kembali_isi')
          : o.status === 'paid'
            ? t('tagihan.lunas_isi', { nilai: o.display_value || Format.rupiah(o.price), saldo: saldo || '-' })
            : kIsi
              ? t(kIsi)
              : '';
    ganti(
      isi,
      judul(),
      h(
        'div',
        { class: 'kartu hasil-bayar', role: 'status', 'data-uji': `status-${o.status}` },
        h('div', { class: `lingkar ${kelas}` }, ikon(ik, 'ikon-besar')),
        h('h2', null, t(kJudul)),
        teks ? h('p', { class: 'redup', style: { maxWidth: '440px' } }, teks) : null,
        h(
          'div',
          { class: 'hero-aksi', style: { marginTop: '8px', justifyContent: 'center' } },
          o.service && Situs.layananDiSini(ctx.store)
            ? o.status === 'paid'
              ? h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/layanan/') }, t('layanan.ke_layanan'))
              : h('a', { class: 'tombol tombol-utama', href: tautan('layanan/') }, t('layanan.tambah'))
            : o.status === 'paid'
              ? h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/') }, t('tagihan.ke_dasbor'))
              : h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('tagihan.buat_baru')),
          o.status === 'paid' && !o.service
            ? h('a', { class: 'tombol', href: tautan('dasbor/kunci/') }, t('dasbor.buat_kunci'))
            : h('a', { class: 'tombol', href: tautan('dasbor/') }, t('tagihan.ke_dasbor')),
        ),
      ),
    );
  }

  function gambarQr(p) {
    if (p?.qris_png_url) {
      return h('img', { src: p.qris_png_url, alt: 'QRIS', width: 280, height: 280, 'data-uji': 'qr' });
    }
    if (p?.qris_svg) {
      // SVG dimuat lewat <img> (data URI) sehingga skrip di dalamnya tidak pernah dijalankan.
      return h('img', {
        src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.qris_svg)}`,
        alt: 'QRIS',
        width: 280,
        height: 280,
        'data-uji': 'qr',
      });
    }
    return h('p', { class: 'kecil', style: { textAlign: 'center' } }, t('tagihan.qr_tidak_ada'));
  }

  function tampilMenunggu(o) {
    const p = o.payment || {};
    const sisa = h('span', { class: 'hitung-mundur' }, '--:--');
    const status = h(
      'div',
      { class: 'status-hidup', role: 'status' },
      h('span', { class: 'titik' }),
      t('tagihan.menunggu'),
    );

    const qrSrc =
      p.qris_png_url || (p.qris_svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.qris_svg)}` : null);
    const kolomQr = h(
      'div',
      { class: 'qr-bingkai' },
      gambarQr(p),
      p.merchant_name || p.nmid
        ? h(
            'div',
            { class: 'qr-merchant' },
            p.merchant_name ? h('strong', null, p.merchant_name) : null,
            p.nmid ? `NMID ${p.nmid}` : null,
          )
        : null,
      h(
        'div',
        { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } },
        qrSrc
          ? h(
              'button',
              { type: 'button', class: 'tombol tombol-kecil', onclick: () => Bayar.simpanQr(qrSrc, `qris-${o.id}`) },
              ikon('unduh', 'ikon-kecil'),
              t('tagihan.simpan_qr'),
            )
          : null,
        // Mode contoh tidak punya halaman bayar sungguhan: tombol disembunyikan.
        !toko.isDemo && p.fallback_url && Situs.urlAman(p.fallback_url)
          ? h(
              'a',
              { class: 'tombol tombol-kecil', href: p.fallback_url, target: '_blank', rel: 'noopener' },
              ikon('eksternal', 'ikon-kecil'),
              t('tagihan.halaman_bayar'),
            )
          : null,
      ),
    );

    const baris = (a, b, kuat) =>
      h('div', { class: 'baris' }, h('span', null, a), kuat ? h('strong', null, b) : h('span', null, b));
    const tombolBatal = h('button', { type: 'button', class: 'tombol tombol-bahaya' }, t('tagihan.batalkan'));
    tombolBatal.addEventListener('click', async () => {
      const ya = await Situs.konfirmasi({
        judul: t('tagihan.batalkan_tanya'),
        isi: t('tagihan.batalkan_isi'),
        ya: t('tagihan.batalkan_ya'),
        bahaya: true,
      });
      if (!ya) return;
      const pulih = Situs.sibuk(tombolBatal);
      try {
        await toko.orders.cancel(o.id);
        henti.abort();
        hasil({ ...o, status: 'cancelled' });
      } catch (e) {
        pulih();
        Situs.toast(Galat.pesan(e), 'galat');
      }
    });

    const kolomInfo = h(
      'div',
      { style: { display: 'grid', gap: '20px', minWidth: '0' } },
      h(
        'section',
        { class: 'kartu kartu-isi', style: { display: 'grid', gap: '14px' } },
        status,
        h(
          'div',
          null,
          h('div', { class: 'saldo-label' }, t('tagihan.total')),
          h('div', { class: 'tagihan-total', 'data-uji': 'total' }, Format.rupiah(o.total)),
        ),
        o.expires_at
          ? h(
              'div',
              { class: 'redup kecil' },
              `${t('tagihan.sisa')} `,
              sisa,
              ` · ${t('tagihan.berlaku')} ${Format.batasWaktu(o.expires_at)}`,
            )
          : null,
        toko.isDemo
          ? h('div', { class: 'pesan pesan-info' }, ikon('info', 'ikon-kecil'), h('span', null, t('tagihan.contoh')))
          : null,
        h(
          'ol',
          { class: 'langkah-bayar' },
          t('tagihan.langkah').map((x) => h('li', null, x)),
        ),
      ),
      h(
        'section',
        { class: 'kartu' },
        h('div', { class: 'kartu-kepala' }, h('h2', null, t('tagihan.rincian'))),
        h(
          'div',
          { class: 'rincian' },
          o.title
            ? baris(t('tagihan.layanan'), o.title)
            : baris(t('tagihan.paket'), o.package ? namaPaket[o.package] || o.package : t('tagihan.nominal_bebas')),
          o.coupon ? baris(t('tagihan.kupon'), o.coupon) : null,
          baris(t('isi_saldo.harga'), Format.rupiah(o.price)),
          baris(t('isi_saldo.biaya'), Format.rupiah(o.fee)),
          baris(t('isi_saldo.total'), Format.rupiah(o.total), true),
          o.display_value ? baris(t('isi_saldo.diterima'), o.display_value) : null,
        ),
        h('div', { class: 'kartu-kaki' }, tombolBatal),
      ),
    );

    ganti(
      isi,
      Komponen.judulDasbor(t('tagihan.judul', { id: o.id }), t('tagihan.sub')),
      h('div', { class: 'tagihan' }, kolomQr, kolomInfo),
    );

    // Hitung mundur sampai kedaluwarsa.
    const akhir = o.expires_at ? new Date(o.expires_at).getTime() : 0;
    const qrAkhir = p.qris_expires_at ? new Date(p.qris_expires_at).getTime() : 0;
    let cobaLagi = qrAkhir + 2000;
    const detak = () => {
      if (akhir) sisa.textContent = Format.hitungMundur(akhir - Date.now());
      // QR diperbarui server sesudah qris_expires_at. Gagal atau belum berganti (jam perangkat lebih cepat): ulangi tiap 10 detik.
      if (qrAkhir && Date.now() > cobaLagi && Date.now() < akhir) {
        cobaLagi = Date.now() + 10_000;
        toko.orders
          .get(o.id)
          .then((baru) => {
            if (baru.status === 'pending' && baru.payment?.qris_png_url !== p.qris_png_url) {
              clearInterval(pewaktu);
              tampilMenunggu(baru);
            }
          })
          .catch(() => {});
      }
    };
    clearInterval(pewaktu);
    detak();
    pewaktu = setInterval(detak, 1000);
  }

  // Nama paket untuk rincian (pesanan hanya membawa slug).
  const namaPaket = {};
  try {
    for (const p of (await toko.store.packages()).packages) namaPaket[p.slug] = p.name;
  } catch {
    // tidak fatal: slug tetap ditampilkan
  }

  if (pesanan.status !== 'pending') {
    hasil(pesanan, pesanan.status === 'paid' ? await toko.me.get().catch(() => null) : null);
    return;
  }

  tampilMenunggu(pesanan);
  try {
    const r = await Bayar.pantau(toko, pesanan, { signal: henti.signal });
    if (r.pesanan.status === 'paid') ctx.segarkanSaldo?.();
    hasil(r.pesanan, r.pelanggan);
  } catch (e) {
    if (e?.name === 'AbortError' || henti.signal.aborted) return;
    if (e?.code === 'timeout') {
      // Batas tunggu habis: periksa status sekali lagi (mis. sudah kedaluwarsa).
      const baru = await toko.orders.get(id).catch(() => null);
      if (baru && baru.status !== 'pending') {
        if (baru.status === 'paid') ctx.segarkanSaldo?.();
        hasil(baru, baru.status === 'paid' ? await toko.me.get().catch(() => null) : null);
        return;
      }
    }
    Situs.toast(Galat.pesan(e), 'galat');
  }
});
