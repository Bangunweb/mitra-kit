// Diisi tsup (`define`) dan vitest saat build/tes dari `package.json`.
declare const __TOKO_VERSION__: string | undefined;

/** Versi SDK `@bangunweb/toko`. */
export const VERSION: string = typeof __TOKO_VERSION__ === 'string' ? __TOKO_VERSION__ : '0.0.0-dev';
