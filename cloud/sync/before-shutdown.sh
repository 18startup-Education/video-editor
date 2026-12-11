#!/usr/bin/env bash
# Run before you stop the GPU instance:
#   ssh root@SERVER_IP "bash /srv/video-editor/sync/before-shutdown.sh"
# Copies EVERY project's finished videos and edit files to Google Drive right now
# (no 2-minute wait), then says when it is safe to stop. The instance disk has no
# backups, so Drive must hold everything that matters.
set -euo pipefail
REMOTE="${REMOTE:-gdrive}"
PROJECTS=/srv/editor-data/projects

# Wait for a scheduled copy that is already running, then copy everything.
exec 9>/tmp/drive-push.lock
flock 9

failed=0
for dir in "$PROJECTS"/*/; do
  [ -d "$dir" ] || continue
  name="$(basename "$dir")"
  [ "$name" = ".archived" ] && continue
  echo "Saving $name ..."
  if [ -d "$dir/out" ]; then
    rclone copy "$dir/out" "$REMOTE:Editing/exports/$name" --log-level NOTICE || failed=1
  fi
  if [ -d "$dir/work" ]; then
    rclone copy "$dir/work" "$REMOTE:Editing/backup/$name/work" --max-size 200M --log-level NOTICE || failed=1
  fi
done

if [ "$failed" = 0 ]; then
  echo
  echo "All saved to Google Drive. Safe to stop the instance."
else
  echo
  echo "Some copies FAILED (see above). Do not stop yet: fix the error or run this again."
  exit 1
fi
