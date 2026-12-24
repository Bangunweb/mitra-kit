/* INTI — jangan diedit. Hadiah token: event toko, check-in harian, tukar kode (GET/POST /me/events). */
Situs.halaman('dasbor-hadiah', async (ctx, isi) => {
  const { h, t, ikon, ganti } = Situs;
  const { toko, param } = ctx;
  const judul = () => Komponen.judulDasbor(t('hadiah.judul'), t('hadiah.sub'));
  const wadah = h('div', { style: { display: 'grid', gap: '20px' } });

  function berhasil(r) {
    Situs.toast(t('hadiah.masuk', { nilai: r.display_value }));
    ctx.segarkanSaldo();
    return muat();
  }

  function kartu(e) {
    const tombol = h(
      'button',
      {
        type: 'button',
        class: 'tombol tombol-utama',
        disabled: !e.claimable,
        onclick: async () => {
          const pulih = Situs.sibuk(tombol);
          try {
            await berhasil(await toko.events.claim(e.id));
          } catch (x) {
            pulih();
            Situs.toast(Galat.pesan(x), 'galat');
          }
        },
      },
      e.done
        ? t('hadiah.sudah')
        : e.claimed_today
          ? t('hadiah.besok')
          : t(e.type === 'daily' ? 'hadiah.checkin' : 'hadiah.ambil'),
    );
    return h(
      'section',
      { class: 'kartu kartu-isi hadiah-kartu' },
      ikon(e.type === 'daily' ? 'waktu' : 'hadiah'),
      h(
        'div',
        null,
        h('h2', null, e.title),
        h('p', { class: 'hadiah-nilai' }, e.display_value),
        h(
          'p',
          { class: 'redup kecil' },
          e.reason ||
            [
              e.type === 'daily' ? t('hadiah.hari_ke', { n: e.claimed_count, maks: e.max_claims }) : '',
              e.ends_at ? t('hadiah.sampai', { tanggal: Format.tanggal(e.ends_at) }) : '',
            ]
              .filter(Boolean)
              .join(' · '),
        ),
      ),
      tombol,
    );
  }

  const kode = Komponen.isian({ id: 'kode-hadiah', label: t('hadiah.kode'), autocomplete: 'off', required: false });
  kode.input.maxLength = 40;
  if (param.get('kode')) kode.input.value = param.get('kode').slice(0, 40);
  const tombolKode = h('button', { type: 'submit', class: 'tombol tombol-utama' }, t('hadiah.tukar'));
  const formKode = h(
    'form',
    {
      class: 'kartu kartu-isi hadiah-kode',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        kode.galat('');
        const isian = kode.input.value.trim();
        if (!isian) return kode.galat(t('hadiah.isi_kode'));
        const pulih = Situs.sibuk(tombolKode);
        try {
          const r = await toko.events.redeem(isian);
          kode.input.value = '';
          await berhasil(r);
        } catch (x) {
          kode.galat(Galat.pesan(x));
        } finally {
          pulih();
        }
      },
    },
    kode.el,
    tombolKode,
  );

  async function muat() {
    try {
      const { events, history } = await toko.events.list();
      ganti(
        wadah,
        events.length
          ? events.map(kartu)
          : h('div', { class: 'kartu kosong' }, ikon('hadiah'), h('strong', null, t('hadiah.kosong'))),
        history.length
          ? h(
              'section',
              { class: 'kartu' },
              h('div', { class: 'kartu-kepala' }, h('h2', null, t('hadiah.riwayat'))),
              h(
                'div',
                { class: 'rincian' },
                history.map((x) =>
                  h(
                    'div',
                    { class: 'baris' },
                    h('span', null, `${x.title} · ${Format.tanggal(x.claimed_at)}`),
                    h('strong', null, x.display_value),
                  ),
                ),
              ),
            )
          : null,
      );
    } catch (e) {
      ganti(wadah, Situs.kotakGalat(e, muat));
    }
  }

  ganti(wadah, Situs.memuat(3));
  ganti(isi, judul(), formKode, wadah);
  await muat();
});
