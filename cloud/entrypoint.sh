#!/usr/bin/env bash
# Starts the Video Editor bridge inside the container.
set -euo pipefail

cd /editing

for d in projects assets models tools remotion editor-bridge inbox; do
  mkdir -p "/editing/$d"
done

if [ ! -f /editing/editor-bridge/server.mjs ]; then
  echo "The editing folder is not on the server yet: /editing/editor-bridge/server.mjs is missing."
  echo "Run upload-editing.ps1 on your PC first (see README.md)."
  sleep 60
  exit 1
fi

# Remotion's packages are installed for Linux on first start (your PC's node_modules are Windows-only).
if [ -f /editing/remotion/package.json ] && [ ! -f /editing/remotion/node_modules/.linux-ready ]; then
  echo "Installing Remotion packages for Linux (first start only)..."
  (cd /editing/remotion && rm -rf node_modules && npm ci --no-audit --no-fund && touch node_modules/.linux-ready)
fi

# Show the graphics card once, so the logs make it obvious when the GPU is missing.
if command -v nvidia-smi >/dev/null 2>&1; then
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader || true
else
  echo "WARNING: no NVIDIA GPU visible in the container. Check the NVIDIA driver and container toolkit on the server."
fi

exec node /editing/editor-bridge/server.mjs
