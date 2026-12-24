/* INTI — jangan diedit. Alur pembayaran: buat pesanan → tagihan QRIS → tunggu lunas → segarkan saldo. */
(() => {
  /**
   * Buat pesanan. Harga TIDAK pernah dihitung di sini: server yang menentukan.
   * @param {object} toko klien SDK
   * @param {{ package?: string, amount?: number, coupon?: string }} pilihan
   */
  async function buat(toko, pilihan) {
    const masukan = {};
    if (pilihan.package) masukan.package = pilihan.package;
    else masukan.amount = Number(pilihan.amount);
    if (pilihan.coupon) masukan.coupon = pilihan.coupon;
    return toko.orders.create(masukan);
  }

  /**
   * Pantau tagihan sampai statusnya bukan "pending" (lunas/kedaluwarsa/batal).
   * onUpdate dipanggil tiap status diperiksa. Batal lewat AbortSignal.
   */
  async function pantau(toko, pesanan, { onUpdate, signal } = {}) {
    // Tunggu sampai lewat masa berlaku tagihan (+2 menit), minimal 5 menit.
    const sisa = pesanan.expires_at ? new Date(pesanan.expires_at).getTime() - Date.now() : 0;
    const batas = Math.max(5 * 60_000, sisa + 2 * 60_000);
    const akhir = await toko.orders.waitForPayment(pesanan.id, {
      intervalMs: 4000,
      timeoutMs: batas,
      signal,
      onUpdate,
    });
    let pelanggan = null;
    if (akhir.status === 'paid') {
      window.Konfigurasi?.lacak('beli', { id: akhir.id, nilai: akhir.total });
      try {
        pelanggan = await toko.me.get(); // saldo terbaru
      } catch {
        // abaikan: saldo akan terlihat saat halaman dasbor dibuka
      }
    }
    return { pesanan: akhir, pelanggan };
  }

  /** Unduh gambar QR (data URI atau URL) sebagai berkas. */
  async function simpanQr(src, nama) {
    try {
      const r = await fetch(src);
      const blob = await r.blob();
      const ext = blob.type.includes('svg') ? 'svg' : 'png';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${nama}.${ext}`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      window.open(src, '_blank', 'noopener');
    }
  }

  window.Bayar = { buat, pantau, simpanQr };
})();
