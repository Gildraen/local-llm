#!/bin/bash
set -euo pipefail

# renovate: datasource=github-releases depName=ollama/ollama versioning=semver
OLLAMA_VERSION="0.32.5"

current_version=""
if command -v ollama >/dev/null 2>&1; then
  current_version="$(ollama --version 2>/dev/null | awk '{print $4}')"
fi

if [[ "$current_version" == "$OLLAMA_VERSION" ]]; then
  exit 0
fi

arch="$(uname -m)"
case "$arch" in
  x86_64|amd64)
    ollama_arch="amd64"
    ;;
  aarch64|arm64)
    ollama_arch="arm64"
    ;;
  *)
    echo "Unsupported architecture: $arch" >&2
    exit 1
    ;;
esac

asset="ollama-linux-${ollama_arch}.tar.zst"
base_url="https://github.com/ollama/ollama/releases/download/v${OLLAMA_VERSION}"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

curl -fsSL -o "$tmp_dir/$asset" "$base_url/$asset"
curl -fsSL -o "$tmp_dir/sha256sum.txt" "$base_url/sha256sum.txt"

(
  cd "$tmp_dir"
  grep " ./$asset$" sha256sum.txt | sha256sum -c -
)

sudo tar --zstd -x -f "$tmp_dir/$asset" -C /usr/local