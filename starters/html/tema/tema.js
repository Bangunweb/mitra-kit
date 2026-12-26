/*
 * PENGATURAN WEBSITE (MILIK ANDA — tidak disentuh pembaruan otomatis).
 * Semua boleh dikosongkan: yang kosong mengikuti panel mitra. Penjelasan lengkap tiap isian:
 * lihat dokumentasi "Semua pengaturan". Teks halaman ada di tema/teks.js, warna dan jarak di tema/gaya.css.
 */
window.TOKO_TEMA = {
  // Isi hanya bila ingin berbeda dari panel. logo: nama berkas di folder ini (mis. 'logo.png') atau alamat https://
  merek: { nama: '', tagline: '', deskripsi: '', logo: '', warna: '' },

  // mode: 'otomatis' (ikut HP pengunjung), 'terang', atau 'gelap'. sudut: 0 sampai 32.
  tampilan: { mode: 'otomatis', sudut: null, huruf: '', lebar: null },

  // sembunyikan: 'model', 'harga', 'layanan', 'panduan', 'kalkulator', 'faq'
  // tambah: { teks: 'Blog', alamat: 'https://blog.tokosaya.com' }
  menu: { sembunyikan: [], tambah: [] },

  // Bagian beranda, dari atas ke bawah. Hapus satu kata untuk menyembunyikan bagian itu.
  // spanduk: gambar promo di atas beranda, 3:1 (mis. 1500x500). Taruh berkasnya di folder website, contoh:
  // { gambar: 'promo.jpg', alamat: 'harga/', keterangan: 'Diskon akhir tahun', mulai: '2026-12-25', sampai: '2026-12-31' }
  beranda: { spanduk: [], urutan: ['penyedia', 'etalase', 'developer', 'paket', 'kalkulator', 'faq'] },

  // promosi_panel = banner, popup, dan bonus yang Anda atur di panel mitra.
  // false = disembunyikan. Fitur yang mati di panel tidak bisa dinyalakan dari sini.
  fitur: {
    masuk_google: true,
    chat: true,
    media: true,
    layanan: true,
    nominal_bebas: true,
    undangan: true,
    promosi_panel: true,
  },

  // Baris di paling atas. Tanggal: '2026-12-31'. Kosongkan teks = tidak tampil.
  pengumuman: { teks: '', tombol: '', alamat: '', mulai: '', sampai: '', bisa_ditutup: true },

  // Nomor WhatsApp ('0812…') dan nama akun tanpa @.
  kontak: {
    email: '',
    whatsapp: '',
    telegram: '',
    instagram: '',
    tiktok: '',
    facebook: '',
    youtube: '',
    x: '',
    threads: '',
    discord: '',
  },
  tombol_whatsapp: { nyala: false, pesan: 'Halo, saya mau tanya.' },
  kaki: { catatan: '' },

  // Tombol nominal di halaman isi saldo, misalnya [10000, 25000, 50000].
  isi_saldo: { nominal_cepat: [] },

  // model: ID model bawaan di Chat AI. arahan: instruksi untuk AI, misalnya 'Jawab singkat dalam bahasa Indonesia.'
  chat: { model: '', arahan: '' },

  // Pendaftaran dan pembelian lunas ikut dilaporkan (tanpa data pribadi).
  analitik: { ga4: '', gtm: '', meta_pixel: '', tiktok_pixel: '' },

  // Alamat unduh aplikasi Anda (lihat dokumentasi "Aplikasi Android & desktop"). Kosong = tidak tampil.
  aplikasi: { android: '', windows: '', mac: '', linux: '' },

  // true = halaman Layanan ada di situs ini. false = menu Layanan membuka alamat toko.
  layanan: true,
  // true = halaman Hadiah (event, check-in, tukar kode) tampil bila menu Event dipakai di panel.
  hadiah: true,

  // Untuk pengembang: dipanggil sesudah halaman digambar. ctx.store = data toko, ctx.toko = SDK, ctx.h = pembuat elemen.
  sesudahRender(_halaman, _ctx) {},
};
