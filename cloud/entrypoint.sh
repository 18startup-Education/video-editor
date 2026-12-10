#!/usr/bin/env bash
# Starts the Video Editor bridge inside the container.
# The code is in the image (/editing); footage, renders, assets and models are on the /data volume.
set -euo pipefail

echo "Video Editor image: ${EDITOR_VERSION:-dev}"

# 1. The data folders (first start on an empty volume).
for d in projects public assets models inbox; do
  mkdir -p "/data/$d"
done

# 2. The speech model: downloaded once into /data/models (about 550 MB).
MODEL=/data/models/ggml-large-v3-turbo-q5_0.bin
MODEL_URL="${WHISPER_MODEL_URL:-https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin}"
if [ ! -s "$MODEL" ]; then
  echo "Downloading the speech model (first start only)..."
  if curl -fL --retry 3 -o "$MODEL.part" "$MODEL_URL"; then
    mv "$MODEL.part" "$MODEL"
  else
    rm -f "$MODEL.part"
    echo "WARNING: the speech model could not be downloaded. Transcription is off until it is in $MODEL."
  fi
fi

# 3. Skills: the ones in git are the source of truth. Each start copies them over the
#    installed copies (other skills in ~/.claude/skills are left alone). A skill changed
#    from the editor's chat on the server is overwritten here, so commit skill changes to git.
mkdir -p /root/.claude/skills
for s in /editing/skills/*/; do
  name="$(basename "$s")"
  rm -rf "/root/.claude/skills/$name"
  cp -a "$s" "/root/.claude/skills/$name"
done

# 4. Assets: warn (don't stop) when the brand files are missing, so renders failing is not a mystery.
if [ -z "$(ls -A /data/assets 2>/dev/null)" ]; then
  echo "WARNING: /data/assets is empty. Run sync/assets-pull.sh on the server (brand, music, sfx, fonts)."
fi

# 5. Show the graphics card once, so the logs make it obvious when the GPU is missing.
if command -v nvidia-smi >/dev/null 2>&1; then
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader || true
else
  echo "WARNING: no NVIDIA GPU visible in the container. Check the NVIDIA driver and container toolkit on the server."
fi

cd /editing
exec node /editing/editor-bridge/server.mjs
