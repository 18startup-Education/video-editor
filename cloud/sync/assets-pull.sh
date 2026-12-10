#!/usr/bin/env bash
# Google Drive -> server: the shared editing assets (brand, music, sfx, fonts, avatar...).
#   Drive:  Editing/assets/   ->   Server: /srv/editor-data/assets/   (the container's /data/assets)
# Copy only: never deletes. Run once after setting up the server, and again whenever
# the assets on Drive change. ASSETS_REMOTE overrides the Drive folder.
set -euo pipefail
REMOTE="${REMOTE:-gdrive}"
SRC="${ASSETS_REMOTE:-$REMOTE:Editing/assets}"
DEST=/srv/editor-data/assets

exec 9>/tmp/assets-pull.lock
flock -n 9 || { echo "An assets copy is already running."; exit 0; }

mkdir -p "$DEST"
echo "Copying $SRC -> $DEST ..."
rclone copy "$SRC" "$DEST" --transfers 8 --checkers 16 --drive-chunk-size 128M --log-level NOTICE
echo "Assets are up to date."
