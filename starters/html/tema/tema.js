/*
 * Kait tema (MILIK ANDA — opsional). Dipanggil inti sesudah halaman selesai digambar.
 * Contoh: menambah tautan ke menu, memasang skrip analitik, atau mengubah elemen tertentu.
 *
 *   sesudahRender(halaman, ctx) {
 *     // halaman = isi <body data-halaman>, mis. 'beranda', 'harga', 'dasbor-ringkasan'
 *     // ctx.store = data toko, ctx.toko = klien SDK, ctx.h = pembuat elemen aman
 *   }
 */
window.TOKO_TEMA = {
  // true = halaman layanan/ dan dasbor/layanan/ ada di situs ini. false = menu Layanan membuka alamat toko.
  layanan: true,
  sesudahRender(_halaman, _ctx) {},
};
