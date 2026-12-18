/**
 * Titik masuk bin `create-bangunweb-toko`. Hanya mengecek versi Node lalu memuat cli.ts secara dinamis: impor statis
 * @clack/prompts di Node lama gagal SEBELUM kode apa pun berjalan (SyntaxError styleText), jadi pesan ramah tidak muncul.
 * Berkas ini sengaja tanpa dependensi.
 */
import { nodeCukup, pesanNodeLama } from './node';

if (nodeCukup(process.versions.node)) {
  await import('./cli');
} else {
  process.stderr.write(`\n${pesanNodeLama(process.versions.node)}\n\n`);
  process.exitCode = 1;
}
