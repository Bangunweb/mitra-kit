/* INTI — jangan diedit. Daftar: nama, email, sandi (+ulang), setuju; ?ref= undangan, ?dari= sumber kampanye. */
Situs.halaman('daftar', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko, store, param } = ctx;

  // ?ke= dari halaman Masuk (mis. paket yang sudah dipilih) diteruskan sampai verifikasi selesai.
  const ke = Situs.jalurAman(param.get('ke'), '');
  const bawa = ke ? `?ke=${encodeURIComponent(ke)}` : '';

  if (toko.auth.isLoggedIn()) {
    location.replace(tautan(ke || 'dasbor/'));
    return;
  }

  // Simpan ?ref dan ?dari agar tidak hilang bila pengunjung pindah halaman dulu.
  const ref = (param.get('ref') || sessionStorage.getItem('toko-ref') || '').slice(0, 40);
  const dari = (param.get('dari') || sessionStorage.getItem('toko-dari') || '').slice(0, 60);
  if (param.get('ref')) sessionStorage.setItem('toko-ref', ref);
  if (param.get('dari')) sessionStorage.setItem('toko-dari', dari);

  const pesan = Komponen.kotakPesan();
  const nama = Komponen.isian({
    id: 'nama',
    label: t('daftar.nama'),
    autocomplete: 'name',
    minlength: 2,
    maxlength: 60,
  });
  const email = Komponen.isian({ id: 'email', label: t('daftar.email'), type: 'email', autocomplete: 'email' });
  const sandi = Komponen.isian({
    id: 'sandi',
    label: t('daftar.sandi'),
    type: 'password',
    autocomplete: 'new-password',
    bantu: t('daftar.sandi_bantu'),
    minlength: 8,
    maxlength: 100,
    sandi: true,
  });
  const ulang = Komponen.isian({
    id: 'ulang',
    label: t('daftar.ulang'),
    type: 'password',
    autocomplete: 'new-password',
    maxlength: 100,
  });
  const setuju = h('input', { type: 'checkbox', id: 'setuju', required: true });
  const galatSetuju = h('div', { class: 'isian-galat', hidden: true });
  const tombol = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'submit' },
    t('daftar.tombol'),
  );

  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        pesan.tampil();
        galatSetuju.hidden = true;
        let ok = true;
        if (nama.input.value.trim().length < 2) {
          nama.galat(t('daftar.galat_nama'));
          ok = false;
        }
        if (!email.input.checkValidity() || !email.input.value.trim()) {
          email.galat(t('daftar.galat_email'));
          ok = false;
        }
        if (sandi.input.value.length < 8) {
          sandi.galat(t('daftar.galat_sandi'));
          ok = false;
        }
        if (ulang.input.value !== sandi.input.value) {
          ulang.galat(t('daftar.galat_ulang'));
          ok = false;
        }
        if (!setuju.checked) {
          galatSetuju.textContent = t('daftar.galat_setuju');
          galatSetuju.hidden = false;
          ok = false;
        }
        if (!ok) return;
        const pulih = Situs.sibuk(tombol);
        try {
          const isian = {
            name: nama.input.value.trim(),
            email: email.input.value.trim(),
            password: sandi.input.value,
            referral: ref || undefined,
            source: dari || undefined,
          };
          try {
            await toko.auth.register(isian);
          } catch (err) {
            // Jawaban hilang (server lambat/jaringan putus) padahal akun mungkin sudah dibuat:
            // daftar ulang dengan sandi sama dijawab sesi oleh server (bukan "email sudah terdaftar").
            if (!err || (err.code !== 'timeout' && err.code !== 'network_error')) throw err;
            await toko.auth.register(isian);
          }
          Konfigurasi.lacak('daftar');
          sessionStorage.removeItem('toko-ref');
          sessionStorage.removeItem('toko-dari');
          location.replace(tautan(`verifikasi/${bawa}`));
        } catch (err) {
          pulih();
          if (!Komponen.galatIsian(err, { name: nama, email, password: sandi }))
            pesan.tampil('galat', Galat.pesan(err));
        }
      },
    },
    pesan.el,
    ref && store.features?.referral
      ? h(
          'div',
          { class: 'pesan pesan-info' },
          Situs.ikon('hadiah', 'ikon-kecil'),
          h('span', null, t('daftar.diundang', { kode: ref })),
        )
      : null,
    nama.el,
    email.el,
    sandi.el,
    ulang.el,
    h(
      'div',
      { class: 'isian' },
      h(
        'label',
        { class: 'centang', for: 'setuju' },
        setuju,
        h('span', null, t('daftar.setuju', { toko: store.name })),
      ),
      h(
        'p',
        { class: 'kecil redup tautan-legal' },
        h('a', { href: tautan('syarat/'), target: '_blank', rel: 'noopener' }, t('legal.syarat_judul')),
        ' · ',
        h('a', { href: tautan('privasi/'), target: '_blank', rel: 'noopener' }, t('legal.privasi_judul')),
      ),
      galatSetuju,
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
                  returnTo: tautan(`masuk/?ke=${encodeURIComponent(ke || 'dasbor/')}`),
                  // Dipakai hanya bila Google membuat akun baru (undangan/kampanye tetap tercatat).
                  referral: ref || undefined,
                  source: dari || undefined,
                });
              } catch (err) {
                pulih();
                pesan.tampil('galat', Galat.pesan(err));
              }
            },
          },
          Situs.logoGoogle(),
          t('daftar.google'),
        ),
      ]
    : null;

  ganti(
    isi,
    Komponen.kartuAuth(
      t('daftar.judul'),
      t('daftar.sub'),
      Komponen.kotakBonus(store),
      form,
      google,
      h(
        'p',
        { class: 'auth-kaki' },
        `${t('daftar.sudah_punya')} `,
        h('a', { href: tautan(`masuk/${bawa}`) }, t('daftar.masuk')),
      ),
    ),
  );
});
