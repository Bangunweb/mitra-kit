import { defineConfig } from 'vitepress';

// Dokumentasi Mitra Kit. Dua jalur: Pemula (tanpa koding) dan Profesional (SDK, API, webhook).
export default defineConfig({
  lang: 'id-ID',
  title: 'Mitra Kit',
  titleTemplate: ':title · BangunWeb Mitra Kit',
  description: 'Bangun website toko AI Anda sendiri yang tersambung otomatis ke akun mitra BangunWeb.',
  base: '/mitra-kit/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['README.md'],
  head: [
    ['link', { rel: 'icon', href: '/mitra-kit/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#3f3ce0' }],
    ['meta', { property: 'og:image', content: 'https://bangunweb.github.io/mitra-kit/gambar/nyata-beranda-pc.png' }],
  ],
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
            { text: 'Mode contoh', link: '/profesional/mode-contoh' },
            { text: 'Sesi & keamanan', link: '/profesional/sesi-dan-keamanan' },
          ],
        },
        {
          text: 'Fitur',
          items: [
            { text: 'Masuk dengan Google', link: '/profesional/google-login' },
            { text: 'Pembayaran QRIS', link: '/profesional/pembayaran-qris' },
            { text: 'Chat AI streaming', link: '/profesional/chat-ai-streaming' },
            { text: 'Webhook', link: '/profesional/webhook' },
            { text: 'Server-side (sk_)', link: '/profesional/server-side' },
          ],
        },
        {
          text: 'Referensi',
          items: [
            { text: 'Referensi API', link: '/profesional/api-referensi' },
            { text: 'Kode galat', link: '/profesional/galat' },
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
