/* INTI — jangan diedit. Riwayat pesanan dengan "Muat lagi" (paginasi before=id). */
Situs.halaman('dasbor-riwayat', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;
  const BATAS = 20;

  const daftar = h('ul', { class: 'daftar' });
  const tombolLagi = h('button', { type: 'button', class: 'tombol' }, t('umum.muat_lagi'));
  const kaki = h('div', { class: 'kartu-kaki', style: { textAlign: 'center' }, hidden: true }, tombolLagi);
  const kartu = h('section', { class: 'kartu' }, daftar, kaki);
  let terakhir = null;

  ganti(isi, Komponen.judulDasbor(t('riwayat.judul'), t('riwayat.sub')), Situs.memuat(5));

  async function muat(lanjut) {
    const pulih = lanjut ? Situs.sibuk(tombolLagi) : null;
    try {
      const r = await toko.orders.list({ limit: BATAS, before: lanjut ? terakhir : undefined });
      if (!lanjut && r.orders.length === 0) {
        ganti(
          isi,
          Komponen.judulDasbor(t('riwayat.judul'), t('riwayat.sub')),
          h(
            'div',
            { class: 'kartu kosong' },
            ikon('riwayat'),
            h('strong', null, t('riwayat.kosong')),
            h('a', { class: 'tombol tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
          ),
        );
        return;
      }
      for (const o of r.orders) daftar.append(Komponen.barisPesanan(o));
      if (r.orders.length) terakhir = r.orders[r.orders.length - 1].id;
      kaki.hidden = !r.hasMore;
      if (!lanjut) ganti(isi, Komponen.judulDasbor(t('riwayat.judul'), t('riwayat.sub')), kartu);
    } catch (e) {
      if (lanjut) Situs.toast(Galat.pesan(e), 'galat');
      else
        ganti(
          isi,
          Komponen.judulDasbor(t('riwayat.judul'), t('riwayat.sub')),
          Situs.kotakGalat(e, () => muat(false)),
        );
    } finally {
      pulih?.();
    }
  }
  tombolLagi.addEventListener('click', () => muat(true));
  await muat(false);
});
