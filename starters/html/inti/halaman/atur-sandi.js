/* INTI — jangan diedit. Atur sandi dari tautan email (?token=). Sukses → langsung masuk ke dasbor. */
Situs.halaman('atur-sandi', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko, param } = ctx;
  const token = param.get('token') || '';

  if (!token) {
    ganti(
      isi,
      Komponen.kartuAuth(
        t('atur_sandi.judul'),
        null,
        h(
          'div',
          { class: 'pesan pesan-galat' },
          Situs.ikon('peringatan', 'ikon-kecil'),
          h('span', null, t('atur_sandi.tanpa_token')),
        ),
        h('p', { class: 'auth-kaki' }, h('a', { href: tautan('lupa-sandi/') }, t('atur_sandi.minta_baru'))),
      ),
    );
    return;
  }
  // Token tidak perlu tetap terlihat di bilah alamat.
  history.replaceState(null, '', location.pathname);

  const pesan = Komponen.kotakPesan();
  const sandi = Komponen.isian({
    id: 'sandi',
    label: t('atur_sandi.sandi'),
    type: 'password',
    autocomplete: 'new-password',
    bantu: t('daftar.sandi_bantu'),
    minlength: 8,
    maxlength: 100,
    sandi: true,
  });
  const ulang = Komponen.isian({
    id: 'ulang',
    label: t('atur_sandi.ulang'),
    type: 'password',
    autocomplete: 'new-password',
  });
  const tombol = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'submit' },
    t('atur_sandi.tombol'),
  );
  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        pesan.tampil();
        if (sandi.input.value.length < 8) return sandi.galat(t('daftar.galat_sandi'));
        if (ulang.input.value !== sandi.input.value) return ulang.galat(t('daftar.galat_ulang'));
        const pulih = Situs.sibuk(tombol);
        try {
          await toko.auth.resetPassword({ token, password: sandi.input.value });
          location.replace(tautan('dasbor/'));
        } catch (err) {
          pulih();
          if (!Komponen.galatIsian(err, { password: sandi })) {
            pesan.tampil('galat', Galat.pesan(err));
          }
        }
      },
    },
    pesan.el,
    sandi.el,
    ulang.el,
    tombol,
  );
  ganti(
    isi,
    Komponen.kartuAuth(
      t('atur_sandi.judul'),
      t('atur_sandi.sub'),
      form,
      h('p', { class: 'auth-kaki' }, h('a', { href: tautan('lupa-sandi/') }, t('atur_sandi.minta_baru'))),
    ),
  );
});
