import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type HeadConfig } from 'vitepress';

const SITUS = 'https://bangunweb.github.io/mitra-kit/';
const DESKRIPSI = 'Bangun website toko AI Anda sendiri yang tersambung otomatis ke akun mitra BangunWeb.';

/** Deskripsi halaman untuk pratinjau tautan: frontmatter description, atau paragraf pertama halaman. */
function deskripsiHalaman(srcDir: string, relativePath: string, frontmatter: Record<string, unknown>): string {
  if (typeof frontmatter.description === 'string') return frontmatter.description;
  if (typeof (frontmatter.hero as { tagline?: unknown })?.tagline === 'string')
    return (frontmatter.hero as { tagline: string }).tagline;
  let teks = '';
  try {
    teks = readFileSync(join(srcDir, relativePath), 'utf8');
  } catch {
    return DESKRIPSI;
  }
  const isi = teks.replace(/^---[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, '');
  const paragraf = isi
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|:::|```|\||!\[|<|-|\d+\.|>)/.test(b));
  if (!paragraf) return DESKRIPSI;
  const bersih = paragraf
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return bersih.length > 200 ? `${bersih.slice(0, 197).replace(/\s+\S*$/, '')}…` : bersih;
}

// Dokumentasi Mitra Kit. Dua jalur: Pemula (tanpa koding) dan Profesional (SDK, API, webhook).
export default defineConfig({
  lang: 'id-ID',
  title: 'Mitra Kit',
  titleTemplate: ':title · BangunWeb Mitra Kit',
  description: DESKRIPSI,
  base: '/mitra-kit/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['README.md'],
  head: [
    ['link', { rel: 'icon', href: '/mitra-kit/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#3f3ce0' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'BangunWeb Mitra Kit' }],
    ['meta', { property: 'og:locale', content: 'id_ID' }],
    ['meta', { property: 'og:image', content: `${SITUS}gambar/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${SITUS}gambar/og.png` }],
  ],
  sitemap: { hostname: SITUS },
  // Pratinjau tautan (WA/Telegram/FB/X): judul, deskripsi, dan alamat per halaman.
  transformPageData(pageData, { siteConfig }) {
    const d = deskripsiHalaman(siteConfig.srcDir, pageData.relativePath, pageData.frontmatter);
    pageData.frontmatter.description ??= d;
    pageData.description ||= d;
  },
  transformHead({ pageData, title, description }) {
    const jalur = pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
    const h: HeadConfig[] = [
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: SITUS + jalur }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      ['link', { rel: 'canonical', href: SITUS + jalur }],
    ];
    return h;
  },
  themeConfig: {
    logo: '/favicon.svg',
    nav: [
      { text: 'Pemula', link: '/pemula/', activeMatch: '/pemula/' },
      { text: 'Profesional', link: '/profesional/mulai-cepat', activeMatch: '/profesional/' },
      { text: 'Referensi API', link: 'https://bangunweb.github.io/mitra-kit/api/', target: '_blank' },
      { text: 'Demo', link: 'https://bangunweb.github.io/mitra-kit/demo/', target: '_blank' },
      { text: 'English', link: '/en/' },
    ],
    sidebar: {
      '/pemula/': [
        {
          text: 'Mulai tanpa koding',
          items: [
            { text: 'Apa itu Website sendiri?', link: '/pemula/' },
            { text: 'Cara tercepat: unduh ZIP', link: '/pemula/cara-tercepat-zip' },
            { text: 'Deploy ke Vercel', link: '/pemula/deploy-vercel' },
            { text: 'Deploy ke Netlify', link: '/pemula/deploy-netlify' },
            { text: 'Daftarkan alamat website', link: '/pemula/daftarkan-alamat' },
            { text: 'Aktifkan Website sendiri', link: '/pemula/aktifkan-website-sendiri' },
            { text: 'Toko dengan domain sendiri', link: '/pemula/domain-sendiri' },
            { text: 'Aplikasi Android & desktop', link: '/pemula/aplikasi' },
            { text: 'Aplikasi agen AI sendiri', link: '/pemula/agen' },
            { text: 'Pembuat kunci Android', link: '/pemula/kunci-android' },
          ],
        },
        {
          text: 'Mengubah tampilan',
          items: [
            { text: 'Ganti warna, logo, teks', link: '/pemula/ganti-tampilan' },
            { text: 'Ubah pakai AI', link: '/pemula/pakai-ai' },
          ],
        },
        {
          text: 'Bantuan',
          items: [
            { text: 'Pertanyaan umum', link: '/pemula/pertanyaan-umum' },
            { text: 'Masalah umum', link: '/pemula/masalah-umum' },
          ],
        },
      ],
      '/profesional/': [
        {
          text: 'Dasar',
          items: [
            { text: 'Mulai cepat', link: '/profesional/mulai-cepat' },
            { text: 'SDK @bangunweb/toko', link: '/profesional/sdk' },
            { text: 'Semua pengaturan', link: '/profesional/pengaturan' },
            { text: 'Mode contoh', link: '/profesional/mode-contoh' },
            { text: 'Sesi & keamanan', link: '/profesional/sesi-dan-keamanan' },
          ],
        },
        {
          text: 'Fitur',
          items: [
            { text: 'Masuk dengan Google', link: '/profesional/google-login' },
            { text: 'Pembayaran QRIS', link: '/profesional/pembayaran-qris' },
            { text: 'Layanan: VPS, domain, hosting, GPU', link: '/profesional/layanan' },
            { text: 'AI Studio lewat API', link: '/profesional/studio' },
            { text: 'Hadiah token & promosi', link: '/profesional/hadiah' },
            { text: 'Chat AI streaming', link: '/profesional/chat-ai-streaming' },
            { text: 'Lagu, video & suara', link: '/profesional/media' },
            { text: 'Webhook', link: '/profesional/webhook' },
            { text: 'Server-side (sk_)', link: '/profesional/server-side' },
            { text: 'Tanpa SDK: cURL, PHP, Python', link: '/profesional/tanpa-sdk' },
            { text: 'API & MCP pemilik toko', link: '/profesional/api-pemilik-toko' },
          ],
        },
        {
          text: 'Referensi',
          items: [
            { text: 'Referensi API', link: '/profesional/api-referensi' },
            { text: 'Kode galat', link: '/profesional/galat' },
            { text: 'Tampilan v1.1', link: '/profesional/tampilan-v1-1' },
            { text: 'Pembaruan template', link: '/profesional/pembaruan-template' },
            { text: 'Versi & kompatibilitas', link: '/profesional/versi-dan-kompatibilitas' },
            { text: 'Catatan rilis', link: '/profesional/changelog' },
          ],
        },
      ],
      '/en/': [{ text: 'English', items: [{ text: 'Quick start & SDK', link: '/en/' }] }],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Bangunweb/mitra-kit' }],
    editLink: {
      pattern: 'https://github.com/Bangunweb/mitra-kit/edit/main/docs/:path',
      text: 'Perbaiki halaman ini di GitHub',
    },
    search: {
      provider: 'local',
      options: { translations: { button: { buttonText: 'Cari', buttonAriaLabel: 'Cari' } } },
    },
    outline: { label: 'Di halaman ini', level: [2, 3] },
    docFooter: { prev: 'Sebelumnya', next: 'Berikutnya' },
    lastUpdated: { text: 'Diperbarui' },
    returnToTopLabel: 'Kembali ke atas',
    sidebarMenuLabel: 'Menu',
    darkModeSwitchLabel: 'Tampilan',
    footer: { message: 'Lisensi MIT', copyright: '© 2026 BangunWeb' },
  },
});
