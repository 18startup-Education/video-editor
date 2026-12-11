# Video Editor in the cloud: baby steps

The **GPU server** does the editing in a container. **GitHub** builds that container from this repo.
**Google Drive** holds the footage, assets and finished videos. The **Work app** (work.18startup.com)
is where you use it. No PC is needed.

```
git push ──▶ GitHub Actions ──▶ image on ghcr.io ──pull──▶ GPU server
                                                          │
Work app (browser) ──HTTPS──▶ editor.18startup.com ──▶ Caddy ──▶ editor container
                                                                     │
                                                   /srv/editor-data ◀──▶ Google Drive
```

| On the server | What it is |
|---|---|
| `/srv/video-editor` | a git checkout of this repo (compose files, sync scripts, `.env`) |
| `/srv/editor-data` | the container's `/data`: projects, assets, models, render staging |
| `/srv/editor-home` | Claude sign-in, settings, HTTPS certificates |

The code itself is **inside the image**, so updating is a pull, not a copy.

---

## Step 1: Buy the server
- A GPU instance, e.g. Hostinger **RTX 4090, 16 cores, 32 GB RAM, 300 GB**, system **Ubuntu 22.04**.
- Note its **IP address** and **root password**.

## Step 2: Give it a name
- In your domain's DNS add: **A record**, name `editor`, value = the server IP.

## Step 3: Set up the server (one command)
From a checkout of this repo on your PC:
```
scp cloud/server-setup.sh root@SERVER_IP:/root/
ssh root@SERVER_IP "bash /root/server-setup.sh"
```
- If it says **REBOOT**: run `ssh root@SERVER_IP reboot`, wait 2 minutes, then run the second line again.
- At the end it prints your graphics card name. That means the GPU works.

## Step 4: A GitHub token for the server
The repo and its image are private, so the server needs a read-only key.
GitHub -> Settings -> Developer settings -> **Personal access tokens (classic)** -> new token with
**`repo`** and **`read:packages`**. Copy it.

## Step 5: Get the code
```
ssh root@SERVER_IP
git config --global credential.helper store
git clone https://github.com/18startup-Education/video-editor.git /srv/video-editor
```
Username = your GitHub user, password = the token. It is remembered for later `git pull`s.

## Step 6: Connect Google Drive
```
rclone config
```
- `n` (new remote) -> name it **gdrive** -> pick **drive** -> press Enter for the defaults.
- When it asks to open a browser: answer **n**, copy the command it shows, run it on your PC,
  sign in to Google there, paste the code back.
- Then:
```
bash /srv/video-editor/cloud/install-sync.sh        # footage in, finished videos out, every 10-15 min
bash /srv/video-editor/cloud/sync/assets-pull.sh    # brand, music, sfx, fonts from Drive Editing/assets
```

## Step 7: Settings
```
cd /srv/video-editor/cloud
cp .env.example .env
openssl rand -hex 32        # copy this value
nano .env                   # paste it into EDITOR_SHARED_SECRET, add your API keys, save
```

## Step 8: Start
```
cd /srv/video-editor/cloud
echo YOUR_TOKEN | docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
docker compose pull
docker compose up -d
docker compose logs -f editor
```
The first start downloads the speech model (about 550 MB).
Ready when the log says **Video Editor bridge on http://0.0.0.0:4317**. Ctrl+C leaves the log.

No image on ghcr.io yet (the first GitHub build has not finished)? Build on the server instead:
`docker compose up -d --build` (30-40 minutes the first time).

## Step 9: Point the Work app at it (Vercel)
In Vercel -> the **work** project -> Settings -> Environment Variables, add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_EDITOR_URL` | `https://editor.18startup.com` |
| `EDITOR_SHARED_SECRET` | the **same** value as in the server's `.env` |

Then **redeploy** the Work app.

## Step 10: Sign Claude in (once)
Open **Work -> Marketing -> Video Editor**. It connects by itself.
Use its **Sign in** button to sign Claude Code in on the server
(or put `ANTHROPIC_API_KEY` in `.env` instead, if others will use the editor).

## Step 11: Use it
1. In Google Drive make a folder: **Editing / raw / My video name**, and put the footage in it.
2. Within 10 minutes it shows in the Video Editor as a project.
3. Edit as usual. Finished videos appear in **Editing / exports / My video name** in Drive.

---

## Updating (after a push to main)
GitHub builds the new image by itself (Actions tab -> **editor-image**, a few minutes). Then:
```
ssh root@SERVER_IP "cd /srv/video-editor && git pull && cd cloud && docker compose pull && docker compose up -d"
```
Projects, assets, models and the Claude sign-in are on the server disk and are not touched.

**Skills** come from git: every start copies `skills/` into the editor. A skill changed from the
editor's chat on the server is overwritten at the next start, so make skill changes in the repo.

## Good to know
| Folder in Drive | What it is |
|---|---|
| `Editing/raw/<video>` | you put footage here |
| `Editing/exports/<video>` | finished videos (automatic) |
| `Editing/backup/<video>` | the edit's settings, as a backup (automatic) |
| `Editing/archive/<video>` | projects untouched for 14 days, moved off the server |
| `Editing/assets` | brand, music, sfx, fonts (copied to the server by `assets-pull.sh`) |

- **See what it's doing:** `docker compose logs -f editor` (in `/srv/video-editor/cloud`).
- **Health:** `docker compose ps` shows `healthy` when the editor answers.
- **Drive sync logs:** `/var/log/video-editor/`.
- **Who can use it:** only people signed in to Work who may edit. The server refuses everyone else.

---

## Daily routine (hourly GPU instance)
The GPU instance is paid by the hour, so switch it on only to edit.

**Start of a session**
1. Hostinger panel -> **Start** the instance.
2. Wait about 5 minutes. The editor starts by itself (`restart: unless-stopped`).
3. New footage in Drive arrives within 10 minutes.

**End of a session**
1. `ssh root@SERVER_IP "bash /srv/video-editor/cloud/sync/before-shutdown.sh"`
2. Wait for **"All saved to Google Drive. Safe to stop the instance."**
3. Hostinger panel -> **Stop** the instance.

**Keep in mind**
- The instance disk has **no backups**, and Hostinger destroys it if the instance is deleted or
  your **credits run out**. Everything that matters is copied to Drive.
- If it is ever wiped: redo Steps 3 and 5-8, and 10 (about 1 hour). Footage, finished videos,
  assets and edit settings are safe in Drive; the code is on GitHub.
- To free space by hand (moves projects untouched for 7+ days to Drive `Editing/archive`):
  `ssh root@SERVER_IP "ARCHIVE_DAYS=7 bash /srv/video-editor/cloud/sync/drive-archive.sh"`
  (Don't just delete a project on the server: its footage would be pulled in again from Drive.)
