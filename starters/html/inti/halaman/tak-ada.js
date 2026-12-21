/* INTI — jangan diedit. Halaman 404.
 * Juga menangani alamat "rapi" di hosting yang menampilkan 404.html untuk alamat tak dikenal (GitHub Pages, Netlify,
 * Vercel, Cloudflare Pages): /model/<id> → model/?id=<id>, dan /panduan/ bila folder panduan/ belum disalin
 * dari template v1.1 (situs lama yang hanya menerima pembaruan inti). */
(() => {
  const jalur = Situs.jalurSekarang().split(/[?#]/)[0];
  const model = /^model\/([^/]+)\/?$/.exec(jalur);
  if (model && model[1] !== 'index.html') {
    let id = model[1];
    try {
      id = decodeURIComponent(id);
    } catch {
      // %-encoding rusak: pakai apa adanya.
    }
    location.replace(Situs.tautan(`model/?id=${encodeURIComponent(id)}`));
    return;
  }
  if (/^panduan\/?(index\.html)?$/.test(jalur)) {
    document.body.dataset.halaman = 'panduan';
    document.body.dataset.meta = 'panduan';
    const s = document.createElement('script');
    s.src = `${window.TOKO_AKAR}inti/halaman/panduan.js`;
    document.head.append(s);
    return;
  }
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
            h('a', { class: 'tombol', href: tautan('model/') }, t('tak_ada.model')),
            ctx.toko.auth.isLoggedIn()
              ? h('a', { class: 'tombol', href: tautan('dasbor/') }, t('tak_ada.dasbor'))
              : null,
          ),
        ),
      ),
    );
  });
})();
