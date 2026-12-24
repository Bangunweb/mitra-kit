/* INTI — jangan diedit. Masuk: email + sandi, Google (PKCE lewat SDK), ?ke= tujuan sesudah masuk. */
Situs.halaman('masuk', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko, store, param } = ctx;
  const ke = Situs.jalurAman(param.get('ke'), 'dasbor/');
  const pesan = Komponen.kotakPesan();

  // Kembali dari Google: tukar kode → sesi. SDK membersihkan ?code&state dari URL.
  if (param.has('code') || param.has('error')) {
    ganti(isi, Komponen.kartuAuth(t('masuk.judul'), t('umum.memuat')));
    try {
      const pelanggan = await toko.auth.handleRedirect();
      if (pelanggan) {
        location.replace(tautan(ke));
        return;
      }
    } catch (e) {
      pesan.tampil('galat', Galat.pesan(e));
    }
  } else if (toko.auth.isLoggedIn()) {
    location.replace(tautan(ke));
    return;
  }

  const email = Komponen.isian({ id: 'email', label: t('masuk.email'), type: 'email', autocomplete: 'email' });
  const sandi = Komponen.isian({
    id: 'sandi',
    label: t('masuk.sandi'),
    type: 'password',
    autocomplete: 'current-password',
    sandi: true,
  });
  const tombol = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'submit' },
    t('masuk.tombol'),
  );

  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        pesan.tampil();
        if (!email.input.value.trim()) return email.galat(t('masuk.email'));
        if (!sandi.input.value) return sandi.galat(t('masuk.sandi'));
        const pulih = Situs.sibuk(tombol);
        try {
          await toko.auth.login({ email: email.input.value.trim(), password: sandi.input.value });
          location.replace(tautan(ke));
        } catch (err) {
          pulih();
          if (!Komponen.galatIsian(err, { email, password: sandi })) pesan.tampil('galat', Galat.pesan(err));
        }
      },
    },
    pesan.el,
    email.el,
    h(
      'div',
      { style: { display: 'grid', gap: '6px' } },
      sandi.el,
      h('a', { href: tautan('lupa-sandi/'), class: 'kecil', style: { justifySelf: 'end' } }, t('masuk.lupa')),
    ),
    tombol,
  );

  const google = store.features?.google_login
    ? [
        h('div', { class: 'pemisah', style: { margin: '20px 0' } }, t('masuk.atau')),
        h(
          'button',
          {
            type: 'button',
            class: 'tombol tombol-besar tombol-penuh',
            onclick: async (e) => {
              const pulih = Situs.sibuk(e.currentTarget);
              try {
                await toko.auth.loginWithGoogle({
                  returnTo: tautan(`masuk/?ke=${encodeURIComponent(ke)}`),
                  // Undangan/kampanye yang tersimpan dari halaman daftar (hanya dipakai bila akun baru).
                  referral: sessionStorage.getItem('toko-ref') || undefined,
                  source: sessionStorage.getItem('toko-dari') || undefined,
                });
              } catch (err) {
                pulih();
                pesan.tampil('galat', Galat.pesan(err));
              }
            },
          },
          Situs.logoGoogle(),
          t('masuk.google'),
        ),
      ]
    : null;

  ganti(
    isi,
    Komponen.kartuAuth(
      t('masuk.judul'),
      t('masuk.sub', { toko: store.name }),
      Komponen.kotakBonus(store),
      form,
      google,
      h(
        'p',
        { class: 'auth-kaki' },
        `${t('masuk.belum_punya')} `,
        h(
          'a',
          { href: tautan(`daftar/${location.search.includes('ke=') ? `?ke=${encodeURIComponent(ke)}` : ''}`) },
          t('masuk.daftar'),
        ),
      ),
    ),
  );
  email.input.focus();
});
