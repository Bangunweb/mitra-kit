/* INTI — jangan diedit. Dialog pesan & perpanjang layanan (dipakai layanan/ dan dasbor/layanan/). */
(() => {
  const { h, t, ganti } = window.Situs;

  /** Lama sewa dari pilihan harga: { months: 3 } → "3 bulan". */
  function lama(p) {
    if (p.hours) {
      return p.hours > 24 && p.hours % 24 === 0
        ? t('layanan.lama_hari', { n: p.hours / 24 })
        : t('layanan.lama_jam', { n: p.hours });
    }
    if (p.years) return t('layanan.lama_tahun', { n: p.years });
    return p.months === 12 ? t('layanan.lama_tahun', { n: 1 }) : t('layanan.lama_bulan', { n: p.months || 1 });
  }

  /** Tombol pilihan sejajar. opsi: [[nilai, label]]. */
  function segmen(opsi, aktif, saatPilih, label) {
    const el = h('div', { class: 'filter', role: 'group', 'aria-label': label });
    const gambar = (nilai) =>
      ganti(
        el,
        opsi.map(([v, teks]) =>
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(v === nilai),
              onclick: () => {
                gambar(v);
                saatPilih(v);
              },
            },
            teks,
          ),
        ),
      );
    gambar(aktif);
    return el;
  }

  function pilihan(id, label, opsi) {
    const input = h(
      'select',
      { class: 'input', id },
      opsi.map(([v, teks]) => h('option', { value: v }, teks)),
    );
    return { el: h('div', { class: 'isian' }, h('label', { for: id }, label), input), input, galat() {} };
  }

  /**
   * Dialog tagihan. opsi:
   *   judul, harga (ServicePrice) ATAU pilihan ([{ label, harga, kirim }]), isi (elemen), isian ({ kunci: Komponen.isian }),
   *   ambil() → isian untuk orders.create()
   * Harga selalu dari server; di sini hanya ditampilkan.
   */
  function dialogPesan(ctx, opsi) {
    const daftar = opsi.pilihan || [{ harga: opsi.harga, kirim: {} }];
    const awal = Math.max(
      0,
      daftar.findIndex((x) => x.awal),
    );
    let pilih = daftar[awal];
    // Satu kunci per isi pesanan: klik dobel, jaringan putus, atau server sibuk tidak membuat tagihan ganda;
    // pilihan yang berubah memakai kunci baru supaya tidak dijawab tagihan lama.
    const kunciBaru = () => `ly_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    let kunci = { isi: '', id: '' };
    const pesan = Komponen.kotakPesan();
    const rincian = h('div', { class: 'rincian' });
    const baris = (a, b, kuat) =>
      h('div', { class: 'baris' }, h('span', null, a), h(kuat ? 'strong' : 'span', null, b));
    const gambarHarga = () =>
      ganti(
        rincian,
        baris(t('isi_saldo.harga'), Format.rupiah(pilih.harga.price)),
        baris(t('isi_saldo.biaya'), Format.rupiah(pilih.harga.fee)),
        baris(t('isi_saldo.total'), Format.rupiah(pilih.harga.total), true),
      );
    gambarHarga();
    const tombol = h('button', { type: 'submit', class: 'tombol tombol-utama' }, t('layanan.buat_tagihan'));
    const dlg = Situs.dialog(
      h(
        'form',
        {
          class: 'layanan-form',
          novalidate: true,
          'data-uji': 'form-layanan',
          onsubmit: async (e) => {
            e.preventDefault();
            pesan.tampil();
            const pulih = Situs.sibuk(tombol);
            try {
              const pesanan = { ...opsi.ambil(), ...pilih.kirim };
              const isi = JSON.stringify(pesanan);
              if (kunci.isi !== isi) kunci = { isi, id: kunciBaru() };
              const o = await ctx.toko.orders.create({ ...pesanan, idempotencyKey: kunci.id });
              location.assign(Situs.tautan(`dasbor/tagihan/?id=${o.id}`));
            } catch (err) {
              pulih();
              // Ditolak pasti (4xx) → kunci baru. 408/409/429/5xx = belum tentu gagal → kunci tetap.
              const s = err?.status || 0;
              if (s >= 400 && s < 500 && ![408, 409, 429].includes(s)) kunci = { isi: '', id: '' };
              if (err?.code === 'email_unverified') {
                location.assign(Situs.tautan(`verifikasi/?ke=${encodeURIComponent(Situs.jalurSekarang())}`));
                return;
              }
              const f = Galat.perIsian(err);
              let ada = false;
              for (const [k, v] of Object.entries(f)) {
                const x = opsi.isian?.[k.replace('registrant.', '')];
                if (x) {
                  x.galat(v);
                  if (!ada) x.input.focus();
                  ada = true;
                }
              }
              if (!ada) pesan.tampil('galat', Galat.pesan(err));
            }
          },
        },
        h('h2', null, opsi.judul),
        daftar.length > 1
          ? segmen(
              daftar.map((x, i) => [i, x.label]),
              awal,
              (i) => {
                pilih = daftar[i];
                gambarHarga();
              },
              t('layanan.lama'),
            )
          : null,
        opsi.isi || null,
        rincian,
        pesan.el,
        h(
          'div',
          { class: 'dialog-aksi' },
          h('button', { type: 'button', class: 'tombol', onclick: () => dlg.close() }, t('umum.batal')),
          tombol,
        ),
      ),
      { label: opsi.judul },
    );
    return dlg;
  }

  window.Layanan = { lama, segmen, pilihan, dialogPesan };
})();
