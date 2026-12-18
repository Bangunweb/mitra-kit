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

  window.Chat = { siapkanKunci, lupakanKunci, kirim };
})();
