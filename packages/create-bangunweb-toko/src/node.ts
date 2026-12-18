/** Versi Node.js minimum CLI: @clack/prompts memakai util.styleText (Node 20.12+). Template Next.js cukup 20.9. */
export const NODE_MINIMUM = '20.12';

/** true bila versi Node (mis. process.versions.node "20.11.1") memenuhi NODE_MINIMUM. */
export function nodeCukup(versi: string): boolean {
  const [mayor = 0, minor = 0] = versi.split('.').map(Number);
  return mayor > 20 || (mayor === 20 && minor >= 12);
}

/** Pesan galat versi Node (teks polos, dipakai juga sebelum @clack/prompts dimuat). */
export function pesanNodeLama(versi: string): string {
  return `create-bangunweb-toko butuh Node.js ${NODE_MINIMUM} atau lebih baru (terpasang: ${versi}). Unduh versi LTS di https://nodejs.org, atau pakai ZIP HTML dari panel mitra (tanpa Node.js).`;
}
