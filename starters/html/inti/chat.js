/*
 * INTI — jangan diedit. Chat AI dari browser memakai kunci API khusus "Chat website":
 * kunci lama bernama sama dicabut, kunci baru dibuat dan disimpan di localStorage per pelanggan.
 */
(() => {
  function kunciSimpan(toko, pelangganId) {
    return `toko-chat:${toko.apiUrl}:${pelangganId}`;
  }

  function baca(k) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      return v && typeof v.secret === 'string' && typeof v.id === 'number' ? v : null;
    } catch {
      return null;
    }
  }

  /** Pastikan ada kunci chat yang masih hidup → string kunci rahasia. */
  async function siapkanKunci(toko, pelangganId, namaKunci) {
    const k = kunciSimpan(toko, pelangganId);
    const daftar = await toko.keys.list();
    const tersimpan = baca(k);
    if (tersimpan && daftar.some((x) => x.id === tersimpan.id)) return tersimpan.secret;
    // Cabut kunci chat lama (yang secret-nya sudah tidak kita punya).
    for (const x of daftar) {
      if (x.name === namaKunci) {
        try {
          await toko.keys.revoke(x.id);
        } catch {
          // sudah dicabut di tempat lain: abaikan
        }
      }
    }
    const baru = await toko.keys.create({ name: namaKunci });
    localStorage.setItem(k, JSON.stringify({ id: baru.id, secret: baru.secret }));
    return baru.secret;
  }

  function lupakanKunci(toko, pelangganId) {
    localStorage.removeItem(kunciSimpan(toko, pelangganId));
  }

  /**
   * Cabut kunci chat tersimpan di server. Dipanggil SEBELUM keluar (masih perlu sesi).
   * Galat diabaikan; ditunggu paling lama 4 detik agar tombol Keluar tidak macet.
   */
  async function cabutKunci(toko, pelangganId) {
    const tersimpan = baca(kunciSimpan(toko, pelangganId));
    if (!tersimpan) return;
    await Promise.race([
      toko.keys.revoke(tersimpan.id).catch(() => undefined),
      new Promise((selesai) => setTimeout(selesai, 4000)),
    ]);
  }

  /** Hapus kunci, riwayat, dan pilihan model chat semua pelanggan toko ini dari perangkat (saat tidak ada sesi). */
  function hapusJejak(toko) {
    try {
      const awalan = ['toko-chat:', 'toko-chat-log:', 'toko-chat-model:'].map((a) => `${a}${toko.apiUrl}:`);
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && awalan.some((a) => k.startsWith(a))) localStorage.removeItem(k);
      }
    } catch {
      // storage diblokir: tidak ada yang tersimpan
    }
  }

  /**
   * Kirim percakapan dan alirkan jawaban. onPotongan(teksSejauhIni) dipanggil tiap potongan datang.
   * Mengembalikan teks lengkap. Galat dilempar sebagai TokoError (mis. insufficient_balance).
   */
  async function kirim(toko, { apiKey, model, messages, signal, onPotongan }) {
    let teks = '';
    for await (const potongan of toko.ai.chatStream({ apiKey, model, messages, signal })) {
      teks += potongan;
      onPotongan?.(teks);
    }
    return teks;
  }

  window.Chat = { siapkanKunci, lupakanKunci, cabutKunci, hapusJejak, kirim };
})();
