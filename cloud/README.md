# Video Editor in the cloud: baby steps

**Server** (Hostinger GPU, RTX 4090) does the editing. **Google Drive** keeps the footage and finished videos.
**Work app** (work.18startup.com) is where you use it. Your PC is no longer needed.

```
Work app  ->  editor.18startup.com (GPU server)  <->  Google Drive
```

---

## Step 1: Buy the server
- Hostinger **GPU instance: RTX 4090, 16 cores, 32 GB RAM, 300 GB**, system **Ubuntu 22.04** if it asks.
- Note its **IP address** and **root password**.

## Step 2: Give it a name
- In your domain's DNS add: **A record**, name `editor`, value = the server IP.

## Step 3: Set up the server (one command)
On your PC, open PowerShell:
```
scp D:\Editing\cloud\server-setup.sh root@SERVER_IP:/root/
ssh root@SERVER_IP "bash /root/server-setup.sh"
```
- If it says **REBOOT**: run `ssh root@SERVER_IP reboot`, wait 2 minutes, then run the second line again.
- At the end it prints your graphics card name (RTX 4090). That means the GPU works.

## Step 4: Copy the editing set-up up
On your PC (PowerShell):
```
powershell -ExecutionPolicy Bypass -File D:\Editing\cloud\upload-editing.ps1 -Server root@SERVER_IP
```
Sends tools, Remotion, skills, assets and models (about 2.5 GB). Takes a while the first time.

## Step 5: Connect Google Drive
```
ssh root@SERVER_IP
rclone config
```
- `n` (new remote) -> name it **gdrive** -> pick **drive** (Google Drive) -> press Enter for the defaults.
- When it asks to open a browser: answer **n**, copy the command it shows, run it in PowerShell
  on your PC, sign in to Google there, paste the code back.
- Then: `bash /srv/video-editor/install-sync.sh`

## Step 6: Make the secret and start the editor
Still on the server:
```
cd /srv/video-editor
cp .env.example .env
openssl rand -hex 32        # copy this value
nano .env                   # paste it into EDITOR_SHARED_SECRET, add your API keys, save
docker compose up -d --build
docker compose logs -f editor
```
The first start takes 10-20 minutes (it builds the GPU speech engine and installs Remotion).
Ready when the log says **Video Editor bridge on http://0.0.0.0:4317**. Press Ctrl+C to leave the log.

## Step 7: Point the Work app at it (Vercel)
In Vercel -> the **work** project -> Settings -> Environment Variables, add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_EDITOR_URL` | `https://editor.18startup.com` |
| `EDITOR_SHARED_SECRET` | the **same** value as in the server's `.env` |

Then **redeploy** the Work app.

## Step 8: Sign Claude in (once)
Open **Work -> Marketing -> Video Editor**. It connects by itself.
Use its **Sign in** button to sign Claude Code in on the server.

## Step 9: Use it
1. In Google Drive make a folder: **Editing / raw / My video name**, and put the footage in it.
2. Within 10 minutes it shows in the Video Editor as a project.
3. Edit as usual. Finished videos appear in **Editing / exports / My video name** in Drive.

---

## Good to know
| Folder in Drive | What it is |
|---|---|
| `Editing/raw/<video>` | you put footage here |
| `Editing/exports/<video>` | finished videos (automatic) |
| `Editing/backup/<video>` | the edit's settings, as a backup (automatic) |
| `Editing/archive/<video>` | projects untouched for 14 days, moved off the server |

- **Update tools or skills** after changing them on your PC: run Step 4 again, then
  `ssh root@SERVER_IP "cd /srv/video-editor && docker compose restart editor"`.
- **See what it's doing:** `docker compose logs -f editor` (in `/srv/video-editor`).
- **Drive sync logs:** `/var/log/video-editor/`.
- **Who can use it:** only people signed in to Work who are editors of the brand. The server
  refuses everyone else.
- **Your PC set-up still works** as before (start.cmd), as long as `NEXT_PUBLIC_EDITOR_URL` is not
  set for the Work app you open.

---

## Daily routine (hourly GPU instance)
The GPU instance is paid by the hour, so switch it on only to edit.

**Start of a session**
1. Hostinger panel -> **Start** the instance.
2. Wait about 5 minutes. The editor starts by itself (`restart: unless-stopped`).
3. New footage in Drive arrives within 10 minutes.

**End of a session**
1. On your PC (PowerShell):
   `ssh root@SERVER_IP "bash /srv/video-editor/sync/before-shutdown.sh"`
2. Wait for **"All saved to Google Drive. Safe to stop the instance."**
3. Hostinger panel -> **Stop** the instance.

**Keep in mind**
- The instance disk has **no backups**, and Hostinger destroys it if the instance is deleted or
  your **credits run out**. Keep credits topped up. Everything that matters is copied to Drive.
- If it is ever wiped: redo Steps 3-6 and 8 (about 1 hour). Footage, finished videos and edit
  settings are safe in Drive.
- The nightly archive (03:30) only runs if the instance is on then. With 300 GB that is fine.
  To free space by hand (moves projects untouched for 7+ days to Drive `Editing/archive`):
  `ssh root@SERVER_IP "ARCHIVE_DAYS=7 bash /srv/video-editor/sync/drive-archive.sh"`
  (Don't just delete a project on the server: its footage would be pulled in again from Drive.)
