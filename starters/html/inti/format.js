/* INTI — jangan diedit. Format angka, Rupiah, tanggal, dan waktu relatif (bahasa Indonesia). */
(() => {
  const rp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const angka = new Intl.NumberFormat('id-ID');
  const ringkas = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
  const tgl = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const tglJam = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const jam = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
  const relatif = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });
  const hari = new Intl.DateTimeFormat('en-CA');
  const tglJamPendek = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  /** Rupiah tanpa spasi: Rp27.500 */
  function rupiah(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
    return rp.format(Number(n)).replace(/\s/g, '');
  }

  function tanggal(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '-' : tgl.format(d);
  }

  function tanggalJam(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '-' : tglJam.format(d);
  }

  function hanyaJam(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '-' : jam.format(d);
  }

  /** Batas waktu: "20.09" bila hari ini, selain itu "19 Des, 20.09" (mis. tagihan yang berlaku sampai besok). */
  function batasWaktu(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return hari.format(d) === hari.format(new Date()) ? jam.format(d) : tglJamPendek.format(d);
  }

  /** "5 menit yang lalu", "kemarin", dst. */
  function waktuRelatif(iso) {
    if (!iso) return '-';
    const d = new Date(iso).getTime();
    if (Number.isNaN(d)) return '-';
    const detik = Math.round((d - Date.now()) / 1000);
    const satuan = [
      ['year', 31536000],
      ['month', 2592000],
      ['week', 604800],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60],
    ];
    for (const [s, n] of satuan) {
      if (Math.abs(detik) >= n) return relatif.format(Math.round(detik / n), s);
    }
    return 'baru saja';
  }

  /** Sisa waktu "mm:dd" atau "j:mm:dd". */
  function hitungMundur(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const j = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const d = total % 60;
    const dua = (x) => String(x).padStart(2, '0');
    return j > 0 ? `${j}:${dua(m)}:${dua(d)}` : `${dua(m)}:${dua(d)}`;
  }

  window.Format = {
    rupiah,
    angka: (n) => (n === null || n === undefined ? '-' : angka.format(Number(n))),
    ringkas: (n) => (n === null || n === undefined ? '-' : ringkas.format(Number(n))),
    tanggal,
    tanggalJam,
    jam: hanyaJam,
    batasWaktu,
    waktuRelatif,
    hitungMundur,
  };
})();
