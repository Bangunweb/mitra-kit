export type PengelolaPaket = 'npm' | 'pnpm' | 'yarn' | 'bun';

/** Deteksi pengelola paket dari `npm_config_user_agent` (mis. "pnpm/9.15.9 npm/? node/v22…"). */
export function deteksiPm(userAgent: string | undefined): PengelolaPaket {
  const ua = (userAgent ?? '').toLowerCase();
  if (ua.startsWith('pnpm')) return 'pnpm';
  if (ua.startsWith('yarn')) return 'yarn';
  if (ua.startsWith('bun')) return 'bun';
  return 'npm';
}

/** Perintah menjalankan skrip package.json. */
export function perintahJalan(pm: PengelolaPaket, skrip: string): string {
  if (pm === 'npm' || pm === 'bun') return `${pm} run ${skrip}`;
  return `${pm} ${skrip}`;
}
