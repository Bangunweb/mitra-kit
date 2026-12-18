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
  const SDK_VERSI = '1.0.0';
  const SDK_SRI = 'sha384-EhJX6MQwIEpoaVbW0Ma32iw0G6aoRmrNFiCnSMW/pjc063FBmxHbXz7UgCniFxFA';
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

  const halaman = document.body.dataset.halaman || 'tak-ada';
  const berkas = [
    'inti/teks-bawaan.js',
    'tema/teks.js',
    'tema/ikon.js',
    'tema/tema.js',
    'inti/versi.js',
    'inti/format.js',
    'inti/galat.js',
    'inti/markdown.js',
    'inti/app.js',
    'inti/komponen.js',
    'inti/bayar.js',
    'inti/chat.js',
    `inti/halaman/${halaman}.js`,
  ];
  for (const b of berkas) {
    tambahSkrip(akar + b, { berurutan: true }).catch((e) => console.error(e));
  }
})();
