/* INTI — jangan diedit. Lupa sandi: kirim tautan atur sandi (pesan selalu sama agar email tidak bisa ditebak). */
Situs.halaman('lupa-sandi', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko } = ctx;
  const pesan = Komponen.kotakPesan();
  const email = Komponen.isian({ id: 'email', label: t('lupa.email'), type: 'email', autocomplete: 'email' });
  const tombol = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'submit' },
    t('lupa.tombol'),
  );
  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        pesan.tampil();
        if (!email.input.value.trim() || !email.input.checkValidity()) return email.galat(t('lupa.email'));
        const pulih = Situs.sibuk(tombol);
        try {
          await toko.auth.forgotPassword(email.input.value.trim());
          pesan.tampil('sukses', t('lupa.terkirim'));
          form.reset();
        } catch (err) {
          if (!Komponen.galatIsian(err, { email })) pesan.tampil('galat', Galat.pesan(err));
        } finally {
          pulih();
        }
      },
    },
    pesan.el,
    email.el,
    tombol,
  );
  ganti(
    isi,
    Komponen.kartuAuth(
      t('lupa.judul'),
      t('lupa.sub'),
      form,
      h('p', { class: 'auth-kaki' }, h('a', { href: tautan('masuk/') }, t('lupa.kembali'))),
    ),
  );
});
