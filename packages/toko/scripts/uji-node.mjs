// Uji SDK hasil build (dist/) di versi Node tertentu, dipakai CI: `node scripts/uji-node.mjs`.
// Node >= 20: mode contoh jalan (ESM + CJS). Node < 20: galat TokoError not_supported yang jelas, bukan TypeError mentah.
import { createRequire } from 'node:module';

const utama = Number(process.versions.node.split('.')[0]);
const esm = await import('../dist/index.mjs');
const cjs = createRequire(import.meta.url)('../dist/index.cjs');
console.info = () => {};

for (const [nama, sdk] of [
  ['esm', esm],
  ['cjs', cjs],
]) {
  const contoh = sdk.createToko({ storage: 'memory' });
  const rahasia = sdk.createToko({
    apiUrl: 'https://contoh.bangunweb.com/toko/v1',
    secretKey: 'sk_live_uji',
    clientIp: '203.0.113.5',
    fetch: () => {
      throw new Error('fetch tidak boleh terpanggil');
    },
  });
  if (utama >= 20) {
    const s = await contoh.store.get();
    if (!s?.name) throw new Error(`${nama}: mode contoh tidak mengembalikan toko`);
  } else {
    for (const [label, jalan] of [
      ['store.get contoh', () => contoh.store.get()],
      ['orders.create', () => rahasia.orders.create({ package: 'bibit' })],
    ]) {
      let galat;
      try {
        await jalan();
      } catch (e) {
        galat = e;
      }
      if (!sdk.isTokoError(galat) || galat.code !== 'not_supported') {
        throw new Error(`${nama} ${label}: harus TokoError not_supported, dapat ${galat}`);
      }
    }
  }
  console.log(`Node ${process.versions.node} ${nama} OK`);
}
