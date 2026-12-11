#!/usr/bin/env bash
# Server -> Google Drive: finished videos and a backup of each project's edit files.
#   out/   -> Drive Editing/exports/<project>/
#   work/  -> Drive Editing/backup/<project>/work/   (edit settings, captions, storyboards: small)
# Copy only: never deletes on Drive. Runs every 15 minutes (cron).
set -euo pipefail
REMOTE="${REMOTE:-gdrive}"
PROJECTS=/srv/editor-data/projects

exec 9>/tmp/drive-push.lock
flock -n 9 || exit 0

for dir in "$PROJECTS"/*/; do
  [ -d "$dir" ] || continue
  name="$(basename "$dir")"
  [ "$name" = ".archived" ] && continue
  if [ -d "$dir/out" ] && [ -n "$(ls -A "$dir/out" 2>/dev/null)" ]; then
    # Skip files still being written (changed in the last 2 minutes).
    rclone copy "$dir/out" "$REMOTE:Editing/exports/$name" --min-age 2m --log-level NOTICE
  fi
  if [ -d "$dir/work" ]; then
    rclone copy "$dir/work" "$REMOTE:Editing/backup/$name/work" --min-age 2m --max-size 200M --log-level NOTICE
  fi
done
