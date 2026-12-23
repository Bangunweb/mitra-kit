/* INTI — jangan diedit. Layanan saya: status, data login, daya VPS, atur sandi, perpanjang, buka portal. */
Situs.halaman('dasbor-layanan', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;
  const judul = () =>
    Komponen.judulDasbor(
      t('layanan.saya'),
      t('layanan.saya_sub'),
      h(
        'a',
        { class: 'tombol tombol-utama', href: tautan('layanan/') },
        ikon('tambah', 'ikon-kecil'),
        t('layanan.tambah'),
      ),
    );
  ganti(isi, judul(), Situs.memuat(4));
  let pewaktu = null;
  window.addEventListener('pagehide', () => clearTimeout(pewaktu));
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });

  async function perpanjang(s, tombol) {
    const pulih = Situs.sibuk(tombol);
    try {
      const d = await toko.services.get(s.type, s.id);
      const opsi = d.renewal_options || [];
      if (!opsi.length) Situs.toast(t('layanan.tak_bisa_perpanjang'), 'galat');
      else
        Layanan.dialogPesan(ctx, {
          judul: t('layanan.perpanjang_judul', { nama: s.name }),
          pilihan: opsi.map((o) => ({
            label: Layanan.lama(o),
            harga: o,
            kirim:
              s.type === 'vps'
                ? { period: o.period }
                : s.type === 'gpu'
                  ? { hours: o.hours }
                  : s.type === 'domain'
                    ? { years: o.years }
                    : { months: o.months },
          })),
          ambil: () => ({ type: s.type, service_id: s.id }),
        });
    } catch (e) {
      Situs.toast(Galat.pesan(e), 'galat');
    }
    pulih();
  }

  async function kelola(s, tombol) {
    const pulih = Situs.sibuk(tombol);
    try {
      location.assign(await toko.services.portalLink({ type: s.type, id: s.id }));
    } catch (e) {
      Situs.toast(Galat.pesan(e), 'galat');
    }
    pulih();
  }

  async function daya(s, aksi, tombol) {
    if (aksi !== 'start') {
      const ya = await Situs.konfirmasi({
        judul: t(`layanan.aksi_tanya.${aksi}`),
        isi: t('layanan.aksi_isi'),
        ya: t(`layanan.aksi.${aksi}`),
        bahaya: aksi === 'stop',
      });
      if (!ya) return;
    }
    const pulih = Situs.sibuk(tombol);
    try {
      await toko.services.action(s.type, s.id, aksi);
      Situs.toast(t('layanan.aksi_ok'));
      await muat();
    } catch (e) {
      pulih();
      Situs.toast(Galat.pesan(e), 'galat');
    }
  }

  function aturSandi(s) {
    const pesan = Komponen.kotakPesan();
    const sandi = Komponen.isian({
      id: 'ly-sandi',
      label: t('layanan.sandi_baru'),
      bantu: t('layanan.sandi_bantu'),
      type: 'password',
      autocomplete: 'new-password',
      maxlength: 30,
      sandi: true,
    });
    const tombol = h('button', { type: 'submit', class: 'tombol tombol-utama' }, t('layanan.sandi_simpan'));
    const dlg = Situs.dialog(
      h(
        'form',
        {
          class: 'layanan-form',
          novalidate: true,
          onsubmit: async (e) => {
            e.preventDefault();
            pesan.tampil();
            const pulih = Situs.sibuk(tombol);
            try {
              await toko.services.action(s.type, s.id, 'set_password', { password: sandi.input.value });
              dlg.close();
              Situs.toast(t('layanan.aksi_ok'));
              await muat();
            } catch (err) {
              pulih();
              if (!Komponen.galatIsian(err, { password: sandi })) pesan.tampil('galat', Galat.pesan(err));
            }
          },
        },
        h('h2', null, t('layanan.sandi_judul')),
        sandi.el,
        pesan.el,
        h(
          'div',
          { class: 'dialog-aksi' },
          h('button', { type: 'button', class: 'tombol', onclick: () => dlg.close() }, t('umum.batal')),
          tombol,
        ),
      ),
      { label: t('layanan.sandi_judul') },
    );
  }

  async function dataLogin(s, tombol) {
    const pulih = Situs.sibuk(tombol);
    try {
      const a = (await toko.services.get('gpu', s.id)).gpu?.access;
      if (a) {
        const web = a.web_url && Situs.urlAman(a.web_url);
        const dlg = Situs.dialog(
          h(
            'div',
            { class: 'layanan-form' },
            h('h2', null, t('layanan.data_login')),
            Komponen.salinBaris('SSH', `ssh ${a.username}@${a.host} -p ${a.port}`),
            a.password ? Komponen.salinBaris(t('masuk.sandi'), a.password) : null,
            web ? h('a', { href: web, target: '_blank', rel: 'noopener' }, web) : null,
            h(
              'div',
              { class: 'dialog-aksi' },
              h('button', { type: 'button', class: 'tombol', onclick: () => dlg.close() }, t('umum.tutup')),
            ),
          ),
          { label: t('layanan.data_login') },
        );
      }
    } catch (e) {
      Situs.toast(Galat.pesan(e), 'galat');
    }
    pulih();
  }

  function kartu(s) {
    const info = (label, nilai) => (nilai ? h('div', null, h('small', null, label), h('span', null, nilai)) : null);
    const tombol = (teks, klik, kelas = '') => {
      const b = h('button', { type: 'button', class: `tombol tombol-kecil ${kelas}` }, teks);
      b.addEventListener('click', () => klik(b));
      return b;
    };
    const url = s.hosting?.url && Situs.urlAman(s.hosting.url);
    return h(
      'article',
      { class: 'kartu layanan-kartu', 'data-layanan': `${s.type}-${s.id}` },
      h(
        'div',
        { class: 'layanan-kartu-atas' },
        h('div', null, h('small', { class: 'redup' }, t(`layanan.jenis.${s.type}`)), h('h2', null, s.name)),
        h('span', { class: `status status-${s.status}` }, t(`layanan.status.${s.status}`)),
      ),
      h(
        'div',
        { class: 'layanan-lihat' },
        s.vps
          ? [
              info('IP', s.vps.ip),
              info(t('layanan.lokasi'), s.vps.location_name),
              info(t('layanan.kol_paket'), s.vps.cpu ? `${s.vps.cpu} vCPU · ${s.vps.ram} · ${s.vps.disk_gb} GB` : null),
              info('Login', s.vps.ip ? `ssh ${s.vps.username}@${s.vps.ip}` : null),
            ]
          : null,
        url
          ? h(
              'div',
              null,
              h('small', null, t('layanan.nama_hosting')),
              h('a', { href: url, target: '_blank', rel: 'noopener' }, s.hosting.host),
            )
          : null,
        s.gpu ? info('VRAM', `${s.gpu.vram_gb} GB`) : null,
        info(
          t('layanan.berlaku'),
          s.expires_at ? (s.type === 'gpu' ? Format.tanggalJam(s.expires_at) : Format.tanggal(s.expires_at)) : null,
        ),
      ),
      s.vps && s.vps.password_set === false && s.actions.includes('set_password')
        ? h(
            'div',
            { class: 'pesan pesan-peringatan' },
            ikon('kunci', 'ikon-kecil'),
            h('span', null, t('layanan.sandi_dulu')),
          )
        : null,
      h(
        'div',
        { class: 'layanan-aksi' },
        !toko.isDemo && !['pending', 'provisioning', 'failed', 'ended'].includes(s.status)
          ? tombol(t('layanan.kelola'), (b) => kelola(s, b), 'tombol-utama')
          : null,
        s.renewable ? tombol(t('layanan.perpanjang'), (b) => perpanjang(s, b)) : null,
        s.type === 'gpu' && s.status === 'active' ? tombol(t('layanan.data_login'), (b) => dataLogin(s, b)) : null,
        s.actions.map((a) =>
          a === 'set_password'
            ? tombol(t('layanan.aksi.set_password'), () => aturSandi(s))
            : tombol(t(`layanan.aksi.${a}`), (b) => daya(s, a, b)),
        ),
      ),
    );
  }

  async function muat() {
    clearTimeout(pewaktu);
    try {
      const daftar = await toko.services.list();
      ganti(
        isi,
        judul(),
        daftar.length
          ? h('div', { class: 'layanan-daftar' }, daftar.map(kartu))
          : h(
              'div',
              { class: 'kartu kosong' },
              ikon('lapis'),
              h('strong', null, t('layanan.saya_kosong')),
              h('a', { class: 'tombol tombol-utama', href: tautan('layanan/') }, t('layanan.lihat')),
            ),
      );
      // Ada yang sedang disiapkan → segarkan sendiri; berhenti saat tab tidak terlihat atau dialog terbuka.
      if (daftar.some((s) => s.status === 'provisioning')) {
        const lagi = () => {
          if (document.hidden || document.querySelector('dialog[open]')) pewaktu = setTimeout(lagi, 5000);
          else void muat();
        };
        pewaktu = setTimeout(lagi, 15000);
      }
    } catch (e) {
      ganti(isi, judul(), Situs.kotakGalat(e, muat));
    }
  }
  await muat();
});
