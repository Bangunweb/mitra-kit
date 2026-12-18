/*
 * INTI — jangan diedit. Markdown aman untuk jawaban AI:
 * semua teks di-escape DULU, baru pola markdown sederhana diubah menjadi tag.
 * Didukung: blok kode ```, kode `x`, **tebal**, *miring*, judul #, daftar - / 1., tautan [teks](http/https).
 */
(() => {
  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sebaris(s) {
    // s sudah di-escape. Kode sebaris disimpan dulu agar isinya tidak diproses.
    const kode = [];
    let t = s.replace(/`([^`\n]+)`/g, (_, k) => {
      kode.push(k);
      return `\uE000${kode.length - 1}\uE000`;
    });
    t = t.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    // Tautan hanya http(s); &quot; tidak mungkin ada di URL karena sudah di-escape.
    t = t.replace(
      /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer nofollow">$1</a>',
    );
    return t.replace(/\uE000(\d+)\uE000/g, (_, i) => `<code>${kode[Number(i)]}</code>`);
  }

  function render(teks) {
    const baris = escapeHtml(String(teks || '')).split('\n');
    const keluar = [];
    let i = 0;
    while (i < baris.length) {
      const b = baris[i];
      if (/^```/.test(b)) {
        const isi = [];
        i++;
        while (i < baris.length && !/^```/.test(baris[i])) {
          isi.push(baris[i]);
          i++;
        }
        i++;
        keluar.push(`<pre><code>${isi.join('\n')}</code></pre>`);
        continue;
      }
      if (/^\s*[-*]\s+/.test(b)) {
        const li = [];
        while (i < baris.length && /^\s*[-*]\s+/.test(baris[i])) {
          li.push(`<li>${sebaris(baris[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
          i++;
        }
        keluar.push(`<ul>${li.join('')}</ul>`);
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(b)) {
        const li = [];
        while (i < baris.length && /^\s*\d+[.)]\s+/.test(baris[i])) {
          li.push(`<li>${sebaris(baris[i].replace(/^\s*\d+[.)]\s+/, ''))}</li>`);
          i++;
        }
        keluar.push(`<ol>${li.join('')}</ol>`);
        continue;
      }
      const judul = /^(#{1,4})\s+(.*)$/.exec(b);
      if (judul) {
        keluar.push(`<p><strong>${sebaris(judul[2])}</strong></p>`);
        i++;
        continue;
      }
      if (b.trim() === '') {
        i++;
        continue;
      }
      const par = [];
      while (
        i < baris.length &&
        baris[i].trim() !== '' &&
        !/^```|^\s*[-*]\s+|^\s*\d+[.)]\s+|^#{1,4}\s/.test(baris[i])
      ) {
        par.push(sebaris(baris[i]));
        i++;
      }
      keluar.push(`<p>${par.join('<br>')}</p>`);
    }
    return keluar.join('');
  }

  window.Markdown = { render, escape: escapeHtml };
})();
