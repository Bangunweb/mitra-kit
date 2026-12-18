/* INTI — jangan diedit. Syarat layanan & kebijakan privasi (<body data-legal="syarat|privasi">), teks dari tema/teks.js. */
/** Ganti {toko}. Nama kosong (data toko gagal dimuat) → "kami", huruf besar bila di awal kalimat. */
function isiToko(teks, toko) {
  const nama = toko || Situs.t('legal.toko_kosong');
  return teks.replace(/\{toko\}/g, (_, i) =>
    !toko && /(^|[.!?]\s+)$/.test(teks.slice(0, i)) ? nama.charAt(0).toUpperCase() + nama.slice(1) : nama,
  );
}

Situs.halaman('legal', async (ctx, isi) => {
  const { h, t, ganti } = Situs;
  const jenis = document.body.dataset.legal === 'privasi' ? 'privasi' : 'syarat';
  const toko = ctx.store?.name || '';
  const bagian = t(`legal.${jenis}`);
  const c = ctx.store?.contact || {};
  const kontak = [];
  if (c.email) kontak.push(h('a', { href: `mailto:${c.email}` }, c.email));
  const wa = c.whatsapp_url ? Situs.urlAman(c.whatsapp_url) : null;
  if (wa) kontak.push(h('a', { href: wa, rel: 'noopener', target: '_blank' }, t('kaki.whatsapp')));
  const tg = c.telegram_url ? Situs.urlAman(c.telegram_url) : null;
  if (tg) kontak.push(h('a', { href: tg, rel: 'noopener', target: '_blank' }, t('kaki.telegram')));

  ganti(
    isi,
    h(
      'section',
      { class: 'judul-halaman' },
      h(
        'div',
        { class: 'wadah' },
        h('h1', null, t(`legal.${jenis}_judul`)),
        h('p', null, t('legal.diperbarui', { tanggal: t('legal.tanggal') })),
      ),
    ),
    h(
      'div',
      { class: 'wadah' },
      h(
        'article',
        { class: 'prosa' },
        (Array.isArray(bagian) ? bagian : []).map((b) => [
          h('h2', null, String(b.judul || '')),
          h('p', null, isiToko(String(b.isi || ''), toko)),
        ]),
        kontak.length
          ? h(
              'p',
              { class: 'prosa-kontak' },
              t('legal.kontak'),
              ' ',
              kontak.flatMap((k, i) => (i ? [' · ', k] : [k])),
            )
          : null,
      ),
    ),
  );
});
