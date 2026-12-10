#!/usr/bin/env bash
# One-time set-up of the GPU server (Ubuntu 22.04 / 24.04). Run as root:
#   bash server-setup.sh
# Safe to run again: each step skips what is already done.
set -euo pipefail

say() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }

[ "$(id -u)" = 0 ] || { echo "Run as root (sudo bash server-setup.sh)."; exit 1; }

say "1/7 System updates"
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg ufw unattended-upgrades fuse3 cron

say "2/7 NVIDIA driver (RTX 4090)"
if nvidia-smi >/dev/null 2>&1; then
  nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader
else
  apt-get install -y ubuntu-drivers-common
  ubuntu-drivers install
  echo
  echo "The NVIDIA driver was installed. REBOOT now (reboot), then run this script again."
  exit 0
fi

say "3/7 Docker"
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

say "4/7 NVIDIA container toolkit (lets Docker use the GPU)"
if ! command -v nvidia-ctk >/dev/null 2>&1; then
  curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
  curl -fsSL https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list \
    | sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' \
    > /etc/apt/sources.list.d/nvidia-container-toolkit.list
  apt-get update -y
  apt-get install -y nvidia-container-toolkit
  nvidia-ctk runtime configure --runtime=docker
  systemctl restart docker
fi
echo "GPU test inside Docker:"
docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi --query-gpu=name --format=csv,noheader

say "5/7 Firewall: only SSH, HTTP and HTTPS"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
# Docker publishes ports around ufw; only Caddy publishes any (80/443), the editor publishes none.

say "6/7 rclone (Google Drive)"
if ! command -v rclone >/dev/null 2>&1; then
  curl -fsSL https://rclone.org/install.sh | bash
fi

say "7/7 Folders"
# /srv/video-editor  = git checkout of the repo (compose files, sync scripts)
# /srv/editor-data   = the container's /data: projects, public, assets, models, inbox (one disk: hard links)
# /srv/editor-home   = Claude Code sign-in, app settings, Caddy certificates
mkdir -p /srv/editor-data/{projects,public,assets,models,inbox} \
         /srv/editor-home/{claude,config,caddy-data,caddy-config} \
         /var/log/video-editor
dpkg-reconfigure -f noninteractive unattended-upgrades || true

cat <<'EOF'

Done. Next (see cloud/README.md):
  1. Get the code:       git clone https://github.com/18startup-Education/video-editor.git /srv/video-editor
  2. Connect Drive:      rclone config   (name the remote "gdrive")
                         bash /srv/video-editor/cloud/install-sync.sh
                         bash /srv/video-editor/cloud/sync/assets-pull.sh
  3. Settings:           cd /srv/video-editor/cloud && cp .env.example .env && nano .env
  4. Start:              docker login ghcr.io   (GitHub user + a token with read:packages)
                         docker compose pull && docker compose up -d

Security tip: log in with an SSH key, then turn off password logins
(PasswordAuthentication no in /etc/ssh/sshd_config). Do it only after the key works.
EOF
