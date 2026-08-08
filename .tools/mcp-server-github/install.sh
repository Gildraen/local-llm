#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TOOL_DIR="$ROOT_DIR/.tools/mcp-server-github"

# renovate: datasource=github-releases depName=github/github-mcp-server versioning=semver
GITHUB_MCP_SERVER_VERSION="1.8.0"

BIN_DIR="$TOOL_DIR/bin"
BIN_PATH="$BIN_DIR/github-mcp-server"

current_version=""
if [[ -x "$BIN_PATH" ]]; then
	current_version="$($BIN_PATH --version 2>/dev/null | awk '/^Version:/ {print $2}' | sed 's/^v//')"
fi

if [[ "$current_version" == "$GITHUB_MCP_SERVER_VERSION" ]]; then
	exit 0
fi

os="$(uname -s)"
arch="$(uname -m)"

case "$os" in
	Linux)
		github_os="Linux"
		;;
	Darwin)
		github_os="Darwin"
		;;
	*)
		echo "Unsupported OS: $os" >&2
		exit 1
		;;
esac

case "$arch" in
	x86_64|amd64)
		github_arch="x86_64"
		;;
	aarch64|arm64)
		github_arch="arm64"
		;;
	*)
		echo "Unsupported architecture: $arch" >&2
		exit 1
		;;
esac

asset="github-mcp-server_${github_os}_${github_arch}.tar.gz"
checksums="github-mcp-server_${GITHUB_MCP_SERVER_VERSION}_checksums.txt"
base_url="https://github.com/github/github-mcp-server/releases/download/v${GITHUB_MCP_SERVER_VERSION}"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

mkdir -p "$BIN_DIR"

curl -fsSL -o "$tmp_dir/$asset" "$base_url/$asset"
curl -fsSL -o "$tmp_dir/$checksums" "$base_url/$checksums"

(
	cd "$tmp_dir"
	grep "  $asset$" "$checksums" | sha256sum -c -
)

tar -xzf "$tmp_dir/$asset" -C "$tmp_dir"
install -m 0755 "$tmp_dir/github-mcp-server" "$BIN_PATH"