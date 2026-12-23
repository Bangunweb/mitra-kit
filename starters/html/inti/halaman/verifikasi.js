/* INTI — jangan diedit. Verifikasi email: kode 6 angka (?code= dari email dikirim otomatis), kirim ulang dengan jeda 60 dtk. */
Situs.halaman('verifikasi', async (ctx, isi) => {
  const { h, t, tautan, ganti } = Situs;
  const { toko, param } = ctx;
  const kodeUrl = (param.get('code') || '').replace(/\D/g, '').slice(0, 6);
  // Tujuan sesudah terverifikasi (?ke=, mis. paket yang dipilih sebelum mendaftar).
  const tujuan = Situs.jalurAman(param.get('ke'), 'dasbor/');

  if (!toko.auth.isLoggedIn()) {
    const q = new URLSearchParams();
    if (kodeUrl) q.set('code', kodeUrl);
    if (tujuan !== 'dasbor/') q.set('ke', tujuan);
    location.replace(tautan(`masuk/?ke=${encodeURIComponent(`verifikasi/${q.size ? `?${q}` : ''}`)}`));
    return;
  }
  const pelanggan = toko.auth.session()?.customer;
  if (pelanggan?.email_verified) {
    ganti(
      isi,
      Komponen.kartuAuth(
        t('verifikasi.judul'),
        null,
        h(
          'div',
          { class: 'pesan pesan-sukses' },
          Situs.ikon('centang', 'ikon-kecil'),
          h('span', null, t('verifikasi.sudah')),
        ),
        h(
          'a',
          {
            class: 'tombol tombol-utama tombol-besar tombol-penuh',
            href: tautan(tujuan),
            style: { marginTop: '20px' },
          },
          t('nav.dasbor'),
        ),
      ),
    );
    return;
  }

  const pesan = Komponen.kotakPesan();
  const kode = Komponen.isian({
    id: 'kode',
    label: t('verifikasi.kode'),
    inputmode: 'numeric',
    autocomplete: 'one-time-code',
    maxlength: 6,
    minlength: 6,
    pattern: '[0-9]{6}',
    value: kodeUrl,
  });
  kode.input.classList.add('mono');
  Object.assign(kode.input.style, { fontSize: '22px', letterSpacing: '0.3em', textAlign: 'center' });
  kode.input.addEventListener('input', () => {
    kode.input.value = kode.input.value.replace(/\D/g, '').slice(0, 6);
    if (kode.input.value.length === 6) form.requestSubmit();
  });
  const tombol = h(
    'button',
    { class: 'tombol tombol-utama tombol-besar tombol-penuh', type: 'submit' },
    t('verifikasi.tombol'),
  );
  const ulang = h('button', { type: 'button', class: 'tautan-tombol' }, t('verifikasi.kirim_ulang'));

  let sisaDetik = 0;
  let pewaktu = null;
  function jeda(detik) {
    sisaDetik = detik;
    clearInterval(pewaktu);
    const tick = () => {
      if (sisaDetik <= 0) {
        clearInterval(pewaktu);
        ulang.disabled = false;
        ulang.textContent = t('verifikasi.kirim_ulang');
        return;
      }
      ulang.disabled = true;
      ulang.textContent = t('verifikasi.tunggu', { detik: sisaDetik });
      sisaDetik--;
    };
    tick();
    pewaktu = setInterval(tick, 1000);
  }
  ulang.addEventListener('click', async () => {
    pesan.tampil();
    ulang.disabled = true;
    try {
      await toko.auth.resendVerification();
      pesan.tampil('sukses', t('verifikasi.terkirim'));
      jeda(60);
    } catch (err) {
      if (err.code === 'already_verified') {
        location.replace(tautan(tujuan));
        return;
      }
      pesan.tampil('galat', Galat.pesan(err));
      jeda(err.retryAfter || 10);
    }
  });

  let mengirim = false;
  let ditolak = null;
  const form = h(
    'form',
    {
      class: 'form',
      novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        if (mengirim) return;
        pesan.tampil();
        if (!/^\d{6}$/.test(kode.input.value)) return kode.galat(t('verifikasi.kode'));
        // Kode yang baru saja ditolak tidak dikirim lagi (tidak menghabiskan percobaan).
        if (ditolak && ditolak.kode === kode.input.value) return kode.galat(ditolak.pesan);
        mengirim = true;
        const pulih = Situs.sibuk(tombol);
        try {
          await toko.auth.verifyEmail(kode.input.value);
          Situs.toast(t('verifikasi.berhasil'));
          location.replace(tautan(tujuan));
        } catch (err) {
          pulih();
          mengirim = false;
          if (err.code === 'already_verified') {
            location.replace(tautan(tujuan));
            return;
          }
          const galatKode = Galat.perIsian(err).code;
          if (galatKode) ditolak = { kode: kode.input.value, pesan: galatKode };
          if (!Komponen.galatIsian(err, { code: kode })) pesan.tampil('galat', Galat.pesan(err));
          kode.input.select();
        }
      },
    },
    pesan.el,
    kode.el,
    tombol,
  );

  ganti(
    isi,
    Komponen.kartuAuth(
      t('verifikasi.judul'),
      pelanggan?.email ? t('verifikasi.sub', { email: pelanggan.email }) : t('verifikasi.sub_umum'),
      form,
      h('p', { class: 'auth-kaki' }, ulang),
    ),
  );
  if (kodeUrl.length === 6) {
    history.replaceState(null, '', location.pathname);
    form.requestSubmit();
  } else {
    kode.input.focus();
  }
});
