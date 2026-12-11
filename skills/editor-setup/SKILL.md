---
name: editor-setup
description: Sets up the Video Editor on a new Windows PC and checks it works - installs everything (setup.ps1), checks the Claude sign-in, the .env (AWS cloud rendering), brand assets, starts the bridge and confirms the Work app can connect. Use when someone has just cloned the video-editor repo, says "set this up", "install", "first time", "get me started", "it can't connect", "login", or when anything below is missing.
---

# Video Editor setup (new PC)

The person is usually a video editor, not a developer. Do the work yourself, one step at a time, and say in plain words what you did. Only hand them the steps a person must do (signing in, typing their secret key). Everything is relative to the repo root (the editing folder).

## 0. Look first (do not reinstall what is there)
Run these and note what is missing:
```powershell
node -v; python --version; ffmpeg -version | Select-Object -First 1; git --version
Test-Path remotion\node_modules, tools\skills_doc\node_modules, .claude\skills, .env
Test-Path models\ggml-large-v3-turbo-q5_0.bin
(Get-ChildItem assets -ErrorAction SilentlyContinue | Measure-Object).Count
```
If everything is there, skip to step 2.

## 1. Install (setup.ps1)
```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```
- It takes 10-30 minutes the first time (programs, Remotion's browser, the 550 MB speech model). Run it in the background and tell the person it is running.
- Safe to run again; it skips what is already installed.
- If winget asks for admin rights or a program install fails, tell them to run that one line themselves in PowerShell as administrator, then rerun setup.ps1.
- No NVIDIA card: fine, it installs the CPU speech model build. Already installed Node/Python their own way: add `-SkipPrograms`.
- After it installs Node or Python, new programs may need a new terminal: if `node` or `python` is still "not found", ask them to close and reopen VS Code.

## 2. Claude sign-in (the bridge's Claude)
The Work app's Video Editor runs Claude Code on this PC. It uses the same sign-in as this Claude Code, so it is usually already done. Check:
```powershell
claude -p "reply with the word ok" --output-format text
```
- Prints `ok` → signed in.
- `claude` not found → setup.ps1 step 1 did not finish; or the desktop app's copy is used (editor-bridge\login.cmd finds it).
- Asks to log in / auth error → the person must sign in themselves (a browser opens): tell them to double-click `editor-bridge\login.cmd`, type `/login`, sign in, then `/exit`. You cannot do the browser part. A company API key in `ANTHROPIC_API_KEY` also works.

## 3. Cloud rendering (.env)
`.env` is created by setup.ps1 from `.env.example` and already holds the shared AWS values (region, function, site, bucket). Only two lines are personal:
```
REMOTION_AWS_ACCESS_KEY_ID=
REMOTION_AWS_SECRET_ACCESS_KEY=
```
- Never ask the person to paste the key into this chat, and never print .env. Open `.env` in the editor for them and say: "paste your access key ID and secret (from your admin) after the = on these two lines and save".
- If they have no key yet: they need their admin to create an IAM user for them (cloud/AWS-LAMBDA.md, Part 2). Without it Export still works, it renders on this PC.
- Check it (real calls, prints the function and site; never prints the key):
  ```powershell
  cd remotion; npm run -s lambda:check; cd ..
  ```
  Lists `remotion-render-...` and the `video-editor` site → done.
  `InvalidClientTokenId` / `SignatureDoesNotMatch` → the key was pasted wrong (spaces, missing characters). `AccessDenied` → their IAM user is missing the policy; tell their admin.
- Ignore `npm run lambda:validate`: on this AWS account it always shows ❌ (see cloud/AWS-LAMBDA.md).

## 4. Brand assets
If `assets\` is empty: the brand files (logos, music, sound effects, fonts) are not in git. Ask them to copy the contents of Google Drive "Editing/assets" into `assets\`. Edits work without them, but logos and music will be missing.

## 5. Start the bridge and connect
Start it in its own window (it must stay open while they edit):
```powershell
Start-Process -FilePath "$PWD\editor-bridge\start.cmd"
```
Then check it answers:
```powershell
(Invoke-WebRequest http://127.0.0.1:4317/api/ping -UseBasicParsing).Content
```
`{"ok":true,...}` → tell them: open the Work app (work.18startup.com) → Marketing → Video Editor; it connects by itself. Each time they come back to edit, they double-click `editor-bridge\start.cmd` first.
- Port already in use → a bridge is already running; that is fine.
- Page still says it cannot connect → the browser may have blocked the local connection: ask them to allow it when Chrome asks about "local network" access, and to use Chrome or Edge.

## 6. First test
Suggest a short test: put a 20-30 second clip in a new project, ask for a simple cut, then Export. With the AWS key set, the export status says it is uploading and rendering in the cloud; the MP4 lands in `projects\<name>\out`. If it says "The cloud render failed (...), so it was rendered on this PC", read that reason with them and check step 3.

## End
Finish with a short checklist of what is done and what (if anything) the person still has to do.
