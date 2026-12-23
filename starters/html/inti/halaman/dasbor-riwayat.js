/* INTI — jangan diedit. Riwayat pesanan (tabel) dengan "Muat lagi" (paginasi before=id). */
Situs.halaman('dasbor-riwayat', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;
  const BATAS = 20;

  const tombolLagi = h('button', { type: 'button', class: 'tombol' }, t('umum.muat_lagi'));
  const kaki = h('div', { class: 'kartu-kaki', style: { textAlign: 'center' }, hidden: true }, tombolLagi);
  const wadahTabel = h('div');
  const kartu = h('section', { class: 'kartu' }, wadahTabel, kaki);
  const semua = [];
  let terakhir = null;
  let namaPaket = {};
  const judul = () => Komponen.judulDasbor(t('riwayat.judul'), t('riwayat.sub'));

  ganti(isi, judul(), Situs.memuat(5));

  async function muat(lanjut) {
    const pulih = lanjut ? Situs.sibuk(tombolLagi) : null;
    try {
      const [r, paket] = await Promise.all([
        toko.orders.list({ type: 'all', limit: BATAS, before: lanjut ? terakhir : undefined }),
        lanjut ? null : toko.store.packages().catch(() => ({ packages: [] })),
      ]);
      if (paket) namaPaket = Object.fromEntries((paket.packages || []).map((p) => [p.slug, p.name]));
      if (!lanjut && r.orders.length === 0) {
        ganti(
          isi,
          judul(),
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
      semua.push(...r.orders);
      if (r.orders.length) terakhir = r.orders[r.orders.length - 1].id;
      ganti(wadahTabel, Komponen.tabelPesanan(semua, namaPaket));
      kaki.hidden = !r.hasMore;
      if (!lanjut) ganti(isi, judul(), kartu);
    } catch (e) {
      if (lanjut) Situs.toast(Galat.pesan(e), 'galat');
      else
        ganti(
          isi,
          judul(),
          Situs.kotakGalat(e, () => muat(false)),
        );
    } finally {
      pulih?.();
    }
  }
  tombolLagi.addEventListener('click', () => muat(true));
  await muat(false);
});
