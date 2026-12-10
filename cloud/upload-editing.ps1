# Copies the editing set-up from this PC to the cloud server. Run in PowerShell:
#   powershell -ExecutionPolicy Bypass -File D:\Editing\cloud\upload-editing.ps1 -Server root@YOUR.SERVER.IP
#
# Sends: tools, remotion (without node_modules), editor-bridge, assets, models, styles, public,
#        CLAUDE.md, Skills.docx, your Claude skills (~\.claude\skills), and this cloud kit.
# Not sent: projects (footage goes through Google Drive), temp renders, Windows-only builds,
#           backups (*.bak*), the PC's editor token.
# Run it again any time you change tools or skills on the PC: it overwrites those on the server.
param([Parameter(Mandatory = $true)][string]$Server)

$ErrorActionPreference = 'Stop'
$root = 'D:\Editing'
$tmp = Join-Path $env:TEMP 'editor-upload'
New-Item -ItemType Directory -Force $tmp | Out-Null
$editing = Join-Path $tmp 'editing.tgz'
$skills = Join-Path $tmp 'skills.tgz'
$kit = Join-Path $tmp 'kit.tgz'

Write-Host '1/4 Packing D:\Editing ...'
& tar.exe -czf $editing -C $root `
  --exclude=./projects --exclude=./_render_tmp --exclude=./cloud `
  --exclude=./remotion/node_modules --exclude=./tools/whisper-cuda --exclude=./tools/whisper.cpp `
  --exclude=__pycache__ --exclude='*.bak*' --exclude='*.before-*' --exclude=./editor-bridge/token.txt `
  .
if ($LASTEXITCODE -ne 0) { throw 'Packing D:\Editing failed.' }

Write-Host '2/4 Packing your Claude skills ...'
& tar.exe -czf $skills -C (Join-Path $env:USERPROFILE '.claude') skills
if ($LASTEXITCODE -ne 0) { throw 'Packing skills failed.' }

Write-Host '3/4 Packing the cloud kit ...'
& tar.exe -czf $kit -C (Join-Path $root 'cloud') .
if ($LASTEXITCODE -ne 0) { throw 'Packing the kit failed.' }

Write-Host "4/4 Uploading to $Server (it asks for the server password or key) ..."
& scp $editing $skills $kit "${Server}:/tmp/"
if ($LASTEXITCODE -ne 0) { throw 'Upload failed.' }
& ssh $Server @'
set -e
mkdir -p /srv/editing /srv/editor-home/claude /srv/video-editor
tar -xzf /tmp/editing.tgz -C /srv/editing
tar -xzf /tmp/skills.tgz -C /srv/editor-home/claude
# The kit: keep an existing .env.
tar -xzf /tmp/kit.tgz -C /srv/video-editor --exclude=./.env
chmod +x /srv/video-editor/*.sh /srv/video-editor/sync/*.sh
rm -f /tmp/editing.tgz /tmp/skills.tgz /tmp/kit.tgz
# Linux line endings for the scripts (edited on Windows).
sed -i 's/\r$//' /srv/video-editor/*.sh /srv/video-editor/sync/*.sh
echo "On the server: /srv/editing, /srv/editor-home/claude/skills, /srv/video-editor"
'@
if ($LASTEXITCODE -ne 0) { throw 'Unpacking on the server failed.' }
Remove-Item -Recurse -Force $tmp
Write-Host 'Done.'
