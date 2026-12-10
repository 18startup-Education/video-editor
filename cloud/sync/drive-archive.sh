#!/usr/bin/env bash
# Frees the server disk: a project untouched for ARCHIVE_DAYS (default 14) is copied whole to
# Drive Editing/archive/<project>/, checked, and only then removed from the server.
# Its Drive raw folder moves into the archive too, so it is not pulled back in.
# Runs nightly (cron). Set ARCHIVE_DAYS=0 to switch archiving off.
set -euo pipefail
REMOTE="${REMOTE:-gdrive}"
PROJECTS=/srv/editor-data/projects
DAYS="${ARCHIVE_DAYS:-14}"
[ "$DAYS" -gt 0 ] || exit 0

exec 9>/tmp/drive-archive.lock
flock -n 9 || exit 0
mkdir -p "$PROJECTS/.archived"

for dir in "$PROJECTS"/*/; do
  dir="${dir%/}"
  name="$(basename "$dir")"
  [ "$name" = ".archived" ] && continue
  [ -L "$dir" ] && continue   # a linked folder: leave it alone
  # Any file changed within DAYS days -> still in use.
  if [ -n "$(find "$dir" -type f -mtime "-$DAYS" -print -quit)" ]; then continue; fi

  echo "Archiving $name"
  rclone copy "$dir" "$REMOTE:Editing/archive/$name" --transfers 4 --log-level NOTICE
  # Only delete locally when every file is on Drive with the same size and checksum.
  if rclone check "$dir" "$REMOTE:Editing/archive/$name" --one-way --log-level ERROR; then
    rclone moveto "$REMOTE:Editing/raw/$name" "$REMOTE:Editing/archive/$name/raw-original" 2>/dev/null || true
    touch "$PROJECTS/.archived/$name"
    rm -rf -- "$dir"
    echo "Archived and removed from the server: $name"
  else
    echo "NOT removed (Drive copy did not match): $name"
  fi
done
