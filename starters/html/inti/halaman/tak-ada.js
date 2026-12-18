/* INTI — jangan diedit. Halaman 404. */
Situs.halaman('tak-ada', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  ganti(
    isi,
    h(
      'section',
      { class: 'tak-ada' },
      h(
        'div',
        { class: 'wadah' },
        h('div', { class: 'kode-besar', 'aria-hidden': 'true' }, '404'),
        h('h1', null, t('tak_ada.judul')),
        h('p', null, t('tak_ada.isi')),
        h(
          'div',
          { class: 'hero-aksi' },
          h('a', { class: 'tombol tombol-utama', href: tautan('') }, t('tak_ada.beranda')),
          ctx.toko.auth.isLoggedIn() ? h('a', { class: 'tombol', href: tautan('dasbor/') }, t('tak_ada.dasbor')) : null,
        ),
      ),
    ),
  );
});
