#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOOLS_DIR="$ROOT_DIR/.tools"

for tool_dir in "$TOOLS_DIR"/*; do
  install_script="$tool_dir/install.sh"

  if [ -d "$tool_dir" ] && [ -f "$install_script" ]; then
    bash "$install_script"
  fi
done
