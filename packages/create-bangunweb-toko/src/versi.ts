// Diisi tsup/vitest dari package.json.
declare const __CLI_VERSION__: string | undefined;

export const VERSI: string = typeof __CLI_VERSION__ === 'string' ? __CLI_VERSION__ : '0.0.0-dev';
