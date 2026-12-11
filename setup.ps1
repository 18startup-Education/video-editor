<#
  One-time set-up of the Video Editor on a Windows PC.

  Run it from the folder you cloned (the editing folder):
      git clone https://github.com/18startup-Education/video-editor.git
      cd video-editor
      powershell -ExecutionPolicy Bypass -File .\setup.ps1

  Safe to run again: every step skips what is already there.
  It installs: Node.js, Python 3.12, ffmpeg, Git (with winget), the Python packages, Remotion,
  whisper.cpp (graphics-card build when an NVIDIA card is present) and its speech model,
  Claude Code, and links skills/ so Claude Code loads them for this folder.
  Then: sign Claude in (editor-bridge\login.cmd), copy the brand assets, and start.cmd.
#>
param(
  [switch]$SkipPrograms,   # Node / Python / ffmpeg / Git already installed your own way
  [switch]$SkipWhisper,    # no transcription on this PC
  [switch]$CpuWhisper      # use the CPU build even with an NVIDIA card
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
Set-Location $Root
$WhisperVersion = 'v1.7.4'
$ModelName = 'ggml-large-v3-turbo-q5_0.bin'
$ModelUrl = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/$ModelName"

function Write-Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Write-Done($text) { Write-Host "   $text" -ForegroundColor Green }
function Write-Note($text) { Write-Host "   $text" -ForegroundColor Yellow }

function Update-SessionPath {
  $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  $env:Path = "$machine;$user"
}

function Test-Command($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

function Install-WingetPackage($id, $command) {
  if (Test-Command $command) { Write-Done "$command found"; return }
  if (-not (Test-Command 'winget')) { throw "winget is missing. Install '$id' by hand (or update Windows App Installer), then run setup.ps1 again." }
  Write-Host "   installing $id ..."
  winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements | Out-Host
  Update-SessionPath
  if (-not (Test-Command $command)) { throw "$id was installed but '$command' is not on PATH yet. Close this window, open a new one and run setup.ps1 again." }
  Write-Done "$command installed"
}

# ---------------------------------------------------------------- 1. programs
Write-Step 'Programs (Node.js, Python 3.12, ffmpeg, Git)'
if ($SkipPrograms) { Write-Note 'skipped (-SkipPrograms)' } else {
  Install-WingetPackage 'OpenJS.NodeJS.LTS' 'node'
  Install-WingetPackage 'Python.Python.3.12' 'python'
  Install-WingetPackage 'Gyan.FFmpeg' 'ffmpeg'
  Install-WingetPackage 'Git.Git' 'git'
}
$nodeMajor = [int]((node -v).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) { throw "Node.js $(node -v) is too old: 20 or newer is needed. Update it and run setup.ps1 again." }
python -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"
if ($LASTEXITCODE -ne 0) { throw "Python 3.10 or newer is needed (python on PATH is older)." }

# ---------------------------------------------------------------- 2. packages
Write-Step 'Python packages (tools/*.py)'
python -m pip install --upgrade pip --quiet
python -m pip install -r (Join-Path $Root 'cloud\requirements.txt') --quiet
if ($LASTEXITCODE -ne 0) { throw 'pip install failed (see above).' }
Write-Done 'installed'

Write-Step 'Remotion (remotion/)'
Push-Location (Join-Path $Root 'remotion')
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'npm ci in remotion/ failed (see above).' }
npx remotion browser ensure
Pop-Location
Write-Done 'installed'

Write-Step 'Skills document builder (tools/skills_doc/)'
Push-Location (Join-Path $Root 'tools\skills_doc')
npm ci --no-audit --no-fund
Pop-Location
Write-Done 'installed'

# ---------------------------------------------------------------- 3. whisper
Write-Step "Speech to text (whisper.cpp $WhisperVersion)"
if ($SkipWhisper) { Write-Note 'skipped (-SkipWhisper)' } else {
  $gpu = (-not $CpuWhisper) -and (Test-Command 'nvidia-smi')
  # The bridge uses tools\whisper-cuda (graphics card); the Python tools use tools\whisper.cpp.
  $targets = @((Join-Path $Root 'tools\whisper.cpp'))
  if ($gpu) { $targets += (Join-Path $Root 'tools\whisper-cuda') }
  $need = $targets | Where-Object { -not (Test-Path (Join-Path $_ 'Release\whisper-cli.exe')) }
  if (-not $need) { Write-Done 'already installed' } else {
    $release = Invoke-RestMethod "https://api.github.com/repos/ggerganov/whisper.cpp/releases/tags/$WhisperVersion" -Headers @{ 'User-Agent' = 'video-editor-setup' }
    $pattern = if ($gpu) { '^whisper-cublas-12.*-bin-x64\.zip$' } else { '^whisper-bin-x64\.zip$' }
    $asset = $release.assets | Where-Object { $_.name -match $pattern } | Select-Object -First 1
    if (-not $asset) { throw "No whisper.cpp download matching $pattern in $WhisperVersion." }
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ("whisper-" + [guid]::NewGuid())
    New-Item -ItemType Directory -Force $tmp | Out-Null
    $zip = Join-Path $tmp $asset.name
    Write-Host "   downloading $($asset.name) ..."
    Invoke-WebRequest $asset.browser_download_url -OutFile $zip -UseBasicParsing
    Expand-Archive $zip -DestinationPath (Join-Path $tmp 'x') -Force
    $cli = Get-ChildItem (Join-Path $tmp 'x') -Recurse -Filter 'whisper-cli.exe' | Select-Object -First 1
    if (-not $cli) { throw "whisper-cli.exe is not in $($asset.name)." }
    foreach ($t in $need) {
      $dest = Join-Path $t 'Release'
      New-Item -ItemType Directory -Force $dest | Out-Null
      Copy-Item (Join-Path $cli.DirectoryName '*') $dest -Recurse -Force
      Write-Done "installed in $dest"
    }
    Remove-Item $tmp -Recurse -Force
    if ($gpu) { Write-Done 'graphics-card build (NVIDIA)' } else { Write-Note 'CPU build (no NVIDIA card found): transcription is slower' }
  }

  $models = Join-Path $Root 'models'
  $model = Join-Path $models $ModelName
  New-Item -ItemType Directory -Force $models | Out-Null
  if ((Test-Path $model) -and ((Get-Item $model).Length -gt 100MB)) { Write-Done 'speech model already downloaded' } else {
    Write-Host '   downloading the speech model (about 550 MB) ...'
    Invoke-WebRequest $ModelUrl -OutFile "$model.part" -UseBasicParsing
    Move-Item "$model.part" $model -Force
    Write-Done 'speech model downloaded'
  }
}

# ---------------------------------------------------------------- 4. Claude Code + skills
Write-Step 'Claude Code'
$desktop = Get-ChildItem (Join-Path $env:APPDATA 'Claude\claude-code') -Recurse -Filter 'claude.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
if ((Test-Command 'claude') -or $desktop) { Write-Done 'found' } else {
  npm install -g @anthropic-ai/claude-code
  Update-SessionPath
  Write-Done 'installed'
}

Write-Step 'Skills (skills/ -> .claude\skills, so Claude Code loads them in this folder)'
$claudeDir = Join-Path $Root '.claude'
$link = Join-Path $claudeDir 'skills'
New-Item -ItemType Directory -Force $claudeDir | Out-Null
$item = Get-Item $link -ErrorAction SilentlyContinue
if ($item -and $item.LinkType) { Write-Done 'already linked' }
elseif ($item) { Write-Note ".claude\skills is a real folder: leaving it alone. Delete it and run setup.ps1 again to link skills/ instead." }
else {
  # A directory junction needs no admin rights.
  New-Item -ItemType Junction -Path $link -Target (Join-Path $Root 'skills') | Out-Null
  Write-Done 'linked'
}

# ---------------------------------------------------------------- 5. folders and settings
Write-Step 'Folders and settings'
foreach ($d in 'projects', 'public', 'assets', 'inbox') { New-Item -ItemType Directory -Force (Join-Path $Root $d) | Out-Null }
$envFile = Join-Path $Root '.env'
if (Test-Path $envFile) { Write-Done '.env already there' } else {
  Copy-Item (Join-Path $Root '.env.example') $envFile
  Write-Done '.env created from .env.example (fill in the keys you have)'
}

# ---------------------------------------------------------------- next steps
$assetsEmpty = -not (Get-ChildItem (Join-Path $Root 'assets') -Force -ErrorAction SilentlyContinue)
Write-Host "`nSet-up finished. Next:" -ForegroundColor Cyan
Write-Host '  1. Sign Claude in once: double-click editor-bridge\login.cmd, type /login, then /exit.'
if ($assetsEmpty) { Write-Host '  2. Copy the brand assets (brand, music, sfx, fonts) from Google Drive "Editing/assets" into the assets folder.' -ForegroundColor Yellow }
else { Write-Host '  2. Brand assets: found in assets\.' }
Write-Host '  3. Optional, cloud rendering: put the REMOTION_* lines your admin gives you in .env.'
Write-Host '  4. Double-click editor-bridge\start.cmd, then open the Video Editor page in the Work app.'
