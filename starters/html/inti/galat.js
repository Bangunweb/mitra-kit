/* INTI — jangan diedit. Mengubah galat SDK (TokoError) menjadi teks ramah untuk pelanggan. */
(() => {
  /**
   * Pesan dari server sudah bahasa Indonesia dan aman ditampilkan; di sini hanya cadangan
   * untuk galat jaringan dan galat yang tidak membawa pesan.
   */
  const CADANGAN = {
    network_error: 'Tidak bisa terhubung. Periksa koneksi internet lalu coba lagi.',
    timeout: 'Server terlalu lama menjawab. Coba lagi sebentar lagi.',
    rate_limited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
    internal: 'Terjadi gangguan. Coba lagi sebentar lagi.',
  };

  function pesan(e) {
    if (!e) return CADANGAN.internal;
    if (e.name === 'AbortError') return '';
    if (e.code === 'rate_limited' && e.retryAfter) {
      const menit = Math.ceil(e.retryAfter / 60);
      return e.retryAfter < 90
        ? `Terlalu banyak percobaan. Coba lagi dalam ${e.retryAfter} detik.`
        : `Terlalu banyak percobaan. Coba lagi dalam ${menit} menit.`;
    }
    if (typeof e.message === 'string' && e.message && e.code) return e.message;
    return CADANGAN[e.code] || CADANGAN.internal;
  }

  /** Galat per isian (422) → { email: '...', password: '...' }. */
  function perIsian(e) {
    return (e && typeof e.fields === 'object' && e.fields) || {};
  }

  window.Galat = { pesan, perIsian };
})();
