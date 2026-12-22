#!/usr/bin/env bash
# Recupere le modele et llama.cpp : copie du depot d'abord, site d'origine sinon. Verifie les empreintes.
set -uo pipefail
D=${1:-/tmp/modele}; mkdir -p "$D/llama"; cd "$D"
COPIE="https://github.com/$GITHUB_REPOSITORY/releases/download/modele-1"
SHA_M=e08a5098918c6615e1a84fbe714637237bfdc832e17761bdde4bb65878eb17c9
SHA_L=6d45bc2528480e48b12708ca6432321987ffa984f7dbecbe53376ee93987e715
prendre() { curl -sSfL --retry 3 "$@"; }
bon() { echo "$1  $2" | sha256sum -c --status; }
{ ( for p in aa ab ac; do prendre "$COPIE/modele.gguf.$p" || exit 1; done > m.gguf ) && bon $SHA_M m.gguf && echo "Modele : copie du depot"; } ||
{ prendre -o m.gguf https://huggingface.co/tencent/Hy-MT3-7B-GGUF/resolve/main/Hy-MT3-7B-Q4_K_M.gguf && bon $SHA_M m.gguf && echo "Modele : site d'origine"; } || rm -f m.gguf
{ prendre -o l.tgz "$COPIE/llama.tar.gz" && bon $SHA_L l.tgz; } ||
{ prendre -o l.tgz https://github.com/ggml-org/llama.cpp/releases/download/b13603/llama-b13603-bin-ubuntu-x64.tar.gz && bon $SHA_L l.tgz; } || rm -f l.tgz
[ -f l.tgz ] && tar xzf l.tgz -C llama
S=$(find "$D/llama" -name llama-server -type f | head -1)
if [ -f m.gguf ] && [ -n "$S" ]; then { echo "LLAMA=$S"; echo "MODELE=$D/m.gguf"; } >> "$GITHUB_ENV"; else echo "Modele indisponible : petit moteur"; fi
exit 0
