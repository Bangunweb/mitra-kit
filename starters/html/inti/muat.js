/*
 * INTI — jangan diedit (diperbarui otomatis oleh workflow perbarui-template).
 * Pemuat: menentukan akar situs dari lokasi berkas ini, memuat SDK (jsDelivr, cadangan salinan lokal),
 * lalu memuat tema dan logika halaman sesuai <body data-halaman="...">.
 */
(() => {
  const skrip = document.currentScript;
  // inti/muat.js → akar situs (folder yang berisi config.js). Berfungsi juga di subfolder (mis. GitHub Pages).
  const akar = new URL('../', skrip.src).href;
  window.TOKO_AKAR = akar;

  // Versi SDK + sidik integritas salinan lokal (inti/vendor/toko.global.js). Diisi otomatis oleh
  // scripts/sinkron-versi.mjs: CDN hanya dipakai bila isinya PERSIS sama dengan salinan lokal.
  const SDK_VERSI = '1.5.1';
  const SDK_SRI = 'sha384-IqAvY5oAiGO0MLC6/4AWd2i8b3ZglPAXlI9kxrgD3vZRSUXSOfxj76B/54iSxm1c';
  const SDK_CDN = `https://cdn.jsdelivr.net/npm/@bangunweb/toko@${SDK_VERSI}/dist/toko.global.js`;
  const SDK_LOKAL = `${akar}inti/vendor/toko.global.js`;
  // Situs boleh memilih sumber SDK lewat <html data-sdk="lokal"> (mis. tanpa CDN pihak ketiga).
  const pakaiLokal = document.documentElement.dataset.sdk === 'lokal';
  const BATAS_CDN_MS = 4000;

  /**
   * Pasang <script>. `berurutan` = async=false: dijalankan sesuai urutan pemasangan, TETAPI hanya terhadap
   * skrip berurutan lain. SDK sengaja async (tidak berurutan) supaya CDN yang menggantung tidak menahan
   * skrip halaman — skrip halaman menunggu SDK lewat window.TOKO_SDK_SIAP, bukan lewat urutan tag.
   */
  function tambahSkrip(src, opsi = {}) {
    return new Promise((selesai, gagal) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = !opsi.berurutan;
      if (opsi.integrity) s.integrity = opsi.integrity;
      if (opsi.crossOrigin) s.crossOrigin = 'anonymous';
      s.onload = () => selesai();
      s.onerror = () => {
        s.remove();
        gagal(new Error(`Gagal memuat ${src}`));
      };
      document.head.appendChild(s);
    });
  }

  function muatSdk() {
    if (window.BangunWebToko) return Promise.resolve();
    if (pakaiLokal) return tambahSkrip(SDK_LOKAL);
    // CDN dulu; bila gagal, isinya beda (integrity), atau lebih dari 4 detik, pakai salinan lokal.
    // Bila CDN baru tiba sesudah cadangan dipakai, isinya identik (integrity) sehingga tidak mengubah apa pun.
    let batas;
    const cdn = tambahSkrip(SDK_CDN, { crossOrigin: true, integrity: SDK_SRI });
    const waktuHabis = new Promise((_, gagal) => {
      batas = setTimeout(() => gagal(new Error('CDN lambat')), BATAS_CDN_MS);
    });
    return Promise.race([cdn, waktuHabis])
      .catch(() => (window.BangunWebToko ? undefined : tambahSkrip(SDK_LOKAL)))
      .finally(() => clearTimeout(batas));
  }

  window.TOKO_SDK_SIAP = muatSdk();

  // Gaya dasar v1.1 ada di inti/dasar.css (ikut pembaruan otomatis). Halaman dari template v1.1 sudah memuatnya
  // di <head> sebelum tema/gaya.css. Halaman lama (v1.0.x) belum: pasang di sini. tema/gaya.css lama (tanpa
  // penanda --kit-gaya) berisi gaya penuh untuk tampilan lama, jadi dimatikan agar tampilan baru tetap rapi.
  // Ingin tetap memakai gaya lama? Tambahkan <html data-gaya-lama="pakai">.
  (() => {
    const linkDasar = document.querySelector('link[rel="stylesheet"][href*="inti/dasar.css"]');
    if (linkDasar) return;
    const temaLama = document.querySelector('link[rel="stylesheet"][href*="tema/gaya.css"]');
    const penanda = getComputedStyle(document.documentElement).getPropertyValue('--kit-gaya').trim();
    if (temaLama && !penanda && document.documentElement.dataset.gayaLama !== 'pakai') {
      temaLama.disabled = true;
      console.warn(
        '[toko] tema/gaya.css versi lama dimatikan (tampilan v1.1 memakai inti/dasar.css). Salin tema/gaya.css baru dari template lalu pindahkan ubahan Anda. Tetap pakai gaya lama: <html data-gaya-lama="pakai">.',
      );
    }
    for (const l of document.querySelectorAll('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]')) {
      l.remove();
    }
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `${akar}inti/dasar.css`;
    if (temaLama && !temaLama.disabled) temaLama.before(l);
    else document.head.appendChild(l);
  })();

  const halaman = document.body.dataset.halaman || 'tak-ada';
  const berkas = [
    'inti/teks-bawaan.js',
    'tema/teks.js',
    'inti/ikon-bawaan.js',
    'tema/ikon.js',
    'tema/tema.js',
    'inti/versi.js',
    'inti/konfigurasi.js',
    'inti/format.js',
    'inti/galat.js',
    'inti/markdown.js',
    'inti/katalog.js',
    'inti/app.js',
    'inti/komponen.js',
    'inti/bayar.js',
    'inti/layanan.js',
    'inti/chat.js',
    `inti/halaman/${halaman}.js`,
  ];
  for (const b of berkas) {
    tambahSkrip(akar + b, { berurutan: true }).catch((e) => console.error(e));
  }
})();
