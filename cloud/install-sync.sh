#!/usr/bin/env bash
# Installs the Google Drive sync schedule (run as root, after "rclone config" made the "gdrive" remote).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"

rclone lsd gdrive: >/dev/null 2>&1 || { echo 'Connect Google Drive first: rclone config (name the remote "gdrive").'; exit 1; }
rclone mkdir gdrive:Editing/raw
rclone mkdir gdrive:Editing/exports
rclone mkdir gdrive:Editing/backup
rclone mkdir gdrive:Editing/archive

chmod +x "$HERE"/sync/*.sh
cat > /etc/cron.d/video-editor <<EOF
# Video Editor <-> Google Drive
*/10 * * * * root $HERE/sync/drive-pull.sh    >> /var/log/video-editor/pull.log 2>&1
*/15 * * * * root $HERE/sync/drive-push.sh    >> /var/log/video-editor/push.log 2>&1
30 3 * * *   root $HERE/sync/drive-archive.sh >> /var/log/video-editor/archive.log 2>&1
EOF
chmod 644 /etc/cron.d/video-editor
mkdir -p /var/log/video-editor
cat > /etc/logrotate.d/video-editor <<'EOF'
/var/log/video-editor/*.log { weekly rotate 8 compress missingok notifempty }
EOF
echo "Drive sync installed: footage every 10 min, exports every 15 min, archive nightly at 03:30."
