#!/usr/bin/env bash
# Google Drive -> server: new footage.
#   Drive:  Editing/raw/<video name>/<files>
#   Server: /srv/editor-data/projects/<video name>/raw/<files>   (shows in the Video Editor as a project)
# Copy only: never deletes anything, on Drive or on the server. Runs every 10 minutes (cron).
set -euo pipefail
REMOTE="${REMOTE:-gdrive}"
PROJECTS=/srv/editor-data/projects

exec 9>/tmp/drive-pull.lock
flock -n 9 || exit 0   # the previous run is still copying

rclone lsf "$REMOTE:Editing/raw" --dirs-only 2>/dev/null | while IFS= read -r dir; do
  name="${dir%/}"
  [ -n "$name" ] || continue
  # Archived projects are not pulled back in.
  [ -e "$PROJECTS/.archived/$name" ] && continue
  mkdir -p "$PROJECTS/$name/raw" "$PROJECTS/$name/work" "$PROJECTS/$name/out"
  rclone copy "$REMOTE:Editing/raw/$name" "$PROJECTS/$name/raw" \
    --transfers 4 --checkers 8 --drive-chunk-size 128M --log-level NOTICE
done
