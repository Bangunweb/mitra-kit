import { chromium } from '@playwright/test';
const b = await chromium.launch(); let g = 0;
for (const [n, vp] of [['hp', { width: 390, height: 844 }], ['pc', { width: 1440, height: 900 }]]) {
  const p = await (await b.newContext({ viewport: vp })).newPage(); const e = [];
  p.on('console', (m) => m.type() === 'error' && e.push(m.text())); p.on('pageerror', (x) => e.push(x.message));
  await p.goto('http://localhost:3418/model', { waitUntil: 'networkidle' });
  for (const k of ['Musik', 'Suara', 'Video']) {
    await p.locator('.filter button', { hasText: new RegExp(`^${k}$`) }).click(); await p.waitForTimeout(200);
    const r = await p.locator('table.tabel tbody tr').allInnerTexts();
    if (!(r.length && r.every((x) => x.includes(k) && /Rp[\d.]+\s*per /.test(x)))) e.push(`${k}: ${r.join(' / ')}`);
    await p.screenshot({ path: `/tmp/mk104-uji/foto/next-${n}-${k.toLowerCase()}.png`, fullPage: true });
  }
  const sub = await p.locator('.judul-halaman p').innerText();
  if (!/per pemakaian/.test(sub)) e.push('sub');
  console.log(e.length ? 'GAGAL' : 'LULUS', n, e.join(' | ')); g += e.length;
}
await b.close(); process.exit(g ? 1 : 0);
