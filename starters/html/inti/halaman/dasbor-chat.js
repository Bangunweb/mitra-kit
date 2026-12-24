/* INTI — jangan diedit. Chat AI: pilih model teks, jawaban streaming, berhenti, salin, hapus percakapan. */
Situs.halaman('dasbor-chat', async (ctx, isi) => {
  const { h, t, ikon, tautan, ganti } = Situs;
  const { toko } = ctx;
  const BATAS_RIWAYAT = 20; // pesan terakhir yang dikirim ke model
  const atur = Konfigurasi.chat(); // tema/tema.js → chat
  if (!Konfigurasi.fitur('chat')) {
    location.replace(tautan('dasbor/'));
    return;
  }

  ganti(isi, Komponen.judulDasbor(t('chat.judul'), t('chat.sub')), Situs.memuat(6));

  let p;
  let models;
  try {
    [p, models] = await Promise.all([toko.me.get(), toko.store.models({ kind: 'text' })]);
  } catch (e) {
    ganti(
      isi,
      Komponen.judulDasbor(t('chat.judul'), t('chat.sub')),
      Situs.kotakGalat(e, () => location.reload()),
    );
    return;
  }

  const simpanLog = `toko-chat-log:${toko.apiUrl}:${p.id}`;
  const simpanModel = `toko-chat-model:${toko.apiUrl}:${p.id}`;
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem(simpanLog) || '[]').filter(
      (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string',
    );
  } catch {
    log = [];
  }
  const simpan = () => localStorage.setItem(simpanLog, JSON.stringify(log.slice(-60)));

  // Penghalang: verifikasi email & saldo.
  let penghalang = null;
  if (!p.email_verified) {
    penghalang = h(
      'div',
      { class: 'pesan pesan-peringatan', style: { alignItems: 'center', flexWrap: 'wrap' } },
      ikon('surat', 'ikon-kecil'),
      h('span', { style: { flex: '1' } }, t('chat.perlu_verifikasi')),
      h('a', { class: 'tombol tombol-kecil', href: tautan('verifikasi/') }, t('dasbor.verifikasi_tombol')),
    );
  } else if (!p.balance || p.balance.tokens <= 0) {
    penghalang = h(
      'div',
      { class: 'pesan pesan-peringatan', style: { alignItems: 'center', flexWrap: 'wrap' } },
      ikon('dompet', 'ikon-kecil'),
      h('span', { style: { flex: '1' } }, t('chat.perlu_saldo')),
      h('a', { class: 'tombol tombol-kecil tombol-utama', href: tautan('dasbor/isi-saldo/') }, t('dasbor.isi_saldo')),
    );
  }

  const bisa = models.filter((m) => !m.requires_purchase || p.has_purchased);
  const pilihModel = h(
    'select',
    { class: 'input', 'aria-label': t('chat.model') },
    bisa.map((m) => h('option', { value: m.id }, m.name)),
  );
  const modelTersimpan = localStorage.getItem(simpanModel);
  if (modelTersimpan && bisa.some((m) => m.id === modelTersimpan)) pilihModel.value = modelTersimpan;
  else if (atur.model && bisa.some((m) => m.id === atur.model)) pilihModel.value = atur.model;
  pilihModel.addEventListener('change', () => localStorage.setItem(simpanModel, pilihModel.value));

  const tombolHapus = h(
    'button',
    { type: 'button', class: 'tombol tombol-hantu tombol-kecil' },
    ikon('sampah', 'ikon-kecil'),
    t('chat.hapus'),
  );
  const logEl = h('div', { class: 'chat-log', 'aria-live': 'polite' });
  const masukan = h('textarea', {
    class: 'input',
    rows: 1,
    placeholder: t('chat.tulis'),
    'aria-label': t('chat.tulis'),
  });
  const tombolKirim = h(
    'button',
    { type: 'submit', class: 'tombol tombol-utama' },
    ikon('kirim', 'ikon-kecil'),
    h('span', null, t('chat.kirim')),
  );
  const form = h('form', { class: 'chat-kirim' }, masukan, tombolKirim);

  let henti = null;
  let dihapus = false; // percakapan dihapus selagi jawaban mengalir: jangan disimpan lagi
  let apiKey = null;

  function gelembung(m) {
    if (m.role === 'user') return h('div', { class: 'pesan-chat pesan-chat-user' }, m.content);
    const md = h('div', { class: 'md' });
    md.innerHTML = Markdown.render(m.content); // sudah di-escape di Markdown.render
    const tombolSalin = h(
      'button',
      {
        type: 'button',
        class: 'tombol tombol-hantu tombol-kecil',
        onclick: (e) => Situs.salin(m.content, e.currentTarget),
      },
      ikon('salin', 'ikon-kecil'),
      h('span', null, t('chat.salin')),
    );
    return h('div', { class: 'pesan-chat pesan-chat-ai' }, md, h('div', { class: 'pesan-chat-meta' }, tombolSalin));
  }

  function gambarLog() {
    if (!log.length) {
      ganti(
        logEl,
        h(
          'div',
          { class: 'kosong' },
          ikon('chat'),
          h('strong', null, t('chat.kosong_judul')),
          h('span', null, t('chat.kosong_isi')),
        ),
      );
      return;
    }
    ganti(logEl, log.map(gelembung));
    logEl.scrollTop = logEl.scrollHeight;
  }

  function aturKirim(sibuk) {
    if (sibuk) {
      ganti(tombolKirim, ikon('berhenti', 'ikon-kecil'), h('span', null, t('chat.berhenti')));
      tombolKirim.classList.remove('tombol-utama');
      tombolKirim.type = 'button';
    } else {
      ganti(tombolKirim, ikon('kirim', 'ikon-kecil'), h('span', null, t('chat.kirim')));
      tombolKirim.classList.add('tombol-utama');
      tombolKirim.type = 'submit';
    }
  }

  tombolKirim.addEventListener('click', (e) => {
    if (henti) {
      e.preventDefault();
      henti.abort();
    }
  });

  masukan.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  masukan.addEventListener('input', () => {
    masukan.style.height = 'auto';
    masukan.style.height = `${Math.min(180, masukan.scrollHeight)}px`;
  });

  tombolHapus.addEventListener('click', () => {
    dihapus = true;
    if (henti) henti.abort();
    log = [];
    simpan();
    gambarLog();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const teks = masukan.value.trim();
    if (!teks || henti || penghalang) return;
    masukan.value = '';
    masukan.style.height = 'auto';
    log.push({ role: 'user', content: teks });
    simpan();
    gambarLog();

    const md = h('div', { class: 'md kursor' }, t('chat.menyiapkan'));
    const wadahAi = h('div', { class: 'pesan-chat pesan-chat-ai' }, md);
    if (logEl.querySelector('.kosong')) ganti(logEl);
    logEl.append(wadahAi);
    logEl.scrollTop = logEl.scrollHeight;

    henti = new AbortController();
    dihapus = false;
    aturKirim(true);
    let jawab = '';
    const kirimSekali = async () => {
      if (!apiKey) apiKey = await Chat.siapkanKunci(toko, p.id, t('chat.nama_kunci'));
      md.textContent = '';
      jawab = await Chat.kirim(toko, {
        apiKey,
        model: pilihModel.value,
        messages: [...(atur.arahan ? [{ role: 'system', content: atur.arahan }] : []), ...log.slice(-BATAS_RIWAYAT)],
        signal: henti.signal,
        onPotongan: (sejauh) => {
          jawab = sejauh;
          md.innerHTML = Markdown.render(sejauh);
          const dekatBawah = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 120;
          if (dekatBawah) logEl.scrollTop = logEl.scrollHeight;
        },
      });
    };
    try {
      try {
        await kirimSekali();
      } catch (err) {
        // Kunci chat dicabut di tempat lain → buat ulang sekali.
        if (err?.status === 401 && !henti.signal.aborted) {
          Chat.lupakanKunci(toko, p.id);
          apiKey = null;
          await kirimSekali();
        } else {
          throw err;
        }
      }
      log.push({ role: 'assistant', content: jawab });
    } catch (err) {
      if (err?.name === 'AbortError' || henti.signal.aborted) {
        if (jawab) log.push({ role: 'assistant', content: `${jawab}\n\n${t('chat.dihentikan')}` });
      } else {
        wadahAi.replaceWith(
          h(
            'div',
            { class: 'pesan pesan-galat', role: 'alert' },
            ikon('peringatan', 'ikon-kecil'),
            h('span', null, Galat.pesan(err)),
          ),
        );
        if (jawab) log.push({ role: 'assistant', content: jawab });
      }
    } finally {
      henti = null;
      if (dihapus) log = [];
      aturKirim(false);
      simpan();
      md.classList.remove('kursor');
      if (logEl.contains(wadahAi)) gambarLog();
      masukan.focus();
    }
  });

  gambarLog();
  if (penghalang || !bisa.length) {
    masukan.disabled = true;
    tombolKirim.disabled = true;
  }

  ganti(
    isi,
    Komponen.judulDasbor(t('chat.judul'), t('chat.sub')),
    penghalang,
    h(
      'section',
      { class: 'kartu chat' },
      h(
        'div',
        { class: 'chat-alat' },
        h('label', { class: 'label', for: 'pilih-model' }, t('chat.model')),
        pilihModel,
        tombolHapus,
      ),
      logEl,
      form,
    ),
  );
  pilihModel.id = 'pilih-model';
  if (!penghalang) masukan.focus();
});
