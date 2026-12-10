# Video Editor - cloud image for a GPU server (NVIDIA RTX 4090, also RTX 30xx).
#
# Built from the repo root (GitHub Actions, or on the server):
#   docker build -f cloud/Dockerfile -t video-editor .
#
# The image holds the programs AND the code (tools, editor-bridge, remotion, skills, styles).
# Everything that changes while editing lives on one volume mounted at /data:
#   /data/projects  footage, edit files, renders     /data/assets  brand, music, sfx, fonts
#   /data/public    Remotion's staging folder        /data/models  whisper model
#   /data/inbox
# /editing/<those names> are symlinks into /data. One volume, so render.py's hard links work.

# ---------- 1. whisper.cpp built for the graphics card ----------
FROM nvidia/cuda:12.4.1-devel-ubuntu22.04 AS whisper
ARG WHISPER_VERSION=v1.7.4
# RTX 4090 = Ada (compute 8.9); 8.6 too, so an RTX 30xx server also works.
ARG CUDA_ARCH="86;89"
RUN apt-get update && apt-get install -y --no-install-recommends git cmake build-essential ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN git clone --depth 1 --branch ${WHISPER_VERSION} https://github.com/ggml-org/whisper.cpp /src \
 && cmake -S /src -B /src/build -DGGML_CUDA=1 -DCMAKE_CUDA_ARCHITECTURES=${CUDA_ARCH} -DBUILD_SHARED_LIBS=OFF -DCMAKE_BUILD_TYPE=Release \
 && cmake --build /src/build -j"$(nproc)" --target whisper-cli \
 && cp /src/build/bin/whisper-cli /usr/local/bin/whisper-cli

# ---------- 2. programs (changes rarely, so these layers stay cached) ----------
FROM nvidia/cuda:12.4.1-runtime-ubuntu22.04 AS base
ENV DEBIAN_FRONTEND=noninteractive \
    NVIDIA_VISIBLE_DEVICES=all \
    # compute = whisper, video = NVENC encoding in ffmpeg, utility = nvidia-smi
    NVIDIA_DRIVER_CAPABILITIES=compute,video,utility \
    EDITOR_ROOT=/editing \
    EDITOR_MODE=cloud \
    EDITOR_PORT=4317 \
    WHISPER_CLI=/usr/local/bin/whisper-cli \
    PYTHONUNBUFFERED=1 \
    LANG=C.UTF-8

# ffmpeg, Python, Chrome's libraries (Remotion renders in headless Chrome),
# fonts incl. Indian scripts (Telugu, Hindi, Tamil...) and emoji.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl git tini \
      ffmpeg \
      python3 python3-pip python3-venv \
      libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 \
      libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 libxshmfence1 libgl1 libglib2.0-0 \
      fonts-noto-core fonts-noto-ui-core fonts-noto-color-emoji fonts-noto-cjk fonts-liberation \
 && rm -rf /var/lib/apt/lists/* \
 && ln -sf /usr/bin/python3 /usr/local/bin/python

# Node 22 (Remotion, the bridge, Claude Code).
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
 && apt-get install -y --no-install-recommends nodejs \
 && rm -rf /var/lib/apt/lists/*

# Python packages the tools import (tools/*.py).
COPY cloud/requirements.txt /tmp/requirements.txt
RUN pip3 install --no-cache-dir -r /tmp/requirements.txt

# Claude Code: the AI editor the bridge runs. Sign in once from the Video Editor page.
RUN npm install -g @anthropic-ai/claude-code && npm cache clean --force

COPY --from=whisper /usr/local/bin/whisper-cli /usr/local/bin/whisper-cli

# Remotion's packages for Linux and its headless Chrome. Only the package files are copied first,
# so this slow step reruns only when the Remotion versions change, not on every code push.
WORKDIR /editing/remotion
COPY remotion/package.json remotion/package-lock.json ./
RUN npm ci --no-audit --no-fund && npx remotion browser ensure && npm cache clean --force

# The Skills.docx builder (CLAUDE.md asks for it after a skill changes).
WORKDIR /editing/tools/skills_doc
COPY tools/skills_doc/package.json tools/skills_doc/package-lock.json ./
RUN npm ci --no-audit --no-fund && npm cache clean --force

# ---------- 3. the code (rebuilt on every push: seconds) ----------
FROM base AS app
WORKDIR /editing
COPY CLAUDE.md ./
COPY editor-bridge ./editor-bridge
COPY tools ./tools
COPY remotion ./remotion
COPY skills ./skills
COPY styles ./styles
COPY cloud/entrypoint.sh /usr/local/bin/editor-entrypoint

# The changing folders live on the /data volume; the code sees them at their usual places.
RUN chmod +x /usr/local/bin/editor-entrypoint \
 && sed -i 's/\r$//' /usr/local/bin/editor-entrypoint \
 && for d in projects public assets models inbox; do rm -rf "/editing/$d" && ln -s "/data/$d" "/editing/$d"; done

# Which commit this image was built from (shown in the log at start).
ARG GIT_SHA=dev
ENV EDITOR_VERSION=${GIT_SHA}

EXPOSE 4317
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/editor-entrypoint"]
