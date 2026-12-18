/* INTI — jangan diedit. Akun: ubah nama, ganti sandi lewat email, undangan, keluar (perangkat ini / semua). */
Situs.halaman('dasbor-akun', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko, store } = ctx;

  ganti(isi, Komponen.judulDasbor(t('akun.judul'), t('akun.sub')), Situs.memuat(4));
  let p;
  try {
    p = await toko.me.get();
  } catch (e) {
    ganti(
      isi,
      Komponen.judulDasbor(t('akun.judul'), t('akun.sub')),
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }

  // Profil
  const pesanProfil = Komponen.kotakPesan();
  const nama = Komponen.isian({
    id: 'nama',
    label: t('akun.nama'),
    autocomplete: 'name',
    minlength: 2,
    maxlength: 60,
    value: p.name,
  });
  const email = Komponen.isian({
    id: 'email',
    label: t('akun.email'),
    type: 'email',
    bantu: t('akun.email_bantu'),
    value: p.email,
  });
  email.input.readOnly = true;
  const tombolSimpan = h('button', { class: 'tombol tombol-utama', type: 'submit' }, t('akun.simpan'));
  const profil = h(
    'form',
    {
      class: 'kartu',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        pesanProfil.tampil();
        const n = nama.input.value.trim();
        if (n.length < 2) return nama.galat(t('akun.nama'));
        const pulih = Situs.sibuk(tombolSimpan);
        try {
          await toko.me.update({ name: n });
          pesanProfil.tampil('sukses', t('akun.tersimpan'));
        } catch (err) {
          if (!Komponen.galatIsian(err, { name: nama })) pesanProfil.tampil('galat', Galat.pesan(err));
        } finally {
          pulih();
        }
      },
    },
    h(
      'div',
      { class: 'kartu-kepala' },
      h('h2', null, t('akun.profil')),
      p.created_at
        ? h('span', { class: 'redup kecil' }, t('akun.sejak', { tanggal: Format.tanggal(p.created_at) }))
        : null,
    ),
    h(
      'div',
      { class: 'kartu-isi form' },
      pesanProfil.el,
      h('div', { class: 'grid-2', style: { gap: '14px' } }, nama.el, email.el),
      p.google_linked
        ? h(
            'p',
            { class: 'kecil redup', style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            Situs.logoGoogle(),
            t('akun.google'),
          )
        : null,
      h('div', null, tombolSimpan),
    ),
  );

  // Sandi
  const pesanSandi = Komponen.kotakPesan();
  const tombolSandi = h('button', { type: 'button', class: 'tombol' }, t('akun.sandi_tombol'));
  tombolSandi.addEventListener('click', async () => {
    const pulih = Situs.sibuk(tombolSandi);
    try {
      await toko.auth.forgotPassword(p.email);
      pesanSandi.tampil('sukses', t('akun.sandi_terkirim', { email: p.email }));
    } catch (e) {
      pesanSandi.tampil('galat', Galat.pesan(e));
    } finally {
      pulih();
    }
  });
  const sandi = h(
    'section',
    { class: 'kartu' },
    h('div', { class: 'kartu-kepala' }, h('h2', null, t('akun.sandi'))),
    h(
      'div',
      { class: 'kartu-isi form' },
      h('p', { class: 'redup' }, t('akun.sandi_isi')),
      pesanSandi.el,
      h('div', null, tombolSandi),
    ),
  );

  // Undangan
  const undang =
    store.features?.referral && (p.referral_url || p.referral_code)
      ? h(
          'section',
          { class: 'kartu' },
          h('div', { class: 'kartu-kepala' }, h('h2', null, t('akun.undang'))),
          h(
            'div',
            { class: 'kartu-isi form' },
            h('p', { class: 'redup' }, t('akun.undang_isi')),
            p.referral_code
              ? h(
                  'div',
                  { class: 'isian' },
                  h('span', { class: 'label' }, t('akun.kode_undang')),
                  h('div', { class: 'kunci-tampil' }, h('code', null, p.referral_code)),
                )
              : null,
            p.referral_url
              ? h(
                  'div',
                  { class: 'kunci-tampil' },
                  h('code', null, p.referral_url),
                  h(
                    'button',
                    { type: 'button', class: 'tombol', onclick: (e) => Situs.salin(p.referral_url, e.currentTarget) },
                    ikon('salin', 'ikon-kecil'),
                    h('span', null, t('umum.salin')),
                  ),
                )
              : null,
          ),
        )
      : null;

  // Sesi
  async function keluar(semua, tombol) {
    const pulih = Situs.sibuk(tombol);
    Situs.sedangKeluar = true;
    try {
      // Kunci chat (rahasia penuh) dicabut dulu selagi sesi masih ada, lalu jejak chat dihapus dari perangkat.
      // Keluar dari semua perangkat: kunci chat perangkat lain ikut dicabut.
      const id = toko.auth.session()?.customer.id;
      if (id) await Chat.cabutKunci(toko, id, semua, t('chat.nama_kunci'));
      await toko.auth.logout({ all: semua });
    } finally {
      Chat.hapusJejak(toko);
      pulih();
      location.replace(tautan(''));
    }
  }
  const tombolKeluar = h('button', { type: 'button', class: 'tombol' }, ikon('keluar', 'ikon-kecil'), t('akun.keluar'));
  const tombolSemua = h('button', { type: 'button', class: 'tombol tombol-bahaya' }, t('akun.keluar_semua'));
  tombolKeluar.addEventListener('click', () => keluar(false, tombolKeluar));
  tombolSemua.addEventListener('click', () => keluar(true, tombolSemua));
  const sesi = h(
    'section',
    { class: 'kartu' },
    h('div', { class: 'kartu-kepala' }, h('h2', null, t('akun.sesi'))),
    h(
      'div',
      { class: 'kartu-isi form' },
      h('p', { class: 'redup' }, t('akun.sesi_isi')),
      h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } }, tombolKeluar, tombolSemua),
    ),
  );

  ganti(
    isi,
    Komponen.judulDasbor(t('akun.judul'), t('akun.sub')),
    p.email_verified ? null : Komponen.bannerVerifikasi(),
    profil,
    sandi,
    undang,
    sesi,
  );
});
