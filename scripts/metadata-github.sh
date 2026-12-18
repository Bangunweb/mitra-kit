#!/usr/bin/env bash
# Pemelihara (sekali saat rilis pertama, ulangi bila teks berubah): deskripsi, topik, homepage, dan setelan template
# ketiga repo GitHub. Butuh `gh auth login` dengan hak admin org Bangunweb. Gambar social preview TIDAK bisa diatur
# lewat API: unggah manual gambar 1280x640 (mis. potongan docs/public/gambar/contoh-beranda-pc.png) di Settings → General → Social preview tiap repo.
# Pakai: bash scripts/metadata-github.sh            (cetak perintah saja)
#        bash scripts/metadata-github.sh --jalankan (benar-benar mengubah repo)
set -euo pipefail
ORG=Bangunweb
DOCS=https://bangunweb.github.io/mitra-kit/
TOPIK_UMUM=(indonesia qris ai-gateway storefront headless-commerce sdk template openai-compatible ecommerce)

jalan() {
  if [ "${1:-}" = "--jalankan" ]; then shift; "$@"; else shift; printf '%q ' "$@"; echo; fi
}
mode="${1:-}"

tunjuk() {
  local repo=$1 desk=$2; shift 2
  local topik=("${TOPIK_UMUM[@]}" "$@")
  local args=()
  for t in "${topik[@]}"; do args+=(--add-topic "$t"); done
  jalan "$mode" gh repo edit "$ORG/$repo" --description "$desk" --homepage "$DOCS" "${args[@]}"
}

tunjuk mitra-kit "SDK, CLI, dan starter website toko AI (QRIS, saldo, chat AI) untuk mitra BangunWeb. AI store SDK + starters for Indonesia." \
  typescript nextjs cli monorepo
tunjuk toko-next "Template Next.js website toko AI: harga, isi saldo QRIS, kunci API, chat AI. Next.js AI store template." \
  nextjs react vercel
tunjuk toko-html "Template HTML tanpa build untuk website toko AI: unggah ke hosting mana pun. No-build HTML AI store template." \
  html no-build github-pages
# Repo template harus ditandai "Template repository" agar tombol "Use this template" muncul.
jalan "$mode" gh api -X PATCH "repos/$ORG/toko-next" -F is_template=true
jalan "$mode" gh api -X PATCH "repos/$ORG/toko-html" -F is_template=true
