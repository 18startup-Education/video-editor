// Video Editor bridge: the local back end for the "Video Editor" page in Content Studio.
//
// It runs Claude Code headless in the editing folder (the root of this repo), so every edit uses the same
// CLAUDE.md, the same skills in skills/ (long-form-whiteboard-animation, telugu-captions,
// resolve-handoff, remotion-*) and the same tools/ and remotion/ as editing in chat.
// The page only talks to this server: list projects, upload raw footage, send chat
// messages, stream Claude's replies, and show plans, storyboards, previews and finals.
//
// Start:  node editor-bridge/server.mjs   (or double-click start.cmd)
// Listens on 127.0.0.1 only. Every request needs the token in editor-bridge\token.txt,
// and only the Studio origins below may call it from a browser.

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { loadRemotionEnv, lambdaConfig, lambdaSupports, renderOnLambda, computeLocal, setComputeLocal } from './lambda-render.mjs';
import { createStories } from './stories.mjs';
import { watchUsage } from './usage.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// EDITOR_ROOT moves the editing folder (the cloud server keeps it at /editing). Default: the repo folder.
const ROOT = process.env.EDITOR_ROOT ? path.resolve(process.env.EDITOR_ROOT) : path.resolve(HERE, '..');
const PROJECTS = path.join(ROOT, 'projects');
// git ignores projects/, so a fresh clone has none: make it here, or linking a folder in fails (ENOENT).
fs.mkdirSync(PROJECTS, { recursive: true });
// Cloud rendering on Remotion Lambda: on when .env has the REMOTION_* settings (lambda-render.mjs)
// and the Lambda / Local switch in the AI editor panel is on Lambda (read at each export).
loadRemotionEnv(ROOT);
// EDITOR_MODE=cloud: the bridge runs on a server behind HTTPS (Caddy) instead of on this PC.
// Off by default, so the PC set-up behaves exactly as before.
const CLOUD = process.env.EDITOR_MODE === 'cloud';
const PUBLIC_HOST = String(process.env.EDITOR_PUBLIC_HOST || '').toLowerCase(); // e.g. editor.18startup.com
const PORT = Number(process.env.EDITOR_PORT || 4317);
const ORIGINS = new Set([
  'http://localhost:3002',
  'http://127.0.0.1:3002',
  // The Work app (mono/apps/work) in local dev: next dev -p 3004.
  'http://localhost:3004',
  'http://127.0.0.1:3004',
  'https://tools.craftedbyteja.com',
  ...(process.env.EDITOR_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
]);

// ---------- token ----------
const TOKEN_FILE = path.join(HERE, 'token.txt');
if (!fs.existsSync(TOKEN_FILE)) fs.writeFileSync(TOKEN_FILE, crypto.randomBytes(18).toString('base64url'));
const TOKEN = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
const sameSecret = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// ---------- cloud sign-in ----------
// On the cloud server the token is never handed out (GET /api/pair is off). Instead the Work app,
// after checking the person is signed in and may edit, signs a 5-minute ticket with
// EDITOR_SHARED_SECRET. POST /api/session swaps a valid ticket for a session token (12 hours).
const SHARED_SECRET = process.env.EDITOR_SHARED_SECRET || '';
const SESSION_MS = 12 * 3600 * 1000;
const sessions = new Map(); // token -> { email, exp }
function openSession(ticket) {
  if (!CLOUD || SHARED_SECRET.length < 32) throw httpError(503, 'Cloud sign-in is not set up on this server.');
  const [payload, sig] = String(ticket || '').split('.');
  if (!payload || !sig) throw httpError(401, 'Bad sign-in ticket.');
  const want = crypto.createHmac('sha256', SHARED_SECRET).update(payload).digest('base64url');
  if (!sameSecret(sig, want)) throw httpError(401, 'Bad sign-in ticket.');
  let t;
  try { t = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { throw httpError(401, 'Bad sign-in ticket.'); }
  if (!t || typeof t.email !== 'string' || !(Number(t.exp) > Date.now())) throw httpError(401, 'The sign-in ticket has expired. Try again.');
  const now = Date.now();
  for (const [k, s] of sessions) if (s.exp <= now) sessions.delete(k);
  const token = crypto.randomBytes(24).toString('base64url');
  sessions.set(token, { email: t.email, exp: now + SESSION_MS });
  console.log(`signed in: ${t.email}`);
  return { token, expires: now + SESSION_MS };
}
const sessionOk = (t) => {
  if (!CLOUD || typeof t !== 'string') return false;
  const s = sessions.get(t);
  return !!s && s.exp > Date.now();
};
// In cloud mode the fixed token.txt token is not accepted from browsers: only sessions.
const tokenOk = (t) => (CLOUD ? sessionOk(t) : sameSecret(t, TOKEN));

// ---------- Claude Code ----------
function findClaude() {
  if (process.env.CLAUDE_EXE && fs.existsSync(process.env.CLAUDE_EXE)) return process.env.CLAUDE_EXE;
  // The desktop app keeps Claude Code in %APPDATA%\Claude\claude-code\<version>\<hash>\claude.exe; use the newest.
  const base = path.join(process.env.APPDATA || '', 'Claude', 'claude-code');
  const found = [];
  try {
    for (const v of fs.readdirSync(base)) for (const h of fs.readdirSync(path.join(base, v))) {
      const exe = path.join(base, v, h, 'claude.exe');
      if (fs.existsSync(exe)) found.push({ exe, t: fs.statSync(exe).mtimeMs });
    }
  } catch {}
  found.sort((a, b) => b.t - a.t);
  return found[0]?.exe || 'claude';
}

// If the bridge was started from inside a Claude Code session (desktop app, a terminal
// running claude), that session's CLAUDE_* variables would make the editor expect the
// host's sign-in. Drop them so the editor uses the Claude Code login on this PC.
function cleanEnv() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^CLAUDE|^REMOTION_AWS_|^REMOTION_LICENSE/i.test(k)) delete env[k];
  return env;
}

// Tools the editor may use without asking (nobody is at a terminal to approve).
// The same set the edits in chat use: files, shell for python/ffmpeg/remotion, skills.
// ElevenLabs (voices, sound): allowed by the user so the editor can make voice lines itself. It spends
// ElevenLabs credits without asking each time.
const ALLOWED_TOOLS = ['Bash', 'PowerShell', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'NotebookEdit', 'Task', 'WebSearch', 'WebFetch', 'TodoWrite', 'mcp__plugin_elevenlabs_elevenlabs'];

// On the cloud server the note says it is Linux, so Claude uses Bash and forward slashes.
const CLOUD_PATHS = () => `
- This is the Linux cloud server, not a Windows PC. The editing folder is ${ROOT}. Use Bash (not PowerShell) and forward slashes.`;
const notePaths = (note) => (CLOUD
  ? (note.replace(/\\/g, '/') + CLOUD_PATHS())
  : note);

// Linux: start each job in its own process group, so Stop can end the whole tree
// (Claude -> python -> ffmpeg / Remotion), as taskkill /T does on Windows.
const OWN_GROUP = process.platform !== 'win32';
// Every render the AI runs goes to AWS Lambda: render-guard.mjs refuses local renders unless the cloud just failed.
const RENDER_GUARD = JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash|PowerShell', hooks: [{ type: 'command', command: `node "${path.join(ROOT, 'editor-bridge', 'render-guard.mjs').replace(/\\/g, '/')}"` }] }] } });
// The Lambda / Local switch is on Local (.compute-local): everything runs on this PC.
const LOCAL_RENDERING = '- RENDERING: the user switched the AI editor to Local, so everything runs on this PC, not on AWS Lambda. Render videos with `python tools/render.py <name>` or `npx remotion render`, storyboard stills with `npx remotion still`, and build cut sources with tools/cut_source.py (it uses the graphics card). Never call editor-bridge/lambda-render-cli.mjs, lambda-still-cli.mjs or cut-source-cli.mjs, and never run `npm run lambda:site`. Pipe render output to projects/<name>/work/render.log as before. A local render takes several minutes, so say so before starting.';
const systemNote = (id) => `You are running behind the Video Editor page in Content Studio, the user's web front end for the editing folder (the current folder). The current project is projects/${id}.
- Follow CLAUDE.md and the long-form-whiteboard-animation skill exactly: same intake, pipeline, rules and approval gates (plan, style frames, storyboard, preview, final). Load other skills (telugu-captions, resolve-handoff, remotion-*) when that skill says so. EXCEPTION: when the user asks for an animated story, lyric or story video in the illustrated style, or the project has work/story/, follow the story-animation skill instead (its own intake, story bible, character sheets, shots, approvals).
- The user cannot see tool dialogs and cannot answer AskUserQuestion. Ask questions as a short numbered list in your reply, give your default for each, and end your turn to wait.
- SendUserFile is not available here. Anything the user must see (storyboard sheets, style frames, before/after stills, previews, finals, .srt files, B-roll thumbnails, SFX files) goes in projects/${id}/out/ and you name it by file name in your reply. The page shows every file in out/ automatically, newest first.
- Files the user attaches in the chat are saved in projects/${id}/work/attachments/ and named at the end of their message. Read them (for .docx or .zip, use Python to extract the text or files).
- Skills: when the user asks to update a skill, or to save something "for future videos", edit the skill itself in skills/<skill>/SKILL.md (in this folder), not only this project. When they ask for a new skill, create skills/<kebab-name>/SKILL.md with frontmatter (name, and a description that says what it does and when to use it), from their words and any attached file (an attached SKILL.md or skill .zip is installed as it is, after reading it). If the new skill should be part of video editing, ask whether to add a pointer to it in long-form-whiteboard-animation. Then rebuild Skills.docx as CLAUDE.md says, remind the user to commit the skill change to git so the other editors get it, and reply with the skill file changed or created and a short summary of what changed.
- Raw footage is in raw/, and may also sit loose in the project folder itself (folders the user opened from elsewhere on the PC are linked into projects/ as a junction). Use it from where it is; never move or delete the user's original files.
- Keep the intake answers in work/brief.md and the plan as the two-column table in work/plan.md; the page shows both.
- In a Testimonial / AlumniStory edit, srcParts (when present) lists the parts of the source video that play, end to end, in source seconds (remotion/src/srcparts.tsx): the user cuts footage on the timeline that way, and everything else is already timed to the result. Keep it: if you re-cut or rebuild the source video, apply srcParts to it first and then remove srcParts, so nothing the user cut comes back.
- The volumes, fades and colour set on the editor's timeline (voiceVolume, music.volume/duckVolume, sounds and element volumes, fadeIn/fadeOut, grade) are the user's own choices, even when they differ from the skill's defaults or from an earlier preview. Every export (preview or final) renders them exactly as set: never remix, replace or re-encode the exported audio, never normalise it (no loudnorm, no -14 LUFS pass, no limiter), never put back an earlier or \"original\" level, and never change those settings unless the user asks. If one looks wrong (for example the voice clips at a high volume), export as set anyway, then say so in your reply and suggest a value.
- Keep replies short and in plain language; the user reads them in a chat panel.
${computeLocal() ? LOCAL_RENDERING : `- RENDERING: render every video on AWS Lambda, never on this PC first. Use \`node editor-bridge/lambda-render-cli.mjs <Composition> <props.json> <out.mp4> --crf=18 2>&1 | tee projects/<name>/work/render.log\` (e.g. Composition Chintu with projects/Chintu/work/edit.json). Exit 0 = done in the cloud (about 1-2 minutes). Only if it exits 1 (cloud failed) or 2 (not set up), say so in your reply and then render locally with \`npx remotion render\`. Never start with \`npx remotion render\`: a local render takes 15 minutes at full CPU. Storyboard stills also render on Lambda (one Lambda per frame, about 30 s for a whole storyboard): \`node editor-bridge/lambda-still-cli.mjs <Composition> <props.json> <outDir> --every=60 --offset=2 --duration=<frames> [--frames=key,frames] [--scale=0.5] 2>&1 | tee projects/<name>/work/stills.log\`; it writes <outDir>/frame_<NNNNN>.jpg. Never \`npx remotion still\` unless that exits 1 or 2. After any change to remotion/src, upload the code first (\`cd remotion && npm run lambda:site\`), or the cloud renders the old version.`}
- PROGRESS BAR: the chat shows a progress bar for your turn, driven only by markers you write. At the very start of EVERY turn, before any tool call, write one line \`[[progress 0/N: first step]]\` where N is the number of steps this request needs (a quick answer is 1 step). Each time you finish a step write \`[[progress k/N: next step]]\` (k = steps done; the label is the step now starting, a few plain words like "rendering the storyboard"). If the work turns out bigger, raise N. End with \`[[progress N/N: done]]\`. Put each marker on its own line; the page hides them, so never mention them.`;

// ---------- project paths ----------
const isProjectDir = (dir) => ['raw', 'work', 'out'].some((d) => fs.existsSync(path.join(dir, d)));

function projectPath(id) {
  if (typeof id !== 'string' || !id || id.includes('\\') || id.split('/').some((p) => !p || p === '.' || p === '..')) throw httpError(400, 'Bad project name.');
  const full = path.resolve(PROJECTS, ...id.split('/'));
  if (!full.startsWith(PROJECTS + path.sep)) throw httpError(400, 'Bad project name.');
  return full;
}

function listProjects() {
  const out = [];
  const walk = (dir, prefix, depth) => {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      // Folders opened from elsewhere are junctions: follow them (a broken one is skipped).
      if (!e.isDirectory() && !(e.isSymbolicLink() && (() => { try { return fs.statSync(full).isDirectory(); } catch { return false; } })())) continue;
      const id = prefix ? `${prefix}/${e.name}` : e.name;
      if (isProjectDir(full)) out.push({ id, name: e.name, group: prefix || null, updated: newest(full), ...summary(full) });
      else if (depth < 2) walk(full, id, depth + 1);
    }
  };
  walk(PROJECTS, '', 1);
  return out.sort((a, b) => b.updated - a.updated);
}

// ---------- open any folder on this PC as a project ----------
// The tools, skills and renders all work on projects\<name> in the editing folder, so a folder elsewhere
// is linked in with a directory junction (no copying, no admin rights): projects\<name> -> the folder.
// raw\, work\ and out\ are created inside it when missing. Videos already sitting in the
// folder itself show as footage too.
let picking = null;
function pickFolder(title) {
  // On the cloud server there is no desktop to open a folder window on.
  if (CLOUD) return Promise.reject(httpError(400, 'On the cloud editor, put the footage in the Google Drive "Editing/raw" folder, then create the project from there.'));
  if (picking) return picking; // one window at a time
  const t = String(title || 'Choose the folder for this video project').replace(/[^\w .,'&()-]/g, '').slice(0, 80);
  picking = new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-STA', '-File', path.join(HERE, 'pick-folder.ps1'), '-Title', t],
      { encoding: 'utf8', timeout: 30 * 60 * 1000 }, (err, stdout, stderr) => {
        if (err && !stdout) {
          console.error('folder window failed:', (stderr || err.message).trim());
          return reject(httpError(500, 'The folder window closed unexpectedly. Try again, or type the folder path instead.'));
        }
        resolve(stdout.trim() || null);
      });
  }).finally(() => { picking = null; });
  return picking;
}

const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const inside = (child, parent) => path.resolve(child).toLowerCase().startsWith(path.resolve(parent).toLowerCase() + path.sep);

function openFolder(picked) {
  const folder = path.resolve(picked);
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) throw httpError(404, 'That folder no longer exists.');
  if (same(folder, ROOT) || inside(ROOT, folder) || same(folder, PROJECTS) || inside(folder, path.join(ROOT, 'remotion')) || inside(folder, path.join(ROOT, 'tools')) || /^[a-z]:\\?$/i.test(folder))
    throw httpError(400, 'Pick the folder of one video (for example D:\\Videos\\My vlog), not a whole drive or the editing set-up itself.');

  // Already a project (inside projects\, or linked in before)?
  const known = listProjects().find((p) => { try { return same(fs.realpathSync(projectPath(p.id)), fs.realpathSync(folder)); } catch { return false; } });
  if (known) { ensureParts(folder); return { id: known.id, linked: false }; }
  if (inside(folder, PROJECTS)) {
    const id = path.relative(PROJECTS, folder).split(path.sep).join('/');
    ensureParts(folder);
    return { id, linked: false };
  }

  // Link it in under a free name.
  const base = safeName(path.basename(folder));
  let name = base, n = 2;
  while (fs.existsSync(path.join(PROJECTS, name))) name = `${base} (${n++})`;
  ensureParts(folder);
  fs.symlinkSync(folder, path.join(PROJECTS, name), 'junction');
  return { id: name, linked: true, folder };
}

function ensureParts(dir) {
  for (const d of ['raw', 'work', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
}

// Real location of a project (differs from projects\<id> for a linked folder).
function realDir(dir) { try { return fs.realpathSync(dir); } catch { return dir; } }

// For the project cards: where the folder really is, and what is in it.
function summary(dir) {
  const real = realDir(dir);
  const vids = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && kindOf(e.name) === 'video').map((e) => e.name); } catch { return []; } };
  const outV = vids(path.join(dir, 'out'));
  return {
    dir: real,
    linked: !same(real, dir),
    footage: vids(path.join(dir, 'raw')).length + vids(dir).length,
    final: outV.some((n) => !/preview|phone/i.test(n)),
    preview: outV.some((n) => /preview/i.test(n)),
    edit: fs.existsSync(path.join(dir, 'work', 'edit.json')) || fs.existsSync(path.join(dir, 'work', 'promo.json')),
  };
}

function newest(dir) {
  let t = 0;
  for (const d of ['raw', 'work', 'out', 'work/editor']) {
    try { t = Math.max(t, fs.statSync(path.join(dir, d)).mtimeMs); } catch {}
  }
  return t;
}

function filesIn(dir, rel) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => {
        const s = fs.statSync(path.join(dir, e.name));
        return { name: e.name, path: `${rel}/${e.name}`, size: s.size, modified: s.mtimeMs, kind: kindOf(e.name) };
      })
      .sort((a, b) => b.modified - a.modified);
  } catch { return []; }
}

const kindOf = (n) => {
  const x = path.extname(n).toLowerCase();
  if (['.mp4', '.mov', '.webm', '.mkv', '.m4v'].includes(x)) return 'video';
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(x)) return 'image';
  if (['.wav', '.mp3', '.m4a', '.aac'].includes(x)) return 'audio';
  if (['.srt', '.md', '.txt', '.json', '.vtt'].includes(x)) return 'text';
  return 'other';
};

const readText = (f, max = 60000) => { try { const t = fs.readFileSync(f, 'utf8'); return t.length > max ? t.slice(0, max) + '\n…' : t; } catch { return null; } };

// The single frames tools/storyboard.py grabs (work/storyboard_frames/f_000.jpg …), in play order,
// each with its time in the edit: storyboard.log says which edit frame each file is
// ("frame 120 -> f_001.jpg"), edit.json gives the fps. Without the log, one every 5 s.
function storyboardFrames(dir) {
  const fdir = path.join(dir, 'work', 'storyboard_frames');
  let names;
  try { names = fs.readdirSync(fdir).filter((n) => /^f_\d+\.jpg$/i.test(n)).sort(); } catch { return []; }
  if (!names.length) return [];
  let fps = 30;
  try { fps = Number(JSON.parse(fs.readFileSync(path.join(dir, 'work', 'edit.json'), 'utf8')).fps) || 30; } catch { /* default */ }
  const at = new Map();
  for (const m of (readText(path.join(dir, 'work', 'storyboard.log'), 2_000_000) || '').matchAll(/frame (\d+) -> (f_\d+\.jpg)/gi)) at.set(m[2].toLowerCase(), Number(m[1]) / fps);
  let modified = 0;
  try { modified = fs.statSync(path.join(fdir, names[names.length - 1])).mtimeMs; } catch { /* none */ }
  return names.map((n, k) => ({ path: `work/storyboard_frames/${n}`, t: at.get(n.toLowerCase()) ?? k * 5, modified }));
}

// ---------- live preview ----------
// live/entry.tsx (the real Edit composition in a Remotion Player) bundled with the esbuild that
// ships in remotion/node_modules. Rebuilt when it or anything in remotion/src is newer than the bundle.
const LIVE_DIR = path.join(HERE, 'live');
const LIVE_JS = path.join(LIVE_DIR, 'dist', 'live.js');
let liveBuilding = null;
function newestFile(dir) {
  let t = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    t = Math.max(t, e.isDirectory() ? newestFile(f) : fs.statSync(f).mtimeMs);
  }
  return t;
}
async function liveBundle() {
  const src = Math.max(newestFile(path.join(ROOT, "remotion", "src")), fs.statSync(path.join(LIVE_DIR, 'entry.tsx')).mtimeMs);
  if (fs.existsSync(LIVE_JS) && fs.statSync(LIVE_JS).mtimeMs >= src) return LIVE_JS;
  // Built in a separate node process each time. esbuild's long-lived service inside this process
  // can die (seen 2026-11-26: "The service is no longer running"), and then every later build failed
  // until the bridge was restarted, so the live preview never loaded.
  if (!liveBuilding) {
    const mods = path.join(ROOT, 'remotion', 'node_modules');
    const opts = {
      entryPoints: [path.join(LIVE_DIR, 'entry.tsx')], bundle: true, format: 'iife', platform: 'browser', target: 'es2020',
      jsx: 'automatic', minify: true, nodePaths: [mods], define: { 'process.env.NODE_ENV': '"production"' },
      outfile: LIVE_JS, logLevel: 'silent',
    };
    const script = `const e=require(${JSON.stringify(path.join(mods, 'esbuild'))});e.build(${JSON.stringify(opts)}).then(()=>process.exit(0),(x)=>{console.error((x.errors||[]).map(r=>r.text+(r.location?' @ '+r.location.file+':'+r.location.line:'')).join('; ')||String(x));process.exit(1)})`;
    liveBuilding = new Promise((resolve, reject) => {
      execFile(process.execPath, ['-e', script], { timeout: 180000, windowsHide: true, maxBuffer: 4 << 20 }, (err, _out, errText) => {
        if (err) reject(new Error(`The live preview could not be built: ${String(errText || err.message).trim().slice(0, 600)}`));
        else resolve();
      });
    }).finally(() => { liveBuilding = null; });
  }
  await liveBuilding;
  return LIVE_JS;
}
function livePage(base) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Live preview</title>
<style>html,body,#root{margin:0;height:100%;background:#000;overflow:hidden}</style>
<script>window.remotion_staticBase=${JSON.stringify(base + '/static')};</script></head>
<body><div id="root"></div><script src="${base}/live.js"></script></body></html>`;
}

function projectDetail(id) {
  const dir = projectPath(id);
  if (!fs.existsSync(dir)) throw httpError(404, 'Project not found.');
  // Footage: raw\ plus any video/audio already sitting in the project folder itself.
  const loose = filesIn(dir, '').map((f) => ({ ...f, path: f.name })).filter((f) => f.kind === 'video' || f.kind === 'audio');
  const raw = [...filesIn(path.join(dir, 'raw'), 'raw'), ...loose].sort((a, b) => b.modified - a.modified);
  const work = filesIn(path.join(dir, 'work'), 'work');
  const out = filesIn(path.join(dir, 'out'), 'out');
  const has = (list, test) => list.some((f) => test(f.name.toLowerCase()));
  const finals = out.filter((f) => f.kind === 'video' && !/preview|phone/i.test(f.name));
  // Where the edit stands, read from the files the pipeline leaves behind.
  const steps = [
    { key: 'footage', label: 'Footage', done: raw.some((f) => f.kind === 'video') },
    { key: 'intake', label: 'Intake', done: has(work, (n) => n === 'brief.md') },
    { key: 'transcript', label: 'Transcript', done: has(work, (n) => n.endsWith('.srt') || n === 'words.json' || n === 'whisper.json') },
    { key: 'plan', label: 'Plan', done: has(work, (n) => n === 'plan.md') },
    { key: 'storyboard', label: 'Storyboard', done: has(out, (n) => n.includes('storyboard')) || has(work, (n) => n.includes('storyboard') && /\.(jpg|png)$/.test(n)) },
    { key: 'preview', label: 'Preview', done: has(out, (n) => /preview/.test(n) && /\.(mp4|mov)$/.test(n)) },
    { key: 'final', label: 'Final', done: finals.length > 0 },
  ];
  const s = readSession(dir);
  return {
    id, name: path.basename(dir), dir: realDir(dir), linked: !same(realDir(dir), dir),
    steps, raw, out,
    workImages: work.filter((f) => f.kind === 'image'),
    frames: storyboardFrames(dir),
    workText: work.filter((f) => f.kind === 'text' && !f.name.startsWith('.')).map(({ name, path: p, modified }) => ({ name, path: p, modified })),
    brief: readText(path.join(dir, 'work', 'brief.md')),
    plan: readText(path.join(dir, 'work', 'plan.md')),
    // The caption check the skill writes after the .srt (per-cue before/after table, caption_review.py).
    captionReview: (() => { const f = path.join(dir, 'work', 'caption_review.md'); const text = readText(f, 400000); return text == null ? null : { text, modified: fs.statSync(f).mtimeMs }; })(),
    session: s.sessionId || null,
    running: jobs.has(id),
    busyElsewhere: null,
  };
}

// ---------- chat log + sessions ----------
const editorDir = (dir) => path.join(dir, 'work', 'editor');
const readSession = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(editorDir(dir), 'session.json'), 'utf8')); } catch { return {}; } };
const writeSession = (dir, s) => { fs.mkdirSync(editorDir(dir), { recursive: true }); fs.writeFileSync(path.join(editorDir(dir), 'session.json'), JSON.stringify(s, null, 2)); };

function readLog(dir) {
  try {
    return fs.readFileSync(path.join(editorDir(dir), 'chat.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  } catch { return []; }
}

const listeners = new Map(); // project id -> Set<res>
function emit(id, dir, ev, persist = true) {
  const e = { at: Date.now(), ...ev };
  if (persist) {
    fs.mkdirSync(editorDir(dir), { recursive: true });
    fs.appendFileSync(path.join(editorDir(dir), 'chat.jsonl'), JSON.stringify(e) + '\n');
  }
  for (const res of listeners.get(id) || []) res.write(`data: ${JSON.stringify(e)}\n\n`);
}

// One job (AI editor turn or export) per project; different projects run at the same time, each in its own
// browser tab. Renders can overlap because public/ is only added to (each project's files sit under their own
// projects/<name>/ path) and every render has its own temp folder (tools/common.py remotion_temp).
const jobs = new Map(); // project id -> { id, kind?, child, stopped }

function toolSummary(name, input = {}) {
  const pick = input.description || input.command || input.skill || input.file_path || input.pattern || input.prompt || '';
  const s = String(pick).replace(/\s+/g, ' ').trim();
  return s.length > 140 ? s.slice(0, 140) + '…' : s;
}

// Several timelines in a project: the AI editor works on the open one only. It is told which one,
// and which files the other timelines use (it must not overwrite them: a re-cut source, say, goes
// to a new file that only this timeline points to). After the turn, any such file that changed is
// reported in the chat.
function timelineGuard(id, dir) {
  const st = readState(dir).timelines;
  if (!st || !Array.isArray(st.list) || st.list.length < 2) return null;
  const open = st.list.find((t) => t.name === st.active);
  const c = propsFor(dir);
  const files = new Map(); // full path -> timeline names
  for (const t of st.list) {
    if (t === open) continue;
    const d = path.join(tlRoot(dir), t.slot);
    for (const n of TL_FILES()) {
      let props;
      try { props = JSON.parse(fs.readFileSync(path.join(d, n), 'utf8')); } catch { continue; }
      const walk = (o) => {
        if (Array.isArray(o)) o.forEach(walk);
        else if (o && typeof o === 'object') Object.values(o).forEach(walk);
        else if (typeof o === 'string' && /^(projects|assets)\//.test(o)) {
          const full = path.join(ROOT, ...o.split('/'));
          if (fs.existsSync(full)) files.set(full, [...new Set([...(files.get(full) || []), t.name])]);
        }
      };
      walk(props);
    }
  }
  const protect = [...files.entries()].map(([full, names]) => { const s0 = fs.statSync(full); return { full, names, mtime: s0.mtimeMs, size: s0.size }; });
  const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');
  const others = st.list.filter((t) => t !== open).map((t) => `"${t.name}"`).join(', ');
  const note = `\n\nTIMELINES: this project has ${st.list.length} timelines (versions of the edit). You are editing ONLY the open one, "${open?.name}", whose edit is work/${c ? path.basename(c.file) : 'edit.json'}. `
    + `The others (${others}) are saved in work/editor/timelines/: never read, change, restore or switch to them, and never touch work/editor/timelines/. `
    + (protect.length ? `These files are used by the other timelines, so do not overwrite, re-encode, rename or delete them: ${protect.slice(0, 40).map((x) => rel(x.full)).join(', ')}. `
      + `If this change needs a different version of one of them (for example re-cutting the source video, or a new music trim), write it to a NEW file name (e.g. add "-${tlSlug(open?.name || 'tl').replace(/\s+/g, '-').toLowerCase()}" to the name) and point only work/${c ? path.basename(c.file) : 'edit.json'} at it.` : '');
  return { name: open?.name, note, protect };
}

// Messages sent while this video's editor (or an export) is busy wait here, in order, and each runs as
// its own turn as soon as the video is free. Kept in work/editor/queue.json so a bridge restart keeps them.
const queueFile = (dir) => path.join(editorDir(dir), 'queue.json');
function readQueue(dir) { try { const q = JSON.parse(fs.readFileSync(queueFile(dir), 'utf8')); return Array.isArray(q) ? q : []; } catch { return []; } }
function writeQueue(id, dir, q) {
  fs.mkdirSync(editorDir(dir), { recursive: true });
  if (q.length) fs.writeFileSync(queueFile(dir), JSON.stringify(q, null, 2)); else fs.rmSync(queueFile(dir), { force: true });
  emit(id, dir, { kind: 'queue', items: q }, false);
}
function enqueue(id, text) {
  const dir = projectPath(id);
  const q = readQueue(dir);
  if (q.length >= 50) throw httpError(400, 'There are already 50 messages waiting for this video.');
  q.push({ qid: crypto.randomUUID(), text, at: Date.now() });
  writeQueue(id, dir, q);
}
function unqueue(id, qid) {
  const dir = projectPath(id);
  writeQueue(id, dir, readQueue(dir).filter((m) => m.qid !== qid));
}
// The next waiting message, once nothing runs on this video.
function drainQueue(id) {
  setTimeout(() => {
    if (jobs.has(id)) return;
    let dir;
    try { dir = projectPath(id); } catch { return; }
    const q = readQueue(dir);
    if (!q.length) return;
    const next = q.shift();
    writeQueue(id, dir, q);
    try { runTurn(id, next.text); } catch (e) { emit(id, dir, { kind: 'error', text: `A waiting message could not be sent: ${e.message}` }); }
  }, 800);
}

// The chat's progress bar: steps the AI reports with [[progress k/N: label]] markers (or a TodoWrite list),
// plus how long this video's changes usually take, so the page can estimate before the first marker.
const PROGRESS_RE = /\[\[\s*progress\s+(\d+)\s*\/\s*(\d+)\s*(?::\s*([^\]]*?))?\s*\]\]/gi;
function typicalSeconds(dir) {
  const secs = readLog(dir).filter((e) => e.kind === 'done' && e.seconds > 0).slice(-20).map((e) => e.seconds).sort((a, b) => a - b);
  return secs.length ? secs[Math.floor(secs.length / 2)] : 180;
}
function setProgress(id, dir, me, patch) {
  me.progress = { ...me.progress, ...patch };
  emit(id, dir, { kind: 'progress', ...me.progress }, false);
}

// A render the AI starts itself (npx remotion render ... > work/render.log) is the longest part of a turn,
// and its own log says exactly how far it is. While a turn runs, the newest work/*.log written since the
// turn began is read every 2 s: "Bundling 40%", "Rendered 292/1727, time remaining: 15m 46s", "Encoded 900/1727".
// The page shows that (frames and Remotion's time left) instead of the AI's step markers.
const toSecs = (s) => {
  const m = String(s || '').match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m(?!s))?\s*(?:(\d+)\s*s)?/);
  if (!m || !(m[1] || m[2] || m[3])) return null;
  return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
};
function readRenderProgress(dir, since) {
  const work = path.join(dir, 'work');
  let newest = null;
  try {
    for (const f of fs.readdirSync(work)) {
      if (!f.endsWith('.log')) continue;
      const full = path.join(work, f);
      const st = fs.statSync(full);
      if (st.mtimeMs < since || Date.now() - st.mtimeMs > 45000) continue; // not this turn's, or finished
      if (!newest || st.mtimeMs > newest.st.mtimeMs) newest = { full, st };
    }
  } catch { return null; }
  if (!newest) return null;
  const len = Math.min(newest.st.size, 16384);
  const b = Buffer.alloc(len);
  try { const fd = fs.openSync(newest.full, 'r'); fs.readSync(fd, b, 0, len, newest.st.size - len); fs.closeSync(fd); } catch { return null; }
  const lines = b.toString('utf8').split(/[\r\n]+/).filter(Boolean).reverse();
  for (const l of lines) {
    const c = l.match(/^\[cloud\] (.+?) (\d+)%$/);
    if (c) return { phase: 'cloud', stage: c[1], done: Number(c[2]), total: 100, eta: null, at: Date.now() };
    if (/^\[cloud\] (wrote|render failed|stills failed)/.test(l)) return null;
    let m = l.match(/Encoded (\d+)\/(\d+)/);
    if (m) return { phase: 'encoding', done: Number(m[1]), total: Number(m[2]), eta: null, at: Date.now() };
    m = l.match(/Rendered (\d+)\/(\d+)(?:,\s*time remaining:\s*(.+))?/);
    if (m) return { phase: 'rendering', done: Number(m[1]), total: Number(m[2]), eta: toSecs(m[3]), at: Date.now() };
    m = l.match(/Bundling (\d+)%/);
    if (m) return { phase: 'bundling', done: Number(m[1]), total: 100, eta: null, at: Date.now() };
    if (/EXIT \d+/.test(l)) return null;
  }
  return null;
}
function watchRender(id, dir, me) {
  const since = me.progress?.started || Date.now();
  let last = '';
  me.renderTimer = setInterval(() => {
    const r = readRenderProgress(dir, since);
    const key = r ? `${r.phase}${r.done}/${r.total}/${r.eta}` : '';
    if (key === last) return;
    last = key;
    setProgress(id, dir, me, { render: r });
  }, 2000);
}

// Lambda cost of the cloud renders a turn ran: lambda-render-cli.mjs ends with "[cloud] wrote … cost $0.097".
function cloudCost(dir, since) {
  let cost = 0, renders = 0;
  try {
    for (const f of fs.readdirSync(path.join(dir, 'work'))) {
      if (!f.endsWith('.log')) continue;
      const full = path.join(dir, 'work', f);
      if (fs.statSync(full).mtimeMs < since) continue;
      for (const m of fs.readFileSync(full, 'utf8').matchAll(/\[cloud\] wrote .*?cost \$([\d.]+)/g)) { cost += Number(m[1]) || 0; renders++; }
    }
  } catch {}
  return { cost: Math.round(cost * 1000) / 1000, renders };
}
const usageLive = (id, dir) => (u) => emit(id, dir, { kind: 'usage-live', ...u }, false);

function runTurn(id, text) {
  const dir = projectPath(id);
  if (jobs.has(id)) throw busyError(id);
  const session = readSession(dir);
  const guard = timelineGuard(id, dir);
  const args = ['-p', text, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--allowedTools', ...ALLOWED_TOOLS, '--settings', RENDER_GUARD, '--append-system-prompt', notePaths(systemNote(id)) + (guard?.note || '')];
  if (session.sessionId) args.push('--resume', session.sessionId);

  emit(id, dir, { kind: 'user', text });
  if (guard) emit(id, dir, { kind: 'note', text: `Editing the timeline "${guard.name}" only; the other timelines are left as they are.` });
  const child = spawn(findClaude(), args, { cwd: ROOT, env: cleanEnv(), windowsHide: true, detached: OWN_GROUP });
  const me = { id, child, stopped: false };
  jobs.set(id, me);
  emit(id, dir, { kind: 'state', running: true }, false);
  setProgress(id, dir, me, { done: 0, total: 0, label: '', started: Date.now(), typical: typicalSeconds(dir), render: null });
  watchRender(id, dir, me);
  me.usage = watchUsage(`turn:${id}`, { root: () => me.child?.pid, onTick: usageLive(id, dir) });

  let buf = '';
  let sawResult = false;
  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      let m;
      try { m = JSON.parse(line); } catch { continue; }
      if (m.type === 'system' && m.subtype === 'init' && m.session_id) {
        writeSession(dir, { ...readSession(dir), sessionId: m.session_id, updated: Date.now() });
      } else if (m.type === 'assistant' && !m.parent_tool_use_id) {
        if (!m.error) for (const b of m.message?.content || []) {
          if (b.type === 'text' && b.text.trim()) {
            let last = null;
            for (const m of b.text.matchAll(PROGRESS_RE)) last = m;
            if (last) {
              const total = Math.max(1, Number(last[2])), done = Math.min(total, Number(last[1]));
              setProgress(id, dir, me, { done, total, label: (last[3] || '').trim().slice(0, 120), marked: true });
            }
            const clean = b.text.replace(PROGRESS_RE, '').replace(/\n{3,}/g, '\n\n').trim();
            if (clean) emit(id, dir, { kind: 'assistant', text: clean });
          } else if (b.type === 'tool_use') {
            emit(id, dir, { kind: 'tool', name: b.name, text: toolSummary(b.name, b.input) });
            if (b.name === 'TodoWrite' && Array.isArray(b.input?.todos) && b.input.todos.length && !me.progress?.marked) {
              const todos = b.input.todos, cur = todos.find((t) => t.status === 'in_progress');
              setProgress(id, dir, me, { done: todos.filter((t) => t.status === 'completed').length, total: todos.length, label: String(cur?.activeForm || cur?.content || '').slice(0, 120) });
            }
          }
        }
        if (m.error) emit(id, dir, { kind: 'error', text: authHint(m.message?.content?.[0]?.text || m.error) });
      } else if (m.type === 'result') {
        sawResult = true;
        // Claude's own time this turn: duration_api_ms is the time spent waiting on the model (thinking
        // and writing, sub-agents included), as opposed to the tools it ran. Shown in the usage table.
        me.claude = { secs: Math.round((m.duration_api_ms || 0) / 1000), turns: Number(m.num_turns) || 0 };
        if (me.progress?.total) setProgress(id, dir, me, { done: me.progress.total, label: 'Done' });
        emit(id, dir, { kind: 'done', ok: !m.is_error, cost: m.total_cost_usd ?? null, seconds: Math.round((m.duration_ms || 0) / 1000) });
      }
    }
  });
  let err = '';
  child.stderr.on('data', (c) => { err = (err + c.toString('utf8')).slice(-4000); });
  child.on('error', (e) => emit(id, dir, { kind: 'error', text: `Could not start Claude Code: ${e.message}` }));
  child.on('close', (code) => {
    clearInterval(me.renderTimer);
    const use = me.usage.stop();
    emit(id, dir, { kind: 'usage', label: 'This turn', ...use, lambda: { ...use.lambda, ...cloudCost(dir, me.progress?.started || 0) }, ...(me.claude ? { claude: me.claude } : {}) });
    const stopped = me.stopped;
    if (jobs.get(id) === me) jobs.delete(id);
    if (!sawResult) emit(id, dir, stopped ? { kind: 'note', text: 'Stopped.' } : { kind: 'error', text: `The editor stopped unexpectedly (exit ${code}). ${err.trim().split('\n').slice(-3).join(' ')}` });
    // Did the turn change a file another timeline uses?
    if (guard?.protect.length) {
      const hit = guard.protect.filter((x) => { try { const s1 = fs.statSync(x.full); return s1.mtimeMs !== x.mtime || s1.size !== x.size; } catch { return true; } });
      if (hit.length) emit(id, dir, { kind: 'error', text: `Heads up: this change also changed ${hit.map((x) => `${path.basename(x.full)} (used by ${x.names.join(', ')})`).join('; ')}. Check those timelines, or ask the AI editor to put the old version back for them.` });
    }
    emit(id, dir, { kind: 'state', running: false }, false);
    drainQueue(id);
  });
}

const authHint = (t) => /not logged in|login/i.test(t)
  ? 'The editor is not signed in to Claude yet. Use "Sign in with Claude" at the top of this page, then send your message again.'
  : t;

// ---------- sign-in (claude auth status / login / logout, driven from the page) ----------
function authStatus() {
  return new Promise((resolve) => {
    execFile(findClaude(), ['auth', 'status'], { env: cleanEnv(), windowsHide: true, timeout: 30000 }, (err, stdout) => {
      try {
        const j = JSON.parse(stdout);
        resolve({ loggedIn: !!j.loggedIn, method: j.authMethod || null, email: j.email || j.account?.email || j.emailAddress || null, expires: j.loginExpiresAt || null });
      } catch {
        resolve({ loggedIn: false, method: null, email: null, expires: null, error: (err?.message || 'Could not read the sign-in status.').slice(0, 300) });
      }
    });
  });
}

// One sign-in at a time. `claude auth login` prints a link, opens the browser, and
// finishes by itself when the browser sign-in returns to it; if the page shows a code
// instead, the code is pasted back through POST /api/auth/code.
let login = null; // { child, url, state: 'waiting'|'done'|'failed', message }
function startLogin(kind) {
  if (login?.state === 'waiting') return Promise.resolve(login);
  const args = ['auth', 'login', kind === 'console' ? '--console' : '--claudeai'];
  const child = spawn(findClaude(), args, { env: cleanEnv(), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const l = { child, url: null, state: 'waiting', message: '' };
  login = l;
  let out = '';
  const take = (d) => {
    out = (out + d.toString('utf8')).slice(-4000);
    const m = out.match(/https:\/\/\S+/);
    if (m && !l.url) l.url = m[0];
  };
  child.stdout.on('data', take);
  child.stderr.on('data', take);
  child.on('error', (e) => { l.state = 'failed'; l.message = e.message; });
  child.on('close', (code) => {
    if (l.state !== 'waiting') return;
    l.state = code === 0 ? 'done' : 'failed';
    if (code === 0 && !CLOUD) stories.signedIn(); // failed stories are tried again straight away
    l.message = code === 0 ? '' : (out.replace(/https:\/\/\S+/g, '').trim().split('\n').slice(-2).join(' ') || `Sign-in stopped (exit ${code}).`);
  });
  // Answer once the link is known (or after a few seconds).
  return new Promise((resolve) => {
    const started = Date.now();
    const t = setInterval(() => {
      if (l.url || l.state !== 'waiting' || Date.now() - started > 15000) { clearInterval(t); resolve(l); }
    }, 200);
  });
}
const loginView = () => (login ? { state: login.state, url: login.url, message: login.message } : { state: 'idle', url: null, message: '' });

function busyError(id) {
  if (jobs.get(id)?.kind === 'export') return httpError(409, 'An export of this video is running. Wait for it, or cancel it in Export.');
  return httpError(409, 'The editor is still working on this video. Wait, or press Stop.');
}

// ---------- export (no AI: the same render the skill uses, run directly) ----------
// final   -> out/<name>.mp4                 1080p, crf 14, x264 slow, jpeg quality 100 (skill: "Render finals with …")
// An export and its "(2)", "(3)"… copies (saved when the old file was open in a player): the newest one.
function newestCopy(file) {
  const dirn = path.dirname(file), ext = path.extname(file), base = path.basename(file, ext);
  const ok = (n) => n === base + ext || (n.startsWith(base + ' (') && n.endsWith(')' + ext) && /^\d+$/.test(n.slice(base.length + 2, -1 - ext.length)));
  let best = null;
  try {
    for (const n of fs.readdirSync(dirn)) {
      if (!ok(n)) continue;
      const f = path.join(dirn, n), m = fs.statSync(f).mtimeMs;
      if (!best || m > best.m) best = { f, m };
    }
  } catch { /* no out/ yet */ }
  return best ? best.f : null;
}

// preview -> out/<name> - phone preview.mp4 720p, bitrate picked to stay under 30 MB (skill: phone review copy)
// The preview re-uses the final when it is newer than the edit props; otherwise it renders first.
const exportState = new Map(); // id -> { mode, state: 'running'|'done'|'failed'|'cancelled', stage, pct, file, size, error, started }

function which(name) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}

// Which props file is the edit, and which composition renders it: work/edit.json ("Edit"),
// work/promo.json ("Promo") or work/testimonial.json ("Testimonial"), the newest one. An edit.json
// with only footage cuts (no graphics or captions) never wins over a layout file: it is the timeline
// the page made from the footage, and saving a colour grade there must not hide the real edit.
const LAYOUTS = [['edit.json', 'Edit'], ['promo.json', 'Promo'], ['testimonial.json', 'Testimonial'], ['alumni.json', 'AlumniStory'], ['story.json', 'Story']];
function bareEdit(file) {
  try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    return !Object.entries(d).some(([k, v]) => k !== 'segments' && Array.isArray(v) && v.length);
  } catch { return false; }
}
function propsFor(dir) {
  const all = LAYOUTS
    .map(([n, comp]) => ({ file: path.join(dir, 'work', n), comp }))
    .filter((p) => fs.existsSync(p.file))
    .sort((a, b) => fs.statSync(b.file).mtimeMs - fs.statSync(a.file).mtimeMs);
  const pick = all.length > 1 && all[0].comp === 'Edit' && bareEdit(all[0].file) ? all[1] : all[0] || null;
  // A paper-animation edit.json (Chintu, LieBalloon) names its own composition; the timeline still edits it.
  if (pick && pick.comp === 'Edit') {
    try { const c = JSON.parse(fs.readFileSync(pick.file, 'utf8')).composition; if (typeof c === 'string' && /^[A-Za-z][\w-]*$/.test(c)) return { ...pick, comp: c }; } catch {}
  }
  return pick;
}
const oneSource = (c) => !!c && (c.comp === 'Testimonial' || c.comp === 'AlumniStory');
// Timeline changes from the page write work/edit.json (one-source layouts have their own, layoutEdit).
function editLayoutOnly(dir) {
  const p = propsFor(dir);
  if (p && p.comp !== 'Edit' && path.basename(p.file) !== 'edit.json') throw httpError(400, `This video uses the ${p.comp} layout (work/${path.basename(p.file)}), which the timeline can show but not change. Ask the AI editor to make this change.`);
}

// Same as tools/render.py stage_public(): hard-link every projects/… or assets/… file the props name into public/.
function stagePublic(props) {
  // Added to, never cleared: another project may be rendering from it right now.
  const pub = path.join(ROOT, 'public');
  fs.mkdirSync(pub, { recursive: true });
  const found = new Set();
  const walk = (o) => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === 'object') Object.values(o).forEach(walk);
    else if (typeof o === 'string') { const s = o.replace(/\\/g, '/'); if (s.startsWith('projects/') || s.startsWith('assets/')) found.add(s); }
  };
  walk(props);
  for (const rel of found) {
    const src = path.join(ROOT, ...rel.split('/'));
    const dst = path.join(pub, ...rel.split('/'));
    if (!fs.existsSync(src)) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    try { const a = fs.statSync(src), b = fs.statSync(dst); if (a.ino && a.ino === b.ino && a.dev === b.dev) continue; } catch {}
    try { fs.rmSync(dst, { force: true }); } catch {}
    try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
  }
}

function probeSeconds(file) {
  const r = spawnSync(which('ffprobe') || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8', windowsHide: true });
  return Number(r.stdout.trim()) || 0;
}

// The line that says what went wrong in a failed render's output: Remotion prints a code listing
// ("16056 │ throw new Error(...)") after the error, so its last lines say nothing. Colours and listing
// lines are dropped and the last "Error" line is kept, with the line after it.
function errorLine(tail) {
  const lines = String(tail).replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/).map((l) => l.trim())
    .filter((l) => l && !/│|^\d+\s*\|/.test(l) && !/^at\s/.test(l) && !/^[-=─━]+$/.test(l));
  const os1 = lines.filter((l) => /os error \d+|\(os error|Error: /i.test(l)).pop();
  if (os1) return os1.slice(0, 600);
  let i = -1;
  for (let k = lines.length - 1; k >= 0; k--) if (/error|failed|cannot|could not|not found|ENOENT|EBUSY|EPERM/i.test(lines[k])) { i = k; break; }
  const pick = i >= 0 ? lines.slice(Math.max(0, i - 1), i + 2) : lines.slice(-3);
  return pick.join(' ').slice(0, 600);
}

const renderingNow = new Set(); // exports rendering with Remotion right now (memory: see startExport's render)

function startExport(id, mode, opts = {}) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const p = propsFor(dir);
  if (!p) throw httpError(400, 'Nothing to export yet: the edit (work/edit.json) has not been built. Make the 1st draft first.');
  const name = path.basename(dir);
  const outDir = path.join(dir, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const finalFile = path.join(outDir, `${name}.mp4`);
  const previewFile = path.join(outDir, `${name} - phone preview.mp4`);
  const tmpDir = editorDir(dir);
  fs.mkdirSync(tmpDir, { recursive: true });

  const st = { mode, state: 'running', stage: 'Starting', pct: 0, file: null, size: null, error: null, started: Date.now() };
  exportState.set(id, st);
  // job.child is swapped per step so Stop (taskkill /T) always hits the running process.
  const me = { id, kind: 'export', child: null, stopped: false, cloud: false, cloudCost: 0 };
  jobs.set(id, me);
  me.usage = watchUsage(`export:${id}`, { root: () => me.child?.pid, cloud: () => me.cloud, onTick: usageLive(id, dir) });
  const runTemp = path.join(os.tmpdir(), `edrun-export-${process.pid}-${Date.now()}`);
  fs.mkdirSync(runTemp, { recursive: true });
  const runEnv = { ...process.env, TEMP: runTemp, TMP: runTemp, EDRUN_DIR: runTemp, EDRUN_BASE: os.tmpdir() };

  const step = (cmd, args, opts, onLine) => new Promise((ok, bad) => {
    if (me.stopped) return bad(new Error('cancelled'));
    const child = spawn(cmd, args, { windowsHide: true, detached: OWN_GROUP, ...opts });
    me.child = child;
    let tail = '', buf = '';
    const take = (d) => {
      const s = d.toString('utf8');
      tail = (tail + s).slice(-3000);
      buf += s;
      const lines = buf.split(/\r?\n|\r/);
      buf = lines.pop();
      for (const l of lines) if (l.trim()) onLine?.(l.trim());
    };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    child.on('error', bad);
    child.on('close', (code) => {
      if (me.stopped) return bad(new Error('cancelled'));
      if (code === 0) return ok();
      fs.writeFileSync(path.join(tmpDir, 'last-export-error.log'), tail); // the whole tail, for a closer look
      bad(new Error(errorLine(tail) || `exit ${code}`));
    });
  });

  // Remotion: "Bundling…", then "Rendered 120/5600" style progress.
  // Memory: one full-quality render takes most of this PC's 16 GB; two at the default settings ran it out
  // (seen 2026-12-05: free RAM at 0.2 GB, then a Remotion "OpenedVideoManager::get_frame_id" read error).
  // So a render that starts while other exports run uses fewer browser tabs and a smaller video cache,
  // and a render that fails that way is tried once more on the lightest settings.
  const lightArgs = (level) => {
    if (level === 0) return [];
    const half = Math.max(1, Math.floor(os.cpus().length / 2));
    const conc = level >= 2 ? 2 : Math.max(2, Math.floor(half / Math.max(2, renderingNow.size)));
    return [`--concurrency=${conc}`, `--offthreadvideo-cache-size-in-bytes=${(level >= 2 ? 256 : 512) * 1024 * 1024}`];
  };
  const renderOnce = (target, extra, from, to, level) => {
    st.stage = 'Bundling the edit';
    const rem = path.join(ROOT, 'remotion');
    stagePublic(JSON.parse(fs.readFileSync(p.file, 'utf8')));
    // The CLI through node directly (no shell), so paths with spaces stay one argument.
    return step(process.execPath, [path.join(rem, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'), 'render', 'src/index.ts', p.comp, target, `--props=${p.file}`, ...extra, ...lightArgs(level)], { cwd: rem, env: runEnv }, (l) => {
      const m = l.match(/(Rendered|Rendering|Encoded|Encoding|Stitching)\D*?(\d+)\s*\/\s*(\d+)/i);
      if (m) { st.stage = /encod|stitch/i.test(m[1]) ? 'Encoding' : 'Rendering frames'; st.pct = from + (to - from) * (Number(m[2]) / Math.max(1, Number(m[3]))); }
    });
  };
  const render = async (target, extra, from, to) => {
    // Remotion Lambda when set up (.env): the footage the edit uses is uploaded once, the render runs
    // on AWS and the file comes back here. If the cloud render fails, it renders on this PC instead.
    const LAMBDA = lambdaConfig();
    if (LAMBDA && lambdaSupports(extra)) {
      me.cloud = true;
      try {
        const done = await renderOnLambda({
          cfg: LAMBDA, root: ROOT, comp: p.comp, props: JSON.parse(fs.readFileSync(p.file, 'utf8')), extra, target,
          onProgress: (stage, frac) => { st.stage = stage; st.pct = from + (to - from) * frac; },
          stopped: () => me.stopped,
        });
        st.where = 'cloud';
        me.cloudCost += Number(String(done?.costs || '').replace(/[^\d.]/g, '')) || 0;
        return;
      } catch (e) {
        if (me.stopped || e.noFallback) throw e;
        console.error('Cloud render failed, rendering on this PC:', e);
        st.note = `The cloud render failed (${String(e.message || e).slice(0, 200)}), so it was rendered on this PC.`;
        st.pct = from;
      } finally { me.cloud = false; }
    }
    st.where = 'local';
    renderingNow.add(me);
    try {
      const level = renderingNow.size > 1 || os.freemem() < 5 * 1024 ** 3 ? 1 : 0;
      try { await renderOnce(target, extra, from, to, level); }
      catch (e) {
        if (me.stopped) throw e;
        st.stage = 'Retrying with less memory';
        st.pct = from;
        await renderOnce(target, extra, from, to, 2);
      }
    } finally { renderingNow.delete(me); }
  };

  // ffmpeg 720p copy under 30 MB. Bitrate from the length: 28 MB total, 96 kb/s audio, video capped at 1500 kb/s.
  const compress = (src) => {
    const secs = probeSeconds(src) || 180;
    const v = Math.max(250, Math.min(1500, Math.floor((28 * 8 * 1024) / secs - 96)));
    st.stage = 'Making the small copy';
    const tmp = path.join(tmpDir, 'export_preview.mp4');
    return step(which('ffmpeg') || 'ffmpeg', ['-y', '-i', src, '-vf', 'scale=-2:720', '-c:v', 'libx264', '-preset', 'medium', '-b:v', `${v}k`, '-maxrate', `${Math.round(v * 1.35)}k`, '-bufsize', `${v * 2}k`,
      '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-progress', 'pipe:1', '-nostats', tmp], {}, (l) => {
      const m = l.match(/^out_time_us=(\d+)/);
      if (m) st.pct = 70 + 30 * Math.min(1, Number(m[1]) / 1e6 / secs);
    }).then(() => place(tmp, previewFile));
  };

  // Put a finished render in place. On Windows the old copy can be open in a player, which
  // blocks the replace: retry for a few seconds, then save beside it as "name (2).mp4" so the
  // render is never lost. Returns the path used.
  const place = async (tmp, target) => {
    for (let i = 0; i < 8; i++) {
      try { fs.renameSync(tmp, target); return target; }
      catch (e) { if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; await new Promise((r) => setTimeout(r, 600)); }
    }
    const ext = path.extname(target), base = target.slice(0, -ext.length);
    for (let n = 2; n < 100; n++) {
      const alt = `${base} (${n})${ext}`;
      try { fs.renameSync(tmp, alt); st.note = `The old ${path.basename(target)} is open in a player, so this one was saved as ${path.basename(alt)}.`; return alt; }
      catch (e) { if (!['EPERM', 'EBUSY', 'EACCES', 'EEXIST'].includes(e.code)) throw e; }
    }
    throw new Error(`Could not save the export: ${path.basename(target)} is open in another program. Close it and export again.`);
  };

  const finalFresh = () => { const f = newestCopy(finalFile); return !!f && fs.statSync(f).mtimeMs > fs.statSync(p.file).mtimeMs; };
  const hq = ['--codec=h264', '--crf=14', '--x264-preset=slow', '--jpeg-quality=100', '--scale=1'];
  // More formats (after OpenReel Video's export options): codec, resolution, quality, frame rate,
  // audio only and image sequences. Saved as out/<name> - <format>.<ext>.
  const FORMATS = {
    'mp4-h264': { args: ['--codec=h264'], ext: 'mp4', label: 'H.264', crf: true },
    'mp4-h265': { args: ['--codec=h265'], ext: 'mp4', label: 'H.265', crf: true },
    'webm-vp9': { args: ['--codec=vp9'], ext: 'webm', label: 'VP9', crf: true },
    'webm-vp8': { args: ['--codec=vp8'], ext: 'webm', label: 'VP8', crf: true },
    'webm-av1': { args: ['--codec=h264', '--crf=12'], ext: 'webm', label: 'AV1', av1: true },
    'mov-prores-proxy': { args: ['--codec=prores', '--prores-profile=proxy'], ext: 'mov', label: 'ProRes Proxy' },
    'mov-prores-lt': { args: ['--codec=prores', '--prores-profile=light'], ext: 'mov', label: 'ProRes LT' },
    'mov-prores-standard': { args: ['--codec=prores', '--prores-profile=standard'], ext: 'mov', label: 'ProRes' },
    'mov-prores-hq': { args: ['--codec=prores', '--prores-profile=hq'], ext: 'mov', label: 'ProRes HQ' },
    'mov-prores-4444': { args: ['--codec=prores', '--prores-profile=4444'], ext: 'mov', label: 'ProRes 4444' },
    gif: { args: ['--codec=gif', '--every-nth-frame=2'], ext: 'gif', label: 'GIF' },
    mp3: { args: ['--codec=mp3'], ext: 'mp3', label: 'audio', audio: true },
    wav: { args: ['--codec=wav'], ext: 'wav', label: 'audio', audio: true },
    aac: { args: ['--codec=aac'], ext: 'aac', label: 'audio', audio: true },
    'png-seq': { args: ['--sequence', '--image-format=png'], ext: '', label: 'PNG frames', seq: true },
    'jpeg-seq': { args: ['--sequence', '--image-format=jpeg', '--jpeg-quality=95'], ext: '', label: 'JPEG frames', seq: true },
  };

  (async () => {
    if (mode === 'custom') {
      const F = FORMATS[opts.format];
      if (!F) throw new Error('Unknown format.');
      const props = JSON.parse(fs.readFileSync(p.file, 'utf8'));
      const portrait = props.format === '9:16' || ['Testimonial', 'AlumniStory'].includes(p.comp); // the other layouts (Edit, Promo, Story, Guide, paper stories) are 16:9 unless format says 9:16
      // Remotion needs whole pixels, so it renders at 2x, 1x or 0.5x (short side 2160, 1080 or 540) and
      // ffmpeg resizes to the exact size asked for (1440p, 720p, 480p). Frames and GIFs keep the render size.
      const target = { '2160': 2160, '1440': 1440, '1080': 1080, '720': 720, '480': 480 }[opts.res] || null;
      const rscale = target ? (target > 1080 ? 2 : target > 540 ? 1 : 0.5) : 1;
      const resize = !!target && target !== 1080 * rscale && !F.seq && !F.audio && F.ext !== 'gif';
      const extra = [...F.args, `--scale=${rscale}`];
      if (F.crf && opts.bitrate && /^\d{1,3}(\.\d)?[KM]$/i.test(opts.bitrate)) extra.push(`--video-bitrate=${opts.bitrate}`);
      else if (F.crf && Number.isFinite(Number(opts.crf))) extra.push(`--crf=${Math.round(Math.max(0, Math.min(51, Number(opts.crf))))}`);
      const suffix = opts.res && opts.res !== 'source' ? ` ${opts.res}p` : '';
      const label = `${F.label}${suffix}${opts.fps ? ` ${opts.fps}fps` : ''}`;
      if (F.seq) {
        const folder = path.join(outDir, `${name} - ${label}`);
        fs.rmSync(folder, { recursive: true, force: true });
        await render(folder, extra, 0, 100);
        st.file = `out/${path.basename(folder)}`;
        st.size = fs.readdirSync(folder).reduce((n, f) => n + fs.statSync(path.join(folder, f)).size, 0);
      } else {
        const tmp = path.join(tmpDir, `export_custom.${F.av1 ? 'mp4' : F.ext}`);
        await render(tmp, extra, 0, F.av1 || resize || opts.fps ? 75 : 100);
        let src = tmp;
        const fps = Number(opts.fps);
        if (F.av1 || resize || (fps && !F.audio && F.ext !== 'gif')) {
          // AV1 (Remotion does not encode it) and frame-rate changes: one ffmpeg pass.
          st.stage = F.av1 ? 'Encoding AV1' : resize ? `Resizing to ${target}p` : 'Changing the frame rate';
          const out2 = path.join(tmpDir, `export_custom2.${F.ext}`);
          const v = F.av1 ? ['-c:v', 'libsvtav1', '-crf', '32', '-preset', '8', '-c:a', 'libopus', '-b:a', '160k']
            : F.ext === 'mov' ? ['-c:v', 'prores_ks', '-c:a', 'copy'] : F.ext === 'webm' ? ['-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-c:a', 'libopus']
            : [...(F.label === 'H.265' ? ['-c:v', 'libx265', '-crf', '20', '-tag:v', 'hvc1'] : ['-c:v', 'libx264', '-crf', '16']), '-c:a', 'copy'];
          const secs = probeSeconds(src) || 60;
          const vf = resize ? ['-vf', portrait ? `scale=${target}:-2:flags=lanczos` : `scale=-2:${target}:flags=lanczos`] : [];
          await step(which('ffmpeg') || 'ffmpeg', ['-y', '-i', src, ...vf, ...(fps ? ['-r', String(fps)] : []), ...v, '-progress', 'pipe:1', '-nostats', out2], {}, (l) => {
            const m = l.match(/^out_time_us=(\d+)/);
            if (m) st.pct = 75 + 25 * Math.min(1, Number(m[1]) / 1e6 / secs);
          });
          fs.rmSync(src, { force: true });
          src = out2;
        }
        const saved = await place(src, path.join(outDir, `${name} - ${label}.${F.ext}`));
        st.file = `out/${path.basename(saved)}`;
        st.size = fs.statSync(saved).size;
      }
      st.pct = 100; st.state = 'done'; st.stage = 'Done';
      return;
    }
    if (mode === 'final') {
      const tmp = path.join(tmpDir, 'export_final.mp4');
      await render(tmp, hq, 0, 100);
      st.file = `out/${path.basename(await place(tmp, finalFile))}`;
    } else {
      let src = newestCopy(finalFile) || finalFile;
      if (!finalFresh()) {
        src = path.join(tmpDir, 'export_render.mp4');
        await render(src, ['--codec=h264', '--crf=18', '--scale=1'], 0, 70);
      } else st.pct = 70;
      const saved = await compress(src);
      if (src.startsWith(tmpDir)) fs.rmSync(src, { force: true });
      st.file = `out/${path.basename(saved)}`;
    }
    st.size = fs.statSync(path.join(dir, ...st.file.split('/'))).size;
    st.pct = 100;
    st.state = 'done';
    st.stage = 'Done';
  })().catch((e) => {
    st.state = me.stopped ? 'cancelled' : 'failed';
    st.error = me.stopped ? null : String(e.message || e).slice(0, 600);
    st.stage = me.stopped ? 'Cancelled' : 'Failed';
    for (const f of fs.readdirSync(tmpDir)) if (/^export_/.test(f)) fs.rmSync(path.join(tmpDir, f), { force: true });
  }).finally(() => {
    if (jobs.get(id) === me) jobs.delete(id);
    const use = me.usage.stop();
    emit(id, dir, { kind: 'usage', label: mode === 'preview' ? 'Export: preview' : mode === 'final' ? 'Export: final' : 'Export', ...use, lambda: { ...use.lambda, cost: Math.round(me.cloudCost * 1000) / 1000, renders: st.where === 'cloud' ? 1 : 0 } });
    drainQueue(id);
    st.ended = Date.now();
    try { fs.rmSync(runTemp, { recursive: true, force: true }); } catch {}
    // Same clean-up render.py does after a render (Remotion temp files fill C:).
    spawn(which('python') || 'python', ['-c', 'from common import clean_remotion_temp; clean_remotion_temp()'], { cwd: path.join(ROOT, 'tools'), env: runEnv, windowsHide: true }).on('error', () => {});
  });
  return st;
}

// ---------- drag and drop onto the timeline ----------
// Writes the dropped file straight into work/edit.json (the props the "Edit" composition renders):
//   V1 + video        -> a footage cut inserted at the nearest cut; everything timed after it moves later
//   V2 + video/image  -> a B-roll cutaway (full frame) starting where it was dropped
//   A1 + audio        -> a sound effect at that point (15 s or shorter), else the music bed
// Every change first saves the previous edit.json in work/editor/history, so it can be undone.
const EDIT_DEFAULTS = (id) => ({
  project: id, format: '16:9', fps: 30, durationInFrames: 0,
  segments: [], zooms: [], captions: [], highlights: [], titles: [], lowerThirds: [],
  splitScreens: [], cards: [], listCards: [], statCards: [], screenshots: [], slides: [], sfx: [], music: null, grade: {},
});
const r2 = (x) => Math.round(x * 100) / 100;

function resolveMedia(dir, rel) {
  const full = path.resolve(dir, ...String(rel || '').split('/'));
  const loose = path.dirname(full) === dir && ['video', 'audio', 'image'].includes(kindOf(full));
  if (!(loose || ['raw', 'work', 'out'].some((d) => full.startsWith(path.join(dir, d) + path.sep))) || !fs.existsSync(full)) throw httpError(404, 'File not found.');
  return full;
}

// file: which props file the change is about (edit.json, or a layout file such as alumni.json);
// a layout file's backup is named edit-<time>.L-<file>, so Undo knows where it goes back to.
function saveHistory(dir, file = 'edit.json') {
  const h = path.join(editorDir(dir), 'history');
  fs.mkdirSync(h, { recursive: true });
  const f = path.join(dir, 'work', file);
  const stamp = Date.now();
  if (file !== 'edit.json') fs.copyFileSync(f, path.join(h, `edit-${stamp}.L-${file}`));
  else if (fs.existsSync(f)) fs.copyFileSync(f, path.join(h, `edit-${stamp}.json`));
  else fs.writeFileSync(path.join(h, `edit-${stamp}.none`), ''); // there was no edit yet: undo deletes it
  const all = fs.readdirSync(h).filter((n) => /^edit-\d+\./.test(n)).sort();
  for (const n of all.slice(0, Math.max(0, all.length - 30))) fs.rmSync(path.join(h, n), { force: true });
  for (const n of fs.readdirSync(h)) if (/^redo-\d+\./.test(n)) fs.rmSync(path.join(h, n), { force: true });
}
// A history entry's file (edit-<t>.json / .none / .L-<file>, the same for redo-) -> the props file it restores.
const historyTarget = (dir, name) => { const m = name.match(/\.L-([\w-]+\.json)$/); return { file: m ? m[1] : 'edit.json', layout: !!m }; };
// Keep the current state of that props file as a history entry (prefix edit- or redo-).
function keepState(dir, prefix, file, layout) {
  const h = path.join(editorDir(dir), 'history');
  fs.mkdirSync(h, { recursive: true });
  const f = path.join(dir, 'work', file), stamp = Date.now();
  if (layout) fs.copyFileSync(f, path.join(h, `${prefix}-${stamp}.L-${file}`));
  else if (fs.existsSync(f)) fs.copyFileSync(f, path.join(h, `${prefix}-${stamp}.json`));
  else fs.writeFileSync(path.join(h, `${prefix}-${stamp}.none`), '');
}

// Move everything timed at or after t0 later by d seconds (not the footage cuts themselves).
function shiftAfter(p, t0, d) {
  const move = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (typeof o.start === 'number' && o.start >= t0 - 0.001) { o.start = r2(o.start + d); if (typeof o.end === 'number') o.end = r2(o.end + d); }
    else if (typeof o.at === 'number' && o.at >= t0 - 0.001) o.at = r2(o.at + d);
  };
  for (const [k, v] of Object.entries(p)) {
    if (k === 'segments') continue;
    if (Array.isArray(v)) v.forEach(move); else move(v);
  }
}

function timelineAdd(id, { path: rel, track, at, magnetic = true }, file) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const full = resolveMedia(dir, rel);
  const kind = kindOf(full);
  const editFile = path.join(dir, 'work', file || 'edit.json');
  if (!file && !fs.existsSync(editFile) && fs.existsSync(path.join(dir, 'work', 'promo.json')))
    throw httpError(400, 'This video uses the promo layout (work/promo.json). Ask the AI editor to add it instead.');
  let p;
  try { p = fs.existsSync(editFile) ? JSON.parse(fs.readFileSync(editFile, 'utf8')) : EDIT_DEFAULTS(id); } catch { throw httpError(500, 'work/edit.json is not valid JSON right now.'); }
  const fps = p.fps || 30;
  const src = `projects/${id}/${rel}`;
  const len = kind === 'image' ? 0 : probeSeconds(full);
  if (kind !== 'image' && !(len > 0)) throw httpError(400, 'Could not read the length of that file.');
  const total = (p.durationInFrames || 0) / fps;
  const t = Math.max(0, Number(at) || 0);
  let message;

  if (track === 'V1') {
    if (kind !== 'video') throw httpError(400, 'Only videos go on V1 (footage). Drop images on V2 and audio on A1.');
    p.segments = Array.isArray(p.segments) ? p.segments : [];
    // The first footage on an empty timeline sets the edit's shape: a vertical phone clip makes a
    // 9:16 edit (and export), as Remove pauses does. Without this it stayed 16:9 and got cropped.
    if (!file && !p.segments.length) {
      const { w, h } = videoSize(full);
      if (w && h) p.format = h > w ? '9:16' : '16:9';
    }
    // Cut points: the start of each footage cut, and the end of the last one.
    let pos = p.introPreroll || 0;
    const bounds = [pos];
    for (const s of p.segments) { pos += (s.to ?? 0) - (s.from ?? 0); bounds.push(pos); }
    let i = 0;
    for (let k = 1; k < bounds.length; k++) if (Math.abs(bounds[k] - t) < Math.abs(bounds[i] - t)) i = k;
    const t0 = bounds[i];
    saveHistory(dir, file);
    p.segments.splice(i, 0, { src, from: 0, to: r2(len) });
    if (magnetic) shiftAfter(p, t0, len);
    p.durationInFrames = Math.round((Math.max(total, pos) + len) * fps);
    message = `Added ${path.basename(full)} as footage at ${fmtClock(t0)} (${fmtClock(len)} long).${magnetic ? ' Everything after it moved later.' : ''}`;
  } else if (track === 'V2') {
    if (kind !== 'video' && kind !== 'image') throw httpError(400, 'Only videos and images go on V2 (B-roll).');
    const room = total > 0 ? Math.max(0.5, total - t) : 4;
    const dur = Math.min(kind === 'image' ? 4 : Math.min(len, 8), room);
    saveHistory(dir, file);
    p.broll = Array.isArray(p.broll) ? p.broll : [];
    p.broll.push({ start: r2(t), end: r2(t + dur), src, kind: kind === 'image' ? 'photo' : 'video', fade: 8 });
    if (!total) p.durationInFrames = Math.round((t + dur) * fps);
    message = `Added ${path.basename(full)} as B-roll at ${fmtClock(t)} for ${fmtClock(dur)}.`;
  } else if (track === 'A1') {
    if (kind !== 'audio') throw httpError(400, 'Only audio files go on A1. Drop videos on V1 or V2.');
    saveHistory(dir, file);
    if (len <= 15) {
      p.sfx = Array.isArray(p.sfx) ? p.sfx : [];
      p.sfx.push({ at: r2(t), src, volume: 0.6 });
      message = `Added ${path.basename(full)} as a sound effect at ${fmtClock(t)}.`;
    } else {
      p.music = { src, volume: 0.2, duckVolume: 0.08 };
      message = `Set ${path.basename(full)} as the music bed under the whole video.`;
    }
  } else if (track === 'A2') {
    // The second audio track: a sound placed where it is dropped, at its full length.
    if (kind !== 'audio' && kind !== 'video') throw httpError(400, 'Only audio (or a video\'s sound) goes on A2.');
    saveHistory(dir, file);
    p.sounds = Array.isArray(p.sounds) ? p.sounds : [];
    p.sounds.push({ src, start: r2(t), end: r2(t + len), from: 0, volume: 1 });
    const endF = Math.round((t + len) * fps);
    if (!file && endF > (p.durationInFrames || 0)) p.durationInFrames = endF;
    message = `Added ${path.basename(full)} on A2 at ${fmtClock(t)} (${fmtClock(len)} long).`;
  } else throw httpError(400, 'Drop it on V1, V2, A1 or A2.');

  fs.mkdirSync(path.dirname(editFile), { recursive: true });
  fs.writeFileSync(editFile, JSON.stringify(p, null, 2));
  return { ok: true, message };
}

// Cut (split) and delete from the timeline tools. Same backup-first rule as drops.
//   split  {key:'segments'|'broll', index, at}            -> two pieces, nothing moves
//   delete {key, index, magnetic}                          -> removes the clip; for a footage cut with
//          magnetic on, everything timed after it moves earlier with the speech (ripple) and what sat
//          only on the removed piece goes; with magnetic off, graphics keep their times
function loadEdit(dir) {
  const f = path.join(dir, 'work', 'edit.json');
  if (!fs.existsSync(f)) throw httpError(404, 'There is no edit yet.');
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw httpError(500, 'work/edit.json is not valid JSON right now.'); }
}
const saveEdit = (dir, p) => fs.writeFileSync(path.join(dir, 'work', 'edit.json'), JSON.stringify(p, null, 2));
// Another layout's props file (alumni.json, testimonial.json…): elements, A2 sounds and captions are
// edited there directly. file = undefined means work/edit.json.
function readProps(dir, file) {
  if (!file) return loadEdit(dir);
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'work', file), 'utf8')); } catch { throw httpError(500, `work/${file} is not valid JSON right now.`); }
}
const saveProps = (dir, p, file) => (file ? fs.writeFileSync(path.join(dir, 'work', file), JSON.stringify(p, null, 2)) : saveEdit(dir, p));
// The props file the page shows: edit.json, or a layout file (undefined = edit.json).
const propsFileOf = (dir) => { const c = propsFor(dir); return c && c.comp !== 'Edit' ? path.basename(c.file) : undefined; };

// A footage cut's playback speed (0.25..4, 1 = as recorded).
const segSpeed = (s) => { const v = Number(s?.speed); return Number.isFinite(v) && v > 0 ? Math.max(0.25, Math.min(4, v)) : 1; };
function segBounds(p) {
  let pos = p.introPreroll || 0;
  return (p.segments || []).map((s) => { const a = pos; pos += ((s.to ?? 0) - (s.from ?? 0)) / segSpeed(s); return { a, b: pos }; });
}

// Remove [s0, s1) from the output and pull everything after it earlier.
function rippleRemove(p, s0, s1) {
  const len = s1 - s0;
  const fix = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
    if (typeof o.start === 'number' && typeof o.end === 'number') {
      if (o.end <= s0 + 0.001) return o;
      if (o.start >= s1 - 0.001) { o.start = r2(o.start - len); o.end = r2(o.end - len); return o; }
      const ns = o.start < s0 ? o.start : s0;
      const ne = o.end > s1 ? o.end - len : s0;
      if (ne - ns < 0.2) return null; // it only lived on the removed piece
      o.start = r2(ns); o.end = r2(ne);
      return o;
    }
    if (typeof o.at === 'number') {
      if (o.at >= s1 - 0.001) { o.at = r2(o.at - len); return o; }
      if (o.at >= s0) return null;
    }
    return o;
  };
  for (const [k, v] of Object.entries(p)) {
    if (k === 'segments') continue;
    if (Array.isArray(v)) p[k] = v.map(fix).filter((x) => x !== null);
    else if (v && typeof v === 'object' && typeof v.start === 'number') p[k] = fix(v);
  }
}

function rippleInsert(p, t, len) {
  const fix = (o) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (typeof o.start === 'number' && typeof o.end === 'number' && o.start >= t - 0.001) { o.start = r2(o.start + len); o.end = r2(o.end + len); }
    else if (typeof o.at === 'number' && o.at >= t - 0.001) o.at = r2(o.at + len);
  };
  for (const [k, v] of Object.entries(p)) {
    if (k === 'segments') continue;
    if (Array.isArray(v)) v.forEach(fix);
    else if (v && typeof v === 'object' && typeof v.start === 'number') fix(v);
  }
}
const srcSeconds = (p, src) => { try { return typeof src === 'string' ? probeSeconds(path.join(ROOT, ...src.replace(/\\/g, '/').split('/'))) : 0; } catch { return 0; } };

function timelineEdit(id, { op, key, index, at, magnetic, edge, to }, file) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const p = readProps(dir, file);
  const fps = p.fps || 30;
  const list = key === 'music' ? null : p[key];
  if (key !== 'music' && (!Array.isArray(list) || !list[index])) throw httpError(404, 'That clip is no longer in the edit. Refresh the timeline.');
  let message;
  if (key === 'segments' && (op === 'split' || op === 'trim') && segSpeed(list[index]) !== 1)
    throw httpError(400, `This clip plays at ${segSpeed(list[index])}x. Set its speed back to 1x in the Edit tab to ${op === 'split' ? 'cut' : 'trim'} it.`);

  if (op === 'speed') {
    // Play a footage cut faster or slower: it gets shorter or longer on the timeline. With magnetic
    // on, everything after it moves with it.
    if (key !== 'segments') throw httpError(400, 'Only footage clips have a speed.');
    const sp = Math.round(Math.max(0.25, Math.min(4, Number(to) || 1)) * 100) / 100;
    const s = list[index];
    const { a, b } = segBounds(p)[index];
    const was = segSpeed(s);
    if (sp === was) return { ok: true, message: `Already at ${sp}x.` };
    saveHistory(dir, file);
    if (sp === 1) delete s.speed; else s.speed = sp;
    const nb = a + ((s.to ?? 0) - (s.from ?? 0)) / sp, change = nb - b;
    if (magnetic) { if (change < 0) rippleRemove(p, nb, b); else rippleInsert(p, b, change); }
    const ends = [segBounds(p).at(-1)?.b ?? 0];
    if (!magnetic) for (const v of Object.values(p)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.end === 'number') ends.push(o.end);
    p.durationInFrames = Math.max(1, Math.round(Math.max(...ends) * fps));
    saveProps(dir, p, file);
    return { ok: true, message: `Plays at ${sp}x now: ${change < 0 ? 'shorter' : 'longer'} by ${Math.abs(change).toFixed(1)} s${magnetic ? '; what comes after it moved with it' : ''}.` };
  }

  if (op === 'move') {
    // Drag a clip along its row (not footage cuts, which sit end to end): same length, new start.
    if (key === 'segments' || key === 'music') throw httpError(400, 'Footage cuts sit end to end. Drag their edges, or cut and delete, instead.');
    const it = list[index];
    if (!it || typeof it.start !== 'number' || typeof it.end !== 'number') throw httpError(400, 'This clip cannot be moved.');
    const total = (p.durationInFrames || 0) / fps, len = it.end - it.start;
    const ns = r2(Math.max(0, Math.min(Math.max(0, total - len), Number(to))));
    if (Math.abs(ns - it.start) < 0.005) return { ok: true, message: 'Not moved.' };
    saveHistory(dir, file);
    it.start = ns; it.end = r2(ns + len);
    saveProps(dir, p, file);
    return { ok: true, message: `Moved to ${fmtClock(it.start)}–${fmtClock(it.end)}.` };
  }

  if (op === 'split') {
    const t = Number(at);
    if (key === 'segments') {
      const { a, b } = segBounds(p)[index];
      const s = list[index];
      if (!(t > a + 0.1 && t < b - 0.1)) throw httpError(400, 'Too close to the edge of the clip to cut there.');
      const cutAt = r2(s.from + (t - a));
      saveHistory(dir, file);
      list.splice(index, 1, { ...s, to: cutAt }, { ...s, from: cutAt });
    } else if (key === 'broll') {
      const s = list[index];
      if (!(t > s.start + 0.1 && t < s.end - 0.1)) throw httpError(400, 'Too close to the edge of the clip to cut there.');
      saveHistory(dir, file);
      const second = { ...s, start: r2(t) };
      if (s.kind !== 'photo') second.from = r2((s.from || 0) + (t - s.start));
      list.splice(index, 1, { ...s, end: r2(t) }, second);
    } else if (key === 'sounds' || key === 'elements') {
      const s0 = list[index];
      if (!(t > s0.start + 0.1 && t < s0.end - 0.1)) throw httpError(400, 'Too close to the edge of the clip to cut there.');
      saveHistory(dir, file);
      const second = JSON.parse(JSON.stringify({ ...s0, start: r2(t) }));
      if (key === 'sounds') second.from = r2((s0.from || 0) + (t - s0.start));
      if (key === 'elements' && Array.isArray(second.keys)) second.keys = second.keys.map((k) => ({ ...k, t: r2(k.t - (t - s0.start)) }));
      list.splice(index, 1, { ...s0, end: r2(t) }, second);
    } else throw httpError(400, 'The cut tool works on footage (V1), B-roll, added elements and A2 sounds. For graphics, captions or music, ask the AI editor.');
    message = `Cut at ${fmtClock(t)}. Select a piece and press Delete to remove it.`;
  } else if (op === 'delete') {
    saveHistory(dir, file);
    if (key === 'segments') {
      const { a, b } = segBounds(p)[index];
      list.splice(index, 1);
      const len = b - a;
      if (magnetic) rippleRemove(p, a, b);
      const ends = [segBounds(p).at(-1)?.b ?? 0];
      if (!magnetic) for (const v of Object.values(p)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.end === 'number') ends.push(o.end);
      p.durationInFrames = Math.max(1, Math.round(Math.max(...ends) * fps));
      message = `Removed ${fmtClock(len)} of footage${magnetic ? '; everything after it moved earlier' : ''}.`;
    } else if (key === 'music') {
      p.music = null;
      message = 'Removed the music.';
    } else {
      list.splice(index, 1);
      message = 'Removed the clip.';
    }
  } else if (op === 'trim') {
    // Drag a clip's edge. to = where that edge goes, in timeline seconds.
    const t = r2(Number(to));
    if (!Number.isFinite(t) || (edge !== 'start' && edge !== 'end')) throw httpError(400, 'Bad trim.');
    if (key === 'segments') {
      // Footage cuts sit end to end: a longer or shorter cut moves the cuts after it. With magnetic on,
      // graphics, captions and sounds after it move too (what only sat on a removed bit goes).
      const { a, b } = segBounds(p)[index];
      const s = list[index];
      const len = (s.to ?? 0) - (s.from ?? 0);
      const d = edge === 'end' ? t - b : t - a; // > 0 longer at the end / shorter at the start
      const from = edge === 'start' ? r2(s.from + d) : s.from;
      const tto = edge === 'end' ? r2(s.to + d) : s.to;
      if (tto - from < 0.1) throw httpError(400, 'A clip has to stay at least 0.1 s long.');
      if (from < 0) throw httpError(400, `This cut already starts at the beginning of ${path.basename(String(s.src))}.`);
      const total = srcSeconds(p, s.src);
      if (total && tto > total + 0.05) throw httpError(400, `${path.basename(String(s.src))} ends at ${fmtClock(total)}: the clip cannot go past that.`);
      saveHistory(dir, file);
      s.from = from; s.to = tto;
      const change = (tto - from) - len; // + longer, - shorter
      if (magnetic) {
        if (edge === 'end') { if (change < 0) rippleRemove(p, b + change, b); else rippleInsert(p, b, change); }
        else if (change < 0) rippleRemove(p, a, a - change); else rippleInsert(p, a, change);
      }
      const ends = [segBounds(p).at(-1)?.b ?? 0];
      if (!magnetic) for (const v of Object.values(p)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.end === 'number') ends.push(o.end);
      p.durationInFrames = Math.max(1, Math.round(Math.max(...ends) * fps));
      message = `${change > 0 ? 'Made it longer' : 'Made it shorter'} by ${Math.abs(change).toFixed(1)} s${magnetic ? '; what comes after it moved with it' : ''}.`;
    } else if (key !== 'music') {
      const it = list[index];
      if (!it || typeof it.start !== 'number' || typeof it.end !== 'number') throw httpError(400, 'This clip has no start and end to change. Ask the AI editor.');
      const ns = edge === 'start' ? Math.max(0, t) : it.start;
      const ne = edge === 'end' ? t : it.end;
      if (ne - ns < 0.1) throw httpError(400, 'A clip has to stay at least 0.1 s long.');
      saveHistory(dir, file);
      // A video B-roll starting later also starts later in its own file, so the picture stays put.
      if (edge === 'start' && typeof it.from === 'number' && it.kind !== 'photo') it.from = r2(Math.max(0, it.from + (ns - it.start)));
      const longer = (ne - ns) > (it.end - it.start);
      it.start = r2(ns); it.end = r2(ne);
      const endsAt = Math.round(it.end * fps);
      if (endsAt > (p.durationInFrames || 0)) p.durationInFrames = endsAt;
      message = `${longer ? 'Made it longer' : 'Made it shorter'}: ${fmtClock(it.start)}–${fmtClock(it.end)}.`;
    } else throw httpError(400, 'The music runs the whole video. Ask the AI editor to change it.');
  } else throw httpError(400, 'Unknown timeline action.');

  saveProps(dir, p, file);
  return { ok: true, message };
}

// ---------- always-on overlays: the corner logo (logo / brandBug) ----------
// They show for the whole video unless they have their own start / end. On the timeline they can be
// trimmed, moved and deleted, and the Edit tab changes their place, size and opacity (these fields).
const OVERLAYS = {
  logo: { right: [-500, 2000], top: [-500, 2000], w: [10, 1600], h: [10, 1600], opacity: [0, 1] },
  brandBug: { size: [20, 600], opacity: [0, 1] },
};
function overlayEdit(id, file, { op, key, edge, to }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const p = readProps(dir, file);
  const o = p[key];
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw httpError(404, 'That clip is no longer in the edit. Refresh the timeline.');
  const total = (p.durationInFrames || 0) / (p.fps || 30);
  const s0 = typeof o.start === 'number' ? o.start : 0, e0 = typeof o.end === 'number' ? o.end : total;
  const put = (a, z) => {
    if (a > 0.005) o.start = r3(a); else delete o.start;
    if (z < total - 0.005) o.end = r3(z); else delete o.end;
  };
  let message;
  if (op === 'delete') { saveHistory(dir, file); delete p[key]; message = 'Removed the logo.'; }
  else if (op === 'trim') {
    const t = r3(Math.max(0, Math.min(total, Number(to))));
    if (!Number.isFinite(t) || (edge !== 'start' && edge !== 'end')) throw httpError(400, 'Bad trim.');
    const a = edge === 'start' ? t : s0, z = edge === 'end' ? t : e0;
    if (z - a < 0.1) throw httpError(400, 'A clip has to stay at least 0.1 s long.');
    saveHistory(dir, file); put(a, z);
    message = `The logo now shows ${fmtClock(a)}–${fmtClock(z)}.`;
  } else if (op === 'move') {
    const len = e0 - s0;
    const a = r3(Math.max(0, Math.min(total - len, Number(to))));
    saveHistory(dir, file); put(a, a + len);
    message = `Moved the logo to ${fmtClock(a)}–${fmtClock(a + len)}.`;
  } else if (op === 'split') throw httpError(400, "The logo can't be cut in two. Drag its edges to change when it shows.");
  else throw httpError(400, 'Unknown timeline action.');
  saveProps(dir, p, file);
  return { ok: true, message };
}

// ---------- one-source layouts (Testimonial, AlumniStory): editing straight on the timeline ----------
// The footage is one source video. srcParts lists the parts of it that play, end to end, in source
// seconds (remotion/src/srcparts.tsx); none = all of it from 0. Timeline time = place in that list, so
// cutting footage out is a change to the list (nothing is re-encoded) plus a ripple: everything timed
// after the cut moves earlier, nested times too (a whiteboard's drawing times, caption words), and
// what only lived on the removed part goes. Other clips (B-roll, whiteboards, captions, elements,
// sounds) are trimmed, moved, cut and deleted in place.
const LAYOUT_FIXED = new Set(['srcParts', 'music', 'framings', 'grade', 'logo', 'voiceAfx', 'captionKaraoke']);
const tlSecs = (p) => (p.durationInFrames || 0) / (p.fps || 30);
function partsOf(p) {
  if (Array.isArray(p.srcParts) && p.srcParts.length) return p.srcParts.map((x) => ({ ...x }));
  return [{ from: 0, to: r3(tlSecs(p)) }];
}
// Drop [a, b) (timeline seconds) from the parts.
function partsCut(parts, a, b) {
  const out = [];
  let pos = 0;
  for (const pt of parts) {
    const s = pos, e = pos + (pt.to - pt.from);
    pos = e;
    if (e <= a + 1e-6 || s >= b - 1e-6) { out.push(pt); continue; }
    if (a > s + 1e-6) out.push({ ...pt, to: r3(pt.from + (a - s)) });
    if (b < e - 1e-6) out.push({ ...pt, from: r3(pt.from + (b - s)) });
  }
  return out.filter((x) => x.to - x.from > 0.0005);
}
// Put a part in at timeline second t.
function partsInsert(parts, t, part) {
  const out = [];
  let pos = 0, done = false;
  for (const pt of parts) {
    const s = pos, e = pos + (pt.to - pt.from);
    pos = e;
    if (!done && t <= s + 1e-6) { out.push(part); done = true; }
    if (!done && t < e - 1e-6) { out.push({ ...pt, to: r3(pt.from + (t - s)) }, part, { ...pt, from: r3(pt.from + (t - s)) }); done = true; continue; }
    out.push(pt);
  }
  if (!done) out.push(part);
  return out;
}
// Every time inside an item (not its own start / end): moved by fn. Keyframe times (keys[].t) are
// relative to the item, so they stay.
function deepTimes(o, fn) {
  if (Array.isArray(o)) { o.forEach((x) => deepTimes(x, fn)); return; }
  if (!o || typeof o !== 'object') return;
  for (const [k, v] of Object.entries(o)) {
    if ((k === 'start' || k === 'end' || k === 'at') && typeof v === 'number') o[k] = fn(v);
    else if (v && typeof v === 'object' && k !== 'keys') deepTimes(v, fn);
  }
}
const nestedTimes = (it, fn) => { for (const [k, v] of Object.entries(it)) if (v && typeof v === 'object' && k !== 'keys') deepTimes(v, fn); };
// Where a clip starts in its own file: brolls trimBefore, sounds from, a picture-in-picture video from.
function mediaOffset(key, it, d) {
  if (key === 'brolls' && it.kind !== 'photo' && !/\.(png|jpe?g|webp|gif|svg)$/i.test(String(it.src || ''))) it.trimBefore = r3(Math.max(0, (it.trimBefore || 0) + d));
  else if (key === 'sounds' || (key === 'elements' && it.kind === 'video')) it.from = r3(Math.max(0, (it.from || 0) + d));
}
// Cut [a, b) out of the timeline (footage and all) and close the gap.
function layoutCut(p, a, b) {
  const len = b - a;
  if (!(len > 0.0005)) return 0;
  const map = (x) => (x <= a + 1e-6 ? x : x >= b - 1e-6 ? r3(x - len) : r3(a));
  p.srcParts = partsCut(partsOf(p), a, b);
  for (const [k, v] of Object.entries(p)) {
    if (LAYOUT_FIXED.has(k) || !Array.isArray(v)) continue;
    p[k] = v.filter((it) => {
      if (!it || typeof it !== 'object') return true;
      const s = it.start, e = it.end;
      if (typeof s === 'number' && typeof e === 'number') {
        const ns = map(s), ne = map(e);
        if (ne - ns < 0.05 && e > a && s < b) return false; // it only lived on the removed part
        if (s > a && s < b) mediaOffset(k, it, b - s); // its start was cut: start later in its file
        it.start = ns; it.end = ne;
        nestedTimes(it, map);
        return true;
      }
      if (typeof it.at === 'number') {
        if (it.at >= a && it.at < b) return false;
        it.at = map(it.at);
        nestedTimes(it, map);
      }
      return true;
    });
  }
  p.durationInFrames = Math.max(1, Math.round((tlSecs(p) - len) * (p.fps || 30)));
  return len;
}
// Open a gap of len seconds at t: everything from t on moves later; what spans t gets longer.
function layoutOpen(p, t, len) {
  const map = (x) => (x >= t - 1e-6 ? r3(x + len) : x);
  for (const [k, v] of Object.entries(p)) {
    if (LAYOUT_FIXED.has(k) || !Array.isArray(v)) continue;
    for (const it of v) {
      if (!it || typeof it !== 'object') continue;
      if (typeof it.start === 'number' && typeof it.end === 'number') {
        if (it.start >= t - 1e-6) { it.start = r3(it.start + len); it.end = r3(it.end + len); } else if (it.end > t) it.end = r3(it.end + len);
        nestedTimes(it, map);
      } else if (typeof it.at === 'number') { it.at = map(it.at); nestedTimes(it, map); }
    }
  }
  p.durationInFrames = Math.round((tlSecs(p) + len) * (p.fps || 30));
}
const isImg = (f) => /\.(png|jpe?g|webp|gif|svg)$/i.test(String(f || ''));
// A caption cut in two at t: the words are shared out by time.
function splitCaption(c, t) {
  const words = String(c.text || '').split(/\s+/).filter(Boolean);
  if (words.length < 2) throw httpError(400, 'This caption is one word: drag its edges instead.');
  const n = Math.max(1, Math.min(words.length - 1, Math.round(words.length * (t - c.start) / (c.end - c.start))));
  const fix = (s) => ((s.match(/\*/g) || []).length % 2 ? (s.startsWith('*') ? `${s}*` : `*${s}`) : s); // keep *highlights* closed
  return [{ ...c, end: r3(t), text: fix(words.slice(0, n).join(' ')) }, { ...c, start: r3(t), text: fix(words.slice(n).join(' ')) }];
}
const LAYOUT_NAMES = { shots: 'footage', brolls: 'B-roll', panels: 'whiteboard', boards: 'whiteboard', captions: 'caption', elements: 'element', sounds: 'sound' };

function layoutEdit(id, chosen, b) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = path.basename(chosen.file);
  const p = readProps(dir, file);
  const fps = p.fps || 30;
  const total = tlSecs(p);
  const magnetic = b.magnetic !== false;
  const { op, key } = b;
  const index = Number(b.index);
  const list = Array.isArray(p[key]) ? p[key] : null;
  const it = list?.[index];
  const need = () => { if (!it || typeof it !== 'object') throw httpError(404, 'That clip is no longer in the edit. Refresh the timeline.'); };
  const shotAt = (t, side) => (p.shots || []).find((x) => x !== it && Math.abs((side === 'before' ? x.end : x.start) - t) < 0.02);
  let message;

  if (op === 'cut-range') {
    // Cut a stretch of the timeline out (footage, voice and everything on it), and close the gap.
    const a = Math.max(0, r3(Number(b.a))), z = Math.min(total, r3(Number(b.b)));
    if (!(z - a > 0.02)) throw httpError(400, 'Pick a longer stretch to cut out.');
    saveHistory(dir, file);
    layoutCut(p, a, z);
    message = `Cut out ${(z - a).toFixed(2)} s (${fmtClock(a)}–${fmtClock(z)}); everything after it moved earlier.`;
  } else if (op === 'delete-many') {
    const items = (Array.isArray(b.items) ? b.items : []).filter((x) => x && typeof x.key === 'string' && (Number.isInteger(x.index) || !!OVERLAYS[x.key]));
    if (!items.length) throw httpError(400, 'Nothing selected.');
    const shotIdx = new Set(items.filter((x) => x.key === 'shots').map((x) => x.index));
    const ranges = [...shotIdx].map((i) => p.shots?.[i]).filter(Boolean).map((s) => [s.start, s.end]).sort((x, y) => y[0] - x[0]);
    saveHistory(dir, file);
    const byKey = new Map();
    for (const x of items) if (x.key !== 'shots' && Array.isArray(p[x.key])) byKey.set(x.key, [...(byKey.get(x.key) || []), x.index]);
    let others = 0;
    for (const [k, idxs] of byKey) for (const i of [...new Set(idxs)].sort((x, y) => y - x)) if (p[k][i]) { p[k].splice(i, 1); others++; }
    for (const x of items) if (OVERLAYS[x.key] && p[x.key]) { delete p[x.key]; others++; }
    let cut = 0;
    for (const [a, z] of ranges) cut += layoutCut(p, a, z);
    message = `Removed ${[ranges.length ? `${fmtClock(cut)} of footage` : '', others ? `${others} other ${others === 1 ? 'clip' : 'clips'}` : ''].filter(Boolean).join(' and ')}${ranges.length ? '; everything after moved earlier' : ''}.`;
  } else if (op === 'delete') {
    if (key === 'music') { saveHistory(dir, file); p.music = null; message = 'Removed the music.'; }
    else {
      need();
      saveHistory(dir, file);
      if (key === 'shots') {
        const len = layoutCut(p, it.start, it.end);
        message = `Removed ${len.toFixed(2)} s of footage; everything after it moved earlier.`;
      } else { list.splice(index, 1); message = `Removed the ${LAYOUT_NAMES[key] || 'clip'}.`; }
    }
  } else if (op === 'split') {
    need();
    const t = r3(Number(b.at));
    if (!(t > it.start + 0.05 && t < it.end - 0.05)) throw httpError(400, 'Too close to the edge of the clip to cut there.');
    if (key === 'panels' || key === 'boards') throw httpError(400, 'A whiteboard can\'t be cut in two. Drag its edges to change when it shows, or delete it.');
    saveHistory(dir, file);
    if (key === 'captions') list.splice(index, 1, ...splitCaption(it, t));
    else {
      const second = JSON.parse(JSON.stringify({ ...it, start: t }));
      mediaOffset(key, second, t - it.start);
      if (key === 'elements' && Array.isArray(second.keys)) second.keys = second.keys.map((k) => ({ ...k, t: r3(k.t - (t - it.start)) }));
      list.splice(index, 1, { ...it, end: t }, second);
    }
    message = `Cut at ${fmtClock(t)}. Select a piece and press Delete to remove it.`;
  } else if (op === 'move') {
    // Drag a clip along its row: same length, new start.
    need();
    if (key === 'shots') throw httpError(400, 'Footage stays in step with the voice. Drag its edges to cut it or make it longer, or use the cut tool.');
    const len = it.end - it.start;
    const ns = r3(Math.max(0, Math.min(Math.max(0, total - len), Number(b.to))));
    const d = r3(ns - it.start);
    if (Math.abs(d) < 0.001) return { ok: true, message: 'Not moved.' };
    saveHistory(dir, file);
    it.start = ns; it.end = r3(ns + len);
    nestedTimes(it, (x) => r3(x + d));
    message = `Moved to ${fmtClock(ns)}–${fmtClock(it.end)}.`;
  } else if (op === 'trim') {
    need();
    const edge = b.edge;
    if (edge !== 'start' && edge !== 'end') throw httpError(400, 'Bad trim.');
    const t = r3(Math.max(0, Number(b.to)));
    if (!Number.isFinite(t)) throw httpError(400, 'Bad trim.');
    if (key === 'shots') {
      const s = it.start, e = it.end;
      const inward = edge === 'start' ? t > s : t < e;
      const nb = edge === 'start' ? shotAt(s, 'before') : shotAt(e, 'after');
      if (inward) {
        if (!magnetic && nb) {
          // Magnetic off: the shot next to it takes over that time (a roll; nothing is cut out).
          saveHistory(dir, file);
          if (edge === 'start') { nb.end = t; it.start = t; } else { nb.start = t; it.end = t; }
          message = `Moved the change of shot to ${fmtClock(t)}; nothing was cut out.`;
        } else {
          const [a, z] = edge === 'start' ? [s, t] : [t, e];
          if (z - a > (e - s) - 0.05) throw httpError(400, 'That would remove the whole shot. Select it and press Delete instead.');
          saveHistory(dir, file);
          layoutCut(p, a, z);
          message = `Cut out ${(z - a).toFixed(2)} s of footage; everything after it moved earlier.`;
        }
      } else if (nb) {
        // Longer into the next shot: that one gets shorter by the same (the voice stays where it is).
        if (edge === 'start' ? t - nb.start < 0.1 : nb.end - t < 0.1) throw httpError(400, 'That would cover the whole shot next to it. Delete that shot instead, or drag less far.');
        saveHistory(dir, file);
        if (edge === 'start') { nb.end = t; it.start = t; } else { nb.start = t; it.end = t; }
        message = `Shot made longer; the one next to it is ${Math.abs(t - (edge === 'start' ? s : e)).toFixed(2)} s shorter.`;
      } else if (edge === 'end' && e >= total - 0.05) {
        // The last shot, longer: show more of the source after the last part, if there is more.
        const parts = partsOf(p);
        const last = parts[parts.length - 1];
        const srcLen = srcSeconds(p, last.src || p.src);
        const room = srcLen ? srcLen - last.to : 0;
        if (room < 0.04) throw httpError(400, `The footage ends there: ${path.basename(String(last.src || p.src))} has nothing after it.`);
        const d = Math.min(t - e, room);
        saveHistory(dir, file);
        last.to = r3(last.to + d);
        p.srcParts = parts;
        it.end = r3(e + d);
        p.durationInFrames = Math.round((total + d) * fps);
        message = `Made the video ${d.toFixed(2)} s longer with more of the footage.`;
      } else if (edge === 'start' && s < 0.05) {
        throw httpError(400, 'This is the start of the video: there is nothing before it. Undo brings back a part you cut out.');
      } else {
        saveHistory(dir, file);
        if (edge === 'start') it.start = t; else it.end = Math.min(t, total);
        message = `Shot now ${fmtClock(it.start)}–${fmtClock(it.end)}.`;
      }
    } else {
      const ns = edge === 'start' ? Math.min(t, it.end - 0.1) : it.start;
      const ne = edge === 'end' ? Math.min(Math.max(t, it.start + 0.1), total) : it.end;
      if (ne - ns < 0.1) throw httpError(400, 'A clip has to stay at least 0.1 s long.');
      saveHistory(dir, file);
      if (edge === 'start') mediaOffset(key, it, ns - it.start); // the picture / sound stays put
      const longer = (ne - ns) > (it.end - it.start);
      it.start = r3(ns); it.end = r3(ne);
      message = `${longer ? 'Made it longer' : 'Made it shorter'}: ${fmtClock(it.start)}–${fmtClock(it.end)}.`;
    }
  } else if (op === 'speed') {
    throw httpError(400, 'In this layout the footage plays at its own speed. Speed can be changed on B-roll-free Edit videos only.');
  } else throw httpError(400, 'Unknown timeline action.');

  saveProps(dir, p, file);
  return { ok: true, message };
}

// Drops on a one-source layout. V1: other footage put in at the nearest change of shot (full frame,
// with its sound); everything after it moves later. V2: B-roll over the speaker (video or photo).
// A1 / A2: a sound (long audio on A1 with no music yet becomes the music).
function layoutAdd(id, chosen, { path: rel, track, at }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = path.basename(chosen.file);
  const full = resolveMedia(dir, rel);
  const kind = kindOf(full);
  const p = readProps(dir, file);
  const fps = p.fps || 30;
  const total = tlSecs(p);
  const src = `projects/${id}/${rel}`;
  const len = kind === 'image' ? 0 : probeSeconds(full);
  if (kind !== 'image' && !(len > 0)) throw httpError(400, 'Could not read the length of that file.');
  let t = Math.max(0, Math.min(total, Number(at) || 0));
  let message;
  if (track === 'V1') {
    if (kind !== 'video') throw httpError(400, 'Only videos go on V1 (footage).');
    // At the nearest change of shot (or the start / end).
    const bounds = [0, total, ...(p.shots || []).flatMap((s) => [s.start, s.end])];
    t = bounds.reduce((best, x) => (Math.abs(x - t) < Math.abs(best - t) ? x : best), 0);
    saveHistory(dir, file);
    p.srcParts = partsInsert(partsOf(p), t, { src, from: 0, to: r3(len) });
    layoutOpen(p, t, len);
    const near = (p.shots || []).find((s) => Math.abs(s.end - t) < 0.02) || (p.shots || []).find((s) => Math.abs(s.start - (t + len)) < 0.02);
    p.shots = Array.isArray(p.shots) ? p.shots : [];
    p.shots.push({ start: r3(t), end: r3(t + len), kind: near?.kind || Object.keys(p.framings || {})[0] || 'full' });
    p.shots.sort((x, y) => x.start - y.start);
    message = `Put ${path.basename(full)} in at ${fmtClock(t)} (${fmtClock(len)} long). Everything after it moved later.`;
  } else if (track === 'V2') {
    if (kind !== 'video' && kind !== 'image') throw httpError(400, 'Only videos and images go on V2 (B-roll).');
    const dur = Math.max(0.5, Math.min(kind === 'image' ? 4 : Math.min(len, 8), total - t || 4));
    saveHistory(dir, file);
    p.brolls = Array.isArray(p.brolls) ? p.brolls : [];
    p.brolls.push({ start: r3(t), end: r3(t + dur), src, kind: kind === 'image' ? 'photo' : 'video', fadeIn: 0, fadeOut: 0, trimBefore: 0 });
    message = `Added ${path.basename(full)} as B-roll at ${fmtClock(t)} for ${dur.toFixed(1)} s.`;
  } else if (track === 'A1' || track === 'A2') {
    if (kind !== 'audio' && kind !== 'video') throw httpError(400, 'Only audio (or a video\'s sound) goes on the audio tracks.');
    saveHistory(dir, file);
    if (track === 'A1' && kind === 'audio' && !p.music && len > 15) {
      p.music = { src, volume: 0.2 };
      message = `Set ${path.basename(full)} as the music under the whole video.`;
    } else {
      p.sounds = Array.isArray(p.sounds) ? p.sounds : [];
      const end = Math.min(t + len, total || t + len);
      p.sounds.push({ src, start: r3(t), end: r3(Math.max(t + 0.2, end)), from: 0, volume: 1 });
      message = `Added ${path.basename(full)} at ${fmtClock(t)} on its own audio track.`;
    }
  } else throw httpError(400, 'Drop it on a video, PiP or audio track.');
  saveProps(dir, p, file);
  return { ok: true, message };
}

// Picture in picture (V3), on any layout: a video (with its sound) or an image in a corner box, as an
// element (remotion/src/elements.tsx) so it can be moved, sized, keyframed and faded in the Edit tab.
function pipAdd(id, { path: rel, at }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = propsFileOf(dir);
  if (!file && !fs.existsSync(path.join(dir, 'work', 'edit.json'))) throw httpError(400, 'Put footage on the timeline first.');
  const full = resolveMedia(dir, rel);
  const kind = kindOf(full);
  if (kind !== 'video' && kind !== 'image') throw httpError(400, 'Only videos and images go on the PiP track.');
  const p = readProps(dir, file);
  const total = tlSecs(p);
  const portrait = !!file || p.format === '9:16';
  const FW = portrait ? 1080 : 1920, FH = portrait ? 1920 : 1080;
  const sz = kind === 'video' ? videoSize(full) : { w: 0, h: 0 };
  const ar = sz.w && sz.h ? sz.h / sz.w : 9 / 16;
  let w = Math.round(FW * (portrait ? 0.42 : 0.3));
  let h = Math.round(w * ar);
  if (h > FH * 0.42) { h = Math.round(FH * 0.42); w = Math.round(h / ar); }
  const len = kind === 'video' ? probeSeconds(full) : 4;
  const t = Math.max(0, Math.min(total || 0, Number(at) || 0));
  const dur = Math.max(0.5, Math.min(len || 4, (total || t + 4) - t || 4));
  const el = { kind: kind === 'video' ? 'video' : 'image', src: `projects/${id}/${rel}`, start: r3(t), end: r3(t + dur),
    x: FW - 40 - w / 2, y: (portrait ? 300 : 60) + h / 2, w, h, fit: 'cover', radius: 24, ...(kind === 'video' ? { from: 0, volume: 1 } : {}),
    anim: { in: 'fade', out: 'fade', inDur: 0.3, outDur: 0.3 } };
  saveHistory(dir, file);
  p.elements = Array.isArray(p.elements) ? p.elements : [];
  el.layer = Math.max(0, ...p.elements.map((x) => Number(x.layer) || 0)) + 1;
  p.elements.push(el);
  if (!file && Math.round(el.end * (p.fps || 30)) > (p.durationInFrames || 0)) p.durationInFrames = Math.round(el.end * (p.fps || 30));
  saveProps(dir, p, file);
  return { ok: true, index: p.elements.length - 1, message: `Added ${path.basename(full)} as picture in picture at ${fmtClock(t)}. Move and size it in the Edit tab.` };
}

// The Silence remover's keeps on a one-source layout: every gap between them is cut out (from the
// last to the first, so the times stay right).
function layoutKeep(id, chosen, { keeps }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = path.basename(chosen.file);
  const p = readProps(dir, file);
  const total = tlSecs(p);
  const k = (Array.isArray(keeps) ? keeps : []).map((x) => [Number(x[0]), Number(x[1])]).filter(([a, z]) => z - a > 0.02).sort((x, y) => x[0] - y[0]);
  if (!k.length) throw httpError(400, 'Nothing would be left to keep.');
  const gaps = [];
  let pos = 0;
  for (const [a, z] of k) { if (a - pos > 0.02) gaps.push([pos, Math.min(a, total)]); pos = Math.max(pos, z); }
  if (total - pos > 0.02) gaps.push([pos, total]);
  if (!gaps.length) return { ok: true, message: 'Nothing to remove: the timeline already matches.' };
  saveHistory(dir, file);
  let cut = 0;
  for (const [a, z] of gaps.sort((x, y) => y[0] - x[0])) cut += layoutCut(p, a, z);
  saveProps(dir, p, file);
  return { ok: true, message: `Removed ${gaps.length} ${gaps.length === 1 ? 'part' : 'parts'} (${fmtClock(cut)} in all) from the timeline.` };
}

// ---------- audio info: waveform peaks and music beats (for the timeline) ----------
// The file's sound is decoded once by ffmpeg (mono, 22.05 kHz, float) and cached per file version in
// work/editor/audio/. Peaks: the loudest sample in every 1/100 s, 0..255. Beats: the beat grid of
// OpenReel Video's beat-detection engine (MIT, (c) 2024-2026 Augustus Otu and
// contributors, github.com/Augani/openreel-video), ported to plain JavaScript.
const AUDIO_RATE = 22050, PEAKS_PER_SEC = 100;
const audioInfoJobs = new Map();
function detectBeats(x, rate) {
  // Tempo: the onset strength (rise of the log loudness, minus its local average) compared with itself
  // one beat later (autocorrelation), 60-180 BPM, leaning toward 120. Then the beat grid is placed
  // where it collects the most onset strength. OpenReel's peak-picking found no beats on soft music
  // beds, so its grid (beats, strong beats, first beat of each bar) is kept on this sturdier tempo.
  const win = 1024, hop = 256, fr = rate / hop;
  const n = Math.max(0, Math.floor((x.length - win) / hop));
  if (n < fr * 4) return { bpm: null, confidence: 0, beats: [] };
  const le = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * hop, end = k + win; k < end; k++) s += x[k] * x[k]; le[i] = Math.log(1e-9 + Math.sqrt(s / win)); }
  const rise = new Float64Array(n);
  for (let i = 1; i < n; i++) rise[i] = Math.max(0, le[i] - le[i - 1]);
  const on = new Float64Array(n);
  let run = 0;
  for (let i = 0; i < Math.min(n, 21); i++) run += rise[i];
  for (let i = 0; i < n; i++) {
    const lo = i - 21, hi = i + 20;
    if (i > 0) { if (hi < n) run += rise[hi]; if (lo >= 0) run -= rise[lo]; }
    const cnt = Math.min(n - 1, hi) - Math.max(0, i - 20) + 1;
    on[i] = Math.max(0, rise[i] - run / cnt);
  }
  let best = 0, lag = 0, second = 0;
  for (let bpm = 60; bpm <= 180; bpm += 0.5) {
    const l = (60 / bpm) * fr, L = Math.floor(l), f = l - L;
    let s = 0;
    for (let i = 0; i + L + 1 < n; i++) s += on[i] * (on[i + L] * (1 - f) + on[i + L + 1] * f);
    s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120), 2));
    if (s > best) { second = best; best = s; lag = l; } else if (s > second) second = s;
  }
  if (!lag) return { bpm: null, confidence: 0, beats: [] };
  let phase = 0, top = -1;
  for (let o = 0; o < lag; o += 0.5) { let s = 0; for (let t = o; t < n; t += lag) s += on[Math.round(t)] || 0; if (s > top) { top = s; phase = o; } }
  let mean = 0; for (let i = 0; i < n; i++) mean += on[i]; mean /= n;
  const beats = [];
  for (let t = phase, i = 0; t < n; t += lag, i++) {
    const k = Math.round(t);
    let m = 0; for (let j = Math.max(0, k - 2); j <= Math.min(n - 1, k + 2); j++) m = Math.max(m, on[j]);
    beats.push({ t: Math.round((t / fr) * 1000) / 1000, strong: m > mean * 2, down: i % 4 === 0 });
  }
  const bpm = Math.round((60 * fr) / lag * 10) / 10;
  return { bpm, confidence: Math.round(Math.min(1, Math.max(0, (best - second) / best * 10)) * 100) / 100, beats };
}
function audioInfo(id, rel) {
  const dir = projectPath(id);
  const full = path.resolve(ROOT, ...String(rel || '').split('/'));
  if (!full.startsWith(ROOT + path.sep) || !fs.existsSync(full) || !['audio', 'video'].includes(kindOf(full))) throw httpError(404, 'File not found.');
  const st = fs.statSync(full);
  const cacheDir = path.join(editorDir(dir), 'audio');
  const name = crypto.createHash('sha1').update(`${full}|${st.size}|${st.mtimeMs}|v2`).digest('hex').slice(0, 20) + '.json';
  const cached = path.join(cacheDir, name);
  if (fs.existsSync(cached)) { try { return { state: 'done', ...JSON.parse(fs.readFileSync(cached, 'utf8')) }; } catch { /* rebuild */ } }
  const job = audioInfoJobs.get(cached);
  if (job) return job;
  const st2 = { state: 'running' };
  audioInfoJobs.set(cached, st2);
  const chunks = [];
  const ff = spawn(which('ffmpeg') || 'ffmpeg', ['-v', 'error', '-i', full, '-vn', '-ac', '1', '-ar', String(AUDIO_RATE), '-f', 'f32le', 'pipe:1'], { windowsHide: true });
  ff.stdout.on('data', (d) => chunks.push(d));
  ff.on('error', (e) => { st2.state = 'failed'; st2.error = e.message; });
  ff.on('close', (code) => {
    try {
      if (code !== 0) throw new Error(`ffmpeg ${code}`);
      const buf = Buffer.concat(chunks);
      const x = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
      const per = AUDIO_RATE / PEAKS_PER_SEC, np = Math.ceil(x.length / per);
      const peaks = new Array(np);
      for (let i = 0; i < np; i++) { let m = 0; for (let k = Math.floor(i * per), end = Math.min(x.length, Math.floor((i + 1) * per)); k < end; k++) { const v = Math.abs(x[k]); if (v > m) m = v; } peaks[i] = Math.round(Math.min(1, m) * 255); }
      const out = { rate: PEAKS_PER_SEC, duration: x.length / AUDIO_RATE, peaks, ...(kindOf(full) === 'audio' ? detectBeats(x, AUDIO_RATE) : {}) };
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(cached, JSON.stringify(out));
      Object.assign(st2, { state: 'done' }, out);
    } catch (e) { st2.state = 'failed'; st2.error = String(e.message || e); }
    setTimeout(() => audioInfoJobs.delete(cached), 60000);
  });
  return st2;
}

// ---------- timelines: several versions of the edit in one project ----------
// The open timeline is the props files in work/ (edit.json and / or a layout file) as always, so the
// AI editor, the preview and Export work on it. The others wait in work/editor/timelines/<slot>/,
// each with its own Undo history. state.timelines = {active, list: [{name, slot, created}]}.
const TL_FILES = () => LAYOUTS.map(([n]) => n);
const tlRoot = (dir) => path.join(editorDir(dir), 'timelines');
const tlSlug = (name) => String(name).replace(/[^\w\- ]+/g, '_').trim().slice(0, 60) || 'timeline';
function tlState(dir) {
  const s = readState(dir).timelines;
  if (s && Array.isArray(s.list) && s.list.length && s.list.some((t) => t.name === s.active)) return s;
  return { active: 'Main', list: [{ name: 'Main', slot: 'Main', created: Date.now() }] };
}
// Keep the open timeline (its props files and Undo history) in its slot.
function tlSave(dir, t) {
  const d = path.join(tlRoot(dir), t.slot);
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  for (const n of TL_FILES()) { const f = path.join(dir, 'work', n); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(d, n)); }
  const h = path.join(editorDir(dir), 'history');
  if (fs.existsSync(h)) fs.cpSync(h, path.join(d, 'history'), { recursive: true });
}
// Put a timeline from its slot into work/ (the props files it had, and its Undo history).
function tlLoad(dir, t) {
  const d = path.join(tlRoot(dir), t.slot);
  for (const n of TL_FILES()) fs.rmSync(path.join(dir, 'work', n), { force: true });
  for (const n of TL_FILES()) { const f = path.join(d, n); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(dir, 'work', n)); }
  const h = path.join(editorDir(dir), 'history');
  fs.rmSync(h, { recursive: true, force: true });
  if (fs.existsSync(path.join(d, 'history'))) fs.cpSync(path.join(d, 'history'), h, { recursive: true });
}
function timelinesOp(id, { op, name, target }) {
  const dir = projectPath(id);
  const st = tlState(dir);
  const pub = () => ({ active: st.active, list: st.list.map(({ name: n, created }) => ({ name: n, created })) });
  if (!op || op === 'list') return pub();
  if (jobs.has(id)) throw busyError(id);
  const cur = st.list.find((t) => t.name === st.active);
  const unique = (base) => { let n = String(base || 'Timeline').trim().slice(0, 60) || 'Timeline', k = 2; const b = n; while (st.list.some((t) => t.name === n)) n = `${b} ${k++}`; return n; };
  const slotFor = (n) => { let sl = tlSlug(n), k = 2; const b = sl; while (st.list.some((t) => t.slot === sl)) sl = `${b}_${k++}`; return sl; };
  let message;
  if (op === 'duplicate' || op === 'new') {
    tlSave(dir, cur);
    const n = unique(name || (op === 'duplicate' ? `${st.active} copy` : `Timeline ${st.list.length + 1}`));
    const t = { name: n, slot: slotFor(n), created: Date.now() };
    st.list.push(t);
    st.active = n;
    if (op === 'new') {
      // A blank Edit timeline: drop footage on V1 to start.
      for (const f of TL_FILES()) fs.rmSync(path.join(dir, 'work', f), { force: true });
      fs.mkdirSync(path.join(dir, 'work'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'work', 'edit.json'), JSON.stringify(EDIT_DEFAULTS(id), null, 2));
      fs.rmSync(path.join(editorDir(dir), 'history'), { recursive: true, force: true });
      message = `New empty timeline "${n}". Drop footage on V1 to start. "${cur.name}" is kept; switch back any time.`;
    } else message = `Duplicated "${cur.name}" as "${n}", and opened it. Changes here leave "${cur.name}" as it was.`;
    tlSave(dir, t);
  } else if (op === 'switch') {
    const t = st.list.find((x) => x.name === target);
    if (!t) throw httpError(404, 'No such timeline.');
    if (t.name === st.active) return { ...pub(), message: 'Already open.' };
    tlSave(dir, cur);
    tlLoad(dir, t);
    st.active = t.name;
    message = `Opened the timeline "${t.name}".`;
  } else if (op === 'rename') {
    const t = st.list.find((x) => x.name === target);
    const n = String(name || '').trim().slice(0, 60);
    if (!t || !n) throw httpError(400, 'Give the timeline a name.');
    if (st.list.some((x) => x.name === n && x !== t)) throw httpError(400, 'Another timeline has that name.');
    if (st.active === t.name) st.active = n;
    t.name = n;
    message = `Renamed to "${n}".`;
  } else if (op === 'delete') {
    const t = st.list.find((x) => x.name === target);
    if (!t) throw httpError(404, 'No such timeline.');
    if (t.name === st.active) throw httpError(400, 'Open another timeline first; the open one cannot be deleted.');
    fs.rmSync(path.join(tlRoot(dir), t.slot), { recursive: true, force: true });
    st.list = st.list.filter((x) => x !== t);
    message = `Deleted the timeline "${t.name}".`;
  } else throw httpError(400, 'Unknown timeline action.');
  writeState(dir, { timelines: st });
  return { ...pub(), message };
}

// ---------- added elements (text, shapes, images / SVGs, emoji, backgrounds) ----------
function elementAdd(id, { el }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = propsFileOf(dir);
  if (!file && !fs.existsSync(path.join(dir, 'work', 'edit.json'))) throw httpError(400, 'Put footage on the timeline first.');
  const p = readProps(dir, file);
  const o = cleanEl(el);
  saveHistory(dir, file);
  p.elements = Array.isArray(p.elements) ? p.elements : [];
  o.layer = Math.max(0, ...p.elements.map((x) => Number(x.layer) || 0)) + 1;
  p.elements.push(o);
  const fps = p.fps || 30;
  if (!file && Math.round(o.end * fps) > (p.durationInFrames || 0)) p.durationInFrames = Math.round(o.end * fps);
  saveProps(dir, p, file);
  const names = { text: 'text', shape: 'shape', image: 'image', emoji: 'emoji', background: 'background', video: 'video' };
  return { ok: true, index: p.elements.length - 1, message: `Added a ${names[o.kind]} at ${fmtClock(o.start)}. It's selected in the Edit tab.` };
}

// ---------- captions: import (.srt) and karaoke ----------
function captionsSet(id, { captions, mode = 'replace', karaoke }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = propsFileOf(dir);
  const p = readProps(dir, file);
  saveHistory(dir, file);
  let message = 'Saved.';
  if (Array.isArray(captions)) {
    const list = captions.slice(0, 5000).map((c) => ({ start: r2(Math.max(0, Number(c.start) || 0)), end: r2(Math.max(0, Number(c.end) || 0)), text: String(c.text || '').slice(0, 500) }))
      .filter((c) => c.end > c.start && c.text.trim());
    p.captions = mode === 'add' ? [...(Array.isArray(p.captions) ? p.captions : []), ...list].sort((a, b) => a.start - b.start) : list;
    message = `${mode === 'add' ? 'Added' : 'Imported'} ${list.length} captions.`;
  }
  if (karaoke && typeof karaoke === 'object') {
    p.captionKaraoke = { on: !!karaoke.on, color: /^#[0-9a-f]{3,8}$/i.test(karaoke.color || '') ? karaoke.color : '#FFD60A' };
    message = karaoke.on ? 'Karaoke captions on: words light up as they are spoken.' : 'Karaoke captions off.';
  }
  saveProps(dir, p, file);
  return { ok: true, message };
}

// ---------- project file: the edit as one .json to keep, share or bring back ----------
function projectFile(id) {
  const dir = projectPath(id);
  const c = propsFor(dir);
  if (!c) throw httpError(400, 'There is no edit to save yet.');
  return { format: 'studio-video-project', version: 1, project: id, saved: new Date().toISOString(), composition: c.comp, file: path.basename(c.file),
    props: JSON.parse(fs.readFileSync(c.file, 'utf8')), markers: readState(dir).markers || [] };
}
function projectImport(id, { bundle }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  if (!bundle || bundle.format !== 'studio-video-project' || !bundle.props || typeof bundle.props !== 'object') throw httpError(400, 'That is not a Video Editor project file.');
  const file = LAYOUTS.map(([n]) => n).includes(bundle.file) ? bundle.file : 'edit.json';
  fs.mkdirSync(path.join(dir, 'work'), { recursive: true });
  if (file === 'edit.json' || fs.existsSync(path.join(dir, 'work', file))) saveHistory(dir, file === 'edit.json' ? undefined : file);
  fs.writeFileSync(path.join(dir, 'work', file), JSON.stringify(bundle.props, null, 2));
  if (Array.isArray(bundle.markers)) writeState(dir, { markers: bundle.markers.filter((m) => Number.isFinite(m)).slice(0, 500) });
  const other = bundle.project && bundle.project !== id ? ` It came from "${bundle.project}": its media paths still point there.` : '';
  return { ok: true, message: `Loaded the project file (${bundle.composition || 'Edit'} layout).${other}` };
}

// ---------- sound effects: rendered into a copy of the sound by ffmpeg ----------
// EQ (low / mid / high shelves), compressor, distortion, chorus, flanger, delay, reverb, noise
// reduction and pan, after OpenReel Video's audio effects. The copy (work/afx/*.wav, stereo 48 kHz)
// replaces the sound in the preview and the export, so both sound the same.
function afxChain(a) {
  const f = [];
  const x = (v, d = 2) => Number(v).toFixed(d);
  if (a.denoise) f.push(`afftdn=nr=${x(6 + a.denoise * 34, 1)}:nf=-40`);
  if (a.low) f.push(`equalizer=f=120:t=q:w=0.9:g=${x(a.low, 1)}`);
  if (a.mid) f.push(`equalizer=f=1200:t=q:w=1:g=${x(a.mid, 1)}`);
  if (a.high) f.push(`equalizer=f=8000:t=q:w=0.9:g=${x(a.high, 1)}`);
  if (a.comp) f.push(`acompressor=threshold=${x(-12 - a.comp * 18, 1)}dB:ratio=${x(1.5 + a.comp * 6.5)}:attack=8:release=120:makeup=${x(1 + a.comp * 3)}`);
  if (a.distortion) f.push(`volume=${x(1 + a.distortion * 6)},asoftclip=type=tanh,volume=${x(1 / (1 + a.distortion * 1.5), 3)}`);
  if (a.chorus) f.push(`chorus=0.7:0.9:40|55:${x(0.1 + 0.3 * a.chorus)}|${x(0.1 + 0.25 * a.chorus)}:0.25|0.4:2|2.3`);
  if (a.flanger) f.push(`flanger=delay=1:depth=${x(2 + a.flanger * 6, 1)}:regen=${Math.round(a.flanger * 40)}:width=${Math.round(40 + a.flanger * 50)}:speed=0.4`);
  if (a.delay) f.push(`aecho=1:1:${Math.round(a.delay)}:${x(a.delayMix ?? 0.35)}`);
  if (a.reverb) f.push(`aecho=0.9:0.9:43|71|113|163:${x(0.35 * a.reverb)}|${x(0.28 * a.reverb)}|${x(0.2 * a.reverb)}|${x(0.14 * a.reverb)}`);
  f.push('aformat=channel_layouts=stereo');
  if (a.pan) f.push(`pan=stereo|c0=${x(a.pan > 0 ? 1 - a.pan : 1, 3)}*c0|c1=${x(a.pan < 0 ? 1 + a.pan : 1, 3)}*c1`);
  return f.join(',');
}
const afxJobs = new Map(); // id -> {running, again}
function startAfx(id) {
  const cur = afxJobs.get(id);
  if (cur?.running) { cur.again = true; return; }
  const st = { running: true, again: false, error: null };
  afxJobs.set(id, st);
  const dir = projectPath(id);
  const outDir = path.join(dir, 'work', 'afx');
  const make = (src, a) => new Promise((ok) => {
    const full = path.join(ROOT, ...String(src).split('/'));
    if (!fs.existsSync(full)) return ok(null);
    const chain = afxChain(a);
    const name = crypto.createHash('sha1').update(`${full}|${fs.statSync(full).mtimeMs}|${chain}`).digest('hex').slice(0, 20) + '.wav';
    const out = path.join(outDir, name);
    const rel = `projects/${id}/work/afx/${name}`;
    if (fs.existsSync(out)) return ok(rel);
    fs.mkdirSync(outDir, { recursive: true });
    const ff = spawn(which('ffmpeg') || 'ffmpeg', ['-v', 'error', '-y', '-i', full, '-vn', '-af', chain, '-ar', '48000', '-ac', '2', out + '.part.wav'], { windowsHide: true });
    let err = '';
    ff.stderr.on('data', (d) => { err = (err + d).slice(-400); });
    ff.on('error', (e) => { st.error = e.message; ok(null); });
    ff.on('close', (code) => { if (code === 0) { fs.renameSync(out + '.part.wav', out); ok(rel); } else { st.error = err.trim() || `ffmpeg ${code}`; fs.rmSync(out + '.part.wav', { force: true }); ok(null); } });
  });
  (async () => {
    do {
      st.again = false;
      const file = propsFileOf(dir);
      const p = readProps(dir, file);
      const voice = p.voiceAfx ? (file ? (typeof p.src === 'string' ? [p.src] : []) : [...new Set((p.segments || []).map((x) => x.src))]) : [];
      const done = {};
      for (const src of voice) done[src] = await make(src, p.voiceAfx);
      const musicFx = p.music && p.music.afx ? await make(p.music.src, p.music.afx) : null;
      const soundFx = [];
      for (const x of Array.isArray(p.sounds) ? p.sounds : []) soundFx.push(x && x.afx ? await make(x.src, x.afx) : null);
      // Write the copies' names into the props as they are now (other changes may have come in).
      const q = readProps(dir, file);
      if (q.voiceAfx) { if (file) q.voiceAfxFile = done[q.src] || null; else q.voiceAfxFiles = Object.fromEntries(Object.entries(done).filter(([, v]) => v)); }
      else { delete q.voiceAfxFile; delete q.voiceAfxFiles; }
      if (q.music && typeof q.music === 'object') { if (q.music.afx && musicFx) q.music.afxFile = musicFx; else delete q.music.afxFile; }
      if (Array.isArray(q.sounds)) q.sounds.forEach((x, i) => { if (x) { if (x.afx && soundFx[i]) x.afxFile = soundFx[i]; else delete x.afxFile; } });
      saveProps(dir, q, file);
      // Copies nothing uses any more go.
      const used = JSON.stringify(q);
      for (const n of fs.existsSync(outDir) ? fs.readdirSync(outDir) : []) if (n.endsWith('.wav') && !used.includes(n)) fs.rmSync(path.join(outDir, n), { force: true });
    } while (st.again);
  })().catch((e) => { st.error = String(e.message || e); }).finally(() => { st.running = false; });
}

// The Edit tab: changes to one element. sets = [{path: [...], value}], each path inside the element.
// Allowed: fx.x / fx.y / fx.scale / fx.opacity (move, scale, opacity), volume / duckVolume (sound),
// and any text that is already there (a string stays a string). One backup, one Undo.
const FX_RANGE = { x: [-4000, 4000], y: [-4000, 4000], scale: [0.05, 10], opacity: [0, 1], rotation: [-720, 720], rotX: [-80, 80], rotY: [-80, 80],
  cropL: [0, 0.45], cropT: [0, 0.45], cropR: [0, 0.45], cropB: [0, 0.45], blur: [0, 40], sharpen: [0, 1], glow: [0, 1], chromaAmt: [0, 1] };
const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity', 'plus-lighter'];
// Added elements: their fields, and a generic cleaner (numbers finite, short strings, small arrays /
// objects, no prototype keys).
const EL_FIELDS = new Set(['kind', 'start', 'end', 'layer', 'x', 'y', 'w', 'h', 'rotation', 'rotX', 'rotY', 'scale', 'opacity', 'blend', 'text', 'font', 'size', 'weight', 'color', 'align', 'italic',
  'letter', 'lineH', 'upper', 'stroke', 'shadow', 'gradient', 'box', 'shape', 'fill', 'line', 'lineW', 'radius', 'sides', 'src', 'tint', 'fit', 'bg', 'colors', 'angle', 'anim', 'keys', 'from', 'volume']);
function clean(v, depth = 0) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(Math.max(-1e5, Math.min(1e5, v)) * 1000) / 1000 : 0;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.slice(0, 4000);
  if (depth > 4) return null;
  if (Array.isArray(v)) return v.slice(0, 64).map((x) => clean(x, depth + 1));
  if (typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v).slice(0, 40)) if (!['__proto__', 'constructor', 'prototype'].includes(k)) o[k.slice(0, 40)] = clean(x, depth + 1);
    return o;
  }
  return null;
}
const cleanKeys = (v) => {
  if (!Array.isArray(v) || !v.length) return null;
  return v.slice(0, 40).map((k) => {
    const o = { t: Math.max(0, Math.round((Number(k?.t) || 0) * 1000) / 1000) };
    for (const f of ['x', 'y', 'scale', 'rotation', 'opacity']) if (Number.isFinite(Number(k?.[f])) && k?.[f] !== null && k?.[f] !== undefined) o[f] = Math.round(Number(k[f]) * 1000) / 1000;
    if (typeof k?.ease === 'string') o.ease = k.ease.slice(0, 20);
    return o;
  }).sort((a, b) => a.t - b.t);
};
function cleanEl(el) {
  const o = clean(el);
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw httpError(400, 'Bad element.');
  for (const k of Object.keys(o)) if (!EL_FIELDS.has(k)) delete o[k];
  if (!['text', 'shape', 'image', 'emoji', 'background', 'video'].includes(o.kind)) throw httpError(400, 'Unknown element kind.');
  o.start = r2(Math.max(0, Number(o.start) || 0));
  o.end = r2(Math.max(o.start + 0.2, Number(o.end) || o.start + 3));
  if (o.keys) o.keys = cleanKeys(o.keys);
  if (typeof o.src === 'string' && !/^(projects|assets)\//.test(o.src)) delete o.src;
  if (JSON.stringify(o).length > 40000) throw httpError(400, 'That element is too big.');
  return o;
}
// Sound effects settings: each 0..1 unless noted (EQ in dB, delay in ms, pan -1..1).
const AFX_RANGE = { denoise: [0, 1], low: [-15, 15], mid: [-15, 15], high: [-15, 15], comp: [0, 1], reverb: [0, 1], delay: [0, 1000], delayMix: [0, 0.9], chorus: [0, 1], flanger: [0, 1], distortion: [0, 1], pan: [-1, 1] };
function cleanAfx(v) {
  if (!v || typeof v !== 'object') return null;
  const o = {};
  for (const [k, [lo, hi]] of Object.entries(AFX_RANGE)) { const n = Number(v[k]); if (Number.isFinite(n) && n !== 0) o[k] = Math.round(Math.max(lo, Math.min(hi, n)) * 1000) / 1000; }
  return Object.keys(o).length ? o : null;
}
const PIP_RANGE = { pipCx: [-1000, 3000], pipCy: [-1000, 2000], pipScale: [0.1, 2] };
// The Color tab: the footage grade (edit.json "grade"), for the whole video.
const GRADE_RANGE = { brightness: [0.2, 3], contrast: [0.2, 3], saturate: [0, 3], exposure: [-3, 3], vignette: [0, 1], hue: [-180, 180], light: [-0.8, 0.8] };
const CURVE_RANGE = { highlights: [-1, 1], whites: [-1, 1], blacks: [-1, 1], mids: [-1, 1], contrast: [-1, 1], brightness: [-1, 1] };
// The Edit tab on a one-source layout (Testimonial, AlumniStory): only the sound for now. The Voice
// clip (key "src") is the speaker's sound, saved as voiceVolume; the music keeps its own volume.
function layoutSet(id, chosen, { key, sets }) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const file = path.basename(chosen.file);
  let p;
  try { p = JSON.parse(fs.readFileSync(chosen.file, 'utf8')); } catch { throw httpError(500, `work/${file} is not valid JSON right now.`); }
  const list = Array.isArray(sets) ? sets : [];
  const vol = (v) => { const n = Number(v); if (!Number.isFinite(n)) throw httpError(400, 'Not a number.'); return Math.round(Math.max(0, Math.min(4, n)) * 1000) / 1000; };
  let afx = false;
  const plan = list.map(({ path: at, value }) => {
    if (Array.isArray(at) && at.length === 1 && at[0] === 'volume' && key === 'src') return () => { p.voiceVolume = vol(value); };
    if (Array.isArray(at) && at.length === 1 && at[0] === 'volume' && key === 'music' && p.music && typeof p.music === 'object') return () => { p.music.volume = vol(value); };
    const fade = (v) => Math.round(Math.max(0, Math.min(30, Number(v) || 0)) * 100) / 100;
    if (Array.isArray(at) && at.length === 1 && (at[0] === 'fadeIn' || at[0] === 'fadeOut') && key === 'src') return () => { p[at[0] === 'fadeIn' ? 'voiceFadeIn' : 'voiceFadeOut'] = fade(value); };
    if (Array.isArray(at) && at.length === 1 && (at[0] === 'fadeIn' || at[0] === 'fadeOut') && key === 'music' && p.music && typeof p.music === 'object') return () => { p.music[at[0]] = fade(value); };
    if (Array.isArray(at) && at.length === 1 && at[0] === 'afx' && (key === 'src' || key === 'music')) {
      const v = cleanAfx(value);
      afx = true;
      if (key === 'src') return () => { if (v) p.voiceAfx = v; else { delete p.voiceAfx; delete p.voiceAfxFile; } };
      if (!p.music || typeof p.music !== 'object') throw httpError(400, 'There is no music.');
      return () => { if (v) p.music.afx = v; else { delete p.music.afx; delete p.music.afxFile; } };
    }
    throw httpError(400, `In the ${chosen.comp} layout the Edit tab changes the voice and music sound. Ask the AI editor for other changes.`);
  });
  if (!plan.length) throw httpError(400, 'Nothing to change.');
  saveHistory(dir, file);
  plan.forEach((f) => f());
  fs.writeFileSync(chosen.file, JSON.stringify(p, null, 2));
  if (afx) startAfx(id);
  return { ok: true, message: afx ? 'Saved. Applying the sound effects…' : 'Saved.', afx };
}

// The Color tab's wheels / curves / LUT, checked and clamped (anything else is dropped).
function gradeExtra(kind, value) {
  if (value == null || typeof value !== 'object') return null;
  const n = (v, lo, hi) => { const x = Number(v); return Number.isFinite(x) ? Math.round(Math.max(lo, Math.min(hi, x)) * 10000) / 10000 : 0; };
  if (kind === 'wheels') {
    const out = {};
    for (const k of ['lift', 'gamma', 'gain']) if (Array.isArray(value[k]) && value[k].length === 3) out[k] = value[k].map((x) => n(x, -1, 1));
    return Object.keys(out).length ? out : null;
  }
  if (kind === 'curves') {
    const out = {};
    for (const k of ['m', 'r', 'g', 'b']) {
      if (!Array.isArray(value[k])) continue;
      const pts = value[k].filter((p) => Array.isArray(p) && p.length === 2).slice(0, 16).map(([x, y]) => [n(x, 0, 1), n(y, 0, 1)]).sort((a, b) => a[0] - b[0]);
      if (pts.length) out[k] = pts;
    }
    return Object.keys(out).length ? out : null;
  }
  if (kind === 'lut') {
    const ch = (a) => (Array.isArray(a) && a.length >= 2 && a.length <= 65 ? a.map((x) => n(x, 0, 1)) : null);
    const r = ch(value.r), g = ch(value.g), b = ch(value.b);
    if (!r || !g || !b) return null;
    const m = Array.isArray(value.m) && value.m.length === 9 ? value.m.map((x) => n(x, -3, 3)) : undefined;
    return { name: String(value.name || 'LUT').slice(0, 80), r, g, b, ...(m ? { m } : {}), mix: n(value.mix ?? 1, 0, 1) };
  }
  return null;
}

function timelineSet(id, { key, index, sets }, file) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const p = readProps(dir, file);
  if (key === 'grade' && (!p.grade || typeof p.grade !== 'object' || Array.isArray(p.grade))) p.grade = {};
  if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(p, key)) throw httpError(404, 'That clip is no longer in the edit. Refresh the timeline.');
  // index -2 on segments: every footage cut at once (the Color tab's "Apply to all clips"); grade only.
  const all = key === 'segments' && index === -2;
  const items = all ? (Array.isArray(p.segments) ? p.segments : []) : [Number.isInteger(index) && index >= 0 ? (Array.isArray(p[key]) ? p[key][index] : null) : p[key]];
  if (!items.length || items.some((it) => !it || typeof it !== 'object' || Array.isArray(it))) throw httpError(404, 'That clip is no longer in the edit. Refresh the timeline.');
  const list = Array.isArray(sets) ? sets : [];
  if (!list.length || list.length > 200) throw httpError(400, 'Nothing to change.');
  const num = (v, lo, hi) => { const n = Number(v); if (!Number.isFinite(n)) throw httpError(400, 'Not a number.'); return Math.round(Math.max(lo, Math.min(hi, n)) * 1000) / 1000; };
  let afxTouched = false;
  const plan = items.flatMap((item) => list.map(({ path: at, value }) => {
    if (!Array.isArray(at) || !at.length || at.length > 6 || at.some((k) => typeof k !== 'string' && !Number.isInteger(k)) || at.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) throw httpError(400, 'Bad change.');
    // Colour grade: the edit's own ("grade"), or a footage cut's ("segments", path ['grade', …]).
    const gp = key === 'grade' ? at : key === 'segments' && at[0] === 'grade' ? at.slice(1) : null;
    if (gp) {
      const tgt = () => (key === 'grade' ? item : (item.grade = item.grade && typeof item.grade === 'object' && !Array.isArray(item.grade) ? item.grade : {}));
      if (gp.length === 1 && GRADE_RANGE[gp[0]]) return () => { tgt()[gp[0]] = num(value, ...GRADE_RANGE[gp[0]]); };
      if (gp.length === 2 && gp[0] === 'curve' && CURVE_RANGE[gp[1]]) return () => { const g = tgt(); g.curve = g.curve && typeof g.curve === 'object' ? g.curve : {}; g.curve[gp[1]] = num(value, ...CURVE_RANGE[gp[1]]); };
      // Colour wheels, RGB / master curves and a fitted LUT (remotion/src/grade.ts); null removes one.
      if (gp.length === 1 && ['wheels', 'curves', 'lut'].includes(gp[0])) {
        const v = gradeExtra(gp[0], value);
        return () => { const g = tgt(); if (v == null) delete g[gp[0]]; else g[gp[0]] = v; };
      }
      throw httpError(400, 'Bad change.');
    }
    // All clips at once: the colour grade (above), or position and size (the Edit tab's "Apply to all clips").
    if (all && !(at.length === 2 && at[0] === 'fx' && ['x', 'y', 'scale', 'opacity'].includes(at[1]))) throw httpError(400, 'Only the colour grade, position and size can be changed on all clips at once.');
    // A one-source layout's shot: only its look (fx); its timing is the AI editor's.
    if (key === 'shots' && at.length === 1 && at[0] === 'kind') {
      if (!p.framings || typeof p.framings !== 'object' || !Object.prototype.hasOwnProperty.call(p.framings, value)) throw httpError(400, 'Unknown framing.');
      return () => { item.kind = value; };
    }
    if (key === 'shots' && at.length === 1 && at[0] === 'zoomTo') return () => { if (value == null || Number(value) === 1) delete item.zoomTo; else item.zoomTo = num(value, 1, 2); };
    if (key === 'shots' && at[0] !== 'fx') throw httpError(400, 'For a shot, the Edit tab changes its framing and look.');
    // Added elements (remotion/src/elements.tsx): any of their own fields, checked and clamped.
    if (key === 'elements') {
      if (at.length !== 1 || !EL_FIELDS.has(at[0])) throw httpError(400, 'Bad change.');
      const v = clean(value);
      return () => { if (v === null || v === undefined) delete item[at[0]]; else item[at[0]] = at[0] === 'start' || at[0] === 'end' ? r2(Math.max(0, Number(v) || 0)) : v; };
    }
    // Sound effects (EQ, compressor, reverb, delay, chorus, flanger, distortion, noise reduction, pan):
    // rendered into a copy of the sound by ffmpeg (startAfx). Voice: one setting for the whole voice.
    if (at.length === 1 && at[0] === 'afx') {
      const v = cleanAfx(value);
      afxTouched = true;
      if (key === 'segments') return () => { if (v) p.voiceAfx = v; else { delete p.voiceAfx; delete p.voiceAfxFiles; } };
      return () => { if (v) item.afx = v; else { delete item.afx; delete item.afxFile; } };
    }
    if (at[0] === 'fx') {
      const fxo = () => (item.fx = item.fx && typeof item.fx === 'object' ? item.fx : {});
      if (at.length === 2 && at[1] === 'chroma') return () => { if (value === 'green' || value === 'blue') fxo().chroma = value; else delete fxo().chroma; };
      if (at.length === 2 && at[1] === 'blend') return () => { if (BLENDS.includes(value) && value !== 'normal') fxo().blend = value; else delete fxo().blend; };
      if (at.length === 2 && at[1] === 'keys') { const k = cleanKeys(value); return () => { if (k) fxo().keys = k; else delete fxo().keys; }; }
      if (at.length !== 2 || !FX_RANGE[at[1]]) throw httpError(400, 'Bad change.');
      return () => { fxo()[at[1]] = num(value, ...FX_RANGE[at[1]]); };
    }
    if (OVERLAYS[key] && at.length === 1 && OVERLAYS[key][at[0]]) return () => { item[at[0]] = num(value, ...OVERLAYS[key][at[0]]); };
    if (at.length === 1 && (at[0] === 'volume' || at[0] === 'duckVolume')) return () => { item[at[0]] = num(value, 0, 4); };
    if (at.length === 1 && (at[0] === 'fadeIn' || at[0] === 'fadeOut')) return () => { item[at[0]] = num(value, 0, 30); };
    // A footage cut's transition in from the cut before it (remotion/src/transition.tsx); null removes it.
    if (at.length === 1 && at[0] === 'transition' && key === 'segments') {
      if (!(index >= 1)) throw httpError(400, 'The first clip has nothing before it to transition from.');
      const types = ['crossfade', 'dipBlack', 'dipWhite', 'wipe', 'slide'];
      if (value == null || !types.includes(value.type)) return () => { delete item.transition; };
      return () => { item.transition = { type: value.type, dur: num(value.dur ?? 0.5, 0.1, 3) }; };
    }
    // A whiteboard's speaker circle framing: the point of the footage at the circle's centre, and the zoom.
    if (at.length === 1 && PIP_RANGE[at[0]] && key === 'whiteboards') return () => { item[at[0]] = num(value, ...PIP_RANGE[at[0]]); };
    // Text: only where there is text already.
    let o = item;
    for (const k of at.slice(0, -1)) { o = o?.[k]; if (!o || typeof o !== 'object') throw httpError(400, 'Bad change.'); }
    const last = at[at.length - 1];
    if (typeof o[last] !== 'string' || typeof value !== 'string' || value.length > 4000) throw httpError(400, 'Only existing text can be changed.');
    return () => { o[last] = value; };
  }));
  saveHistory(dir, file);
  plan.forEach((f) => f());
  saveProps(dir, p, file);
  if (afxTouched) startAfx(id);
  return { ok: true, message: afxTouched ? 'Saved. Applying the sound effects…' : 'Saved.', afx: afxTouched };
}

// Several clips at once (drag-select, Shift+A): one backup, one Undo. items = [{key, index}].
// Footage pieces: their output ranges are measured first, then removed from last to first, so each
// ripple (magnetic) is done on times that are still right.
function timelineDeleteMany(id, { items, magnetic = true }, file) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const p = readProps(dir, file);
  const fps = p.fps || 30;
  const list = (Array.isArray(items) ? items : []).filter((x) => x && typeof x.key === 'string' && (Number.isInteger(x.index) || x.key === 'music' || OVERLAYS[x.key]));
  if (!list.length) throw httpError(400, 'Nothing selected.');
  const bounds = segBounds(p);
  const segIdx = [...new Set(list.filter((x) => x.key === 'segments').map((x) => x.index))].filter((i) => bounds[i]).sort((a, b) => b - a);
  const gaps = segIdx.map((i) => [bounds[i].a, bounds[i].b]);
  saveHistory(dir, file);
  // Other clips first (their indexes are unaffected by footage), each list from the end.
  const byKey = new Map();
  for (const x of list) if (x.key !== 'segments') byKey.set(x.key, [...(byKey.get(x.key) || []), x.index]);
  let others = 0;
  for (const [key, idxs] of byKey) {
    if (key === 'music') { if (p.music) { p.music = null; others++; } continue; }
    if (OVERLAYS[key]) { if (p[key]) { delete p[key]; others++; } continue; }
    if (!Array.isArray(p[key])) continue;
    for (const i of [...new Set(idxs)].sort((a, b) => b - a)) if (p[key][i]) { p[key].splice(i, 1); others++; }
  }
  for (const i of segIdx) p.segments.splice(i, 1);
  if (magnetic) for (const [a, b] of gaps) rippleRemove(p, a, b); // gaps are already last-to-first
  const ends = [segBounds(p).at(-1)?.b ?? 0];
  if (!magnetic) for (const v of Object.values(p)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.end === 'number') ends.push(o.end);
  if (!file) p.durationInFrames = Math.max(1, Math.round(Math.max(...ends) * fps));
  saveProps(dir, p, file);
  const cut = gaps.reduce((n, [a, b]) => n + (b - a), 0);
  const parts = [segIdx.length ? `${segIdx.length} footage ${segIdx.length === 1 ? 'piece' : 'pieces'} (${fmtClock(cut)})` : '', others ? `${others} other ${others === 1 ? 'clip' : 'clips'}` : ''].filter(Boolean);
  return { ok: true, message: `Removed ${parts.join(' and ')}${segIdx.length && magnetic ? '; everything after moved earlier' : ''}.` };
}

// The Silence remover's result back into the edit: `keeps` are the parts to keep, in timeline seconds.
// Every footage cut is trimmed to them (frame-accurate, nothing re-encoded); with magnetic on,
// graphics, captions and sounds after each removed pause move earlier with the speech.
// Which Silence remover session made the timeline as it is now, so reopening it shows that work.
// state.silence = { applied: <cuts signature after Apply>, source: {path, name, range, tlStart} };
// work/editor/silence-basis.json = the edit as it was before that Apply (a new Apply starts from it).
const segSig = (p) => crypto.createHash('sha1').update(JSON.stringify((p.segments || []).map((s) => [s.src, s.from, s.to]))).digest('hex').slice(0, 16);
const readState = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(editorDir(dir), 'state.json'), 'utf8')); } catch { return {}; } };
const writeState = (dir, patch) => {
  fs.mkdirSync(editorDir(dir), { recursive: true });
  fs.writeFileSync(path.join(editorDir(dir), 'state.json'), JSON.stringify({ ...readState(dir), ...patch, updated: Date.now() }, null, 2));
};
// The session behind the current timeline, if the cuts are still exactly what its Apply made.
// Two kinds keep their own record and starting point: 'silence' (Remove pauses & fillers) and
// 'unwanted' (Find unwanted parts), so applying one never undoes the other's cuts.
const KINDS = ['silence', 'unwanted'];
function silenceSession(dir, p, kind = 'silence') {
  const s = readState(dir)[kind];
  return s && s.applied === segSig(p) && fs.existsSync(path.join(editorDir(dir), `${kind}-basis.json`)) ? s.source : null;
}

// No timeline yet: Remove pauses & fillers (or Find unwanted parts) on a footage file makes one.
// The edit starts as that whole file (kept as the starting point, so applying again starts from it),
// and the parts to keep (file seconds) become the footage cuts. Vertical footage gets a 9:16 edit.
function videoSize(file) {
  const r = spawnSync(which('ffprobe') || 'ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation:stream_tags=rotate', '-of', 'json', file], { encoding: 'utf8', windowsHide: true });
  try {
    const st = JSON.parse(r.stdout).streams?.[0] ?? {};
    const rot = Math.abs(Number(st.side_data_list?.find((x) => x.rotation != null)?.rotation ?? st.tags?.rotate ?? 0)) % 180;
    return rot === 90 ? { w: st.height, h: st.width } : { w: st.width, h: st.height };
  } catch { return { w: 0, h: 0 }; }
}
function timelineCreate(id, { path: rel, keeps, kind = 'silence' }) {
  if (jobs.has(id)) throw busyError(id);
  if (!KINDS.includes(kind)) throw httpError(400, 'Unknown kind.');
  const dir = projectPath(id);
  const editFile = path.join(dir, 'work', 'edit.json');
  let existing = null;
  try { existing = fs.existsSync(editFile) ? JSON.parse(fs.readFileSync(editFile, 'utf8')) : null; } catch { throw httpError(500, 'work/edit.json is not valid JSON right now.'); }
  if (existing && Array.isArray(existing.segments) && existing.segments.length)
    throw httpError(400, 'This video already has a timeline. Close this and open it again from the timeline, so it works on what is there.');
  if (!existing && fs.existsSync(path.join(dir, 'work', 'promo.json'))) throw httpError(400, 'This video uses the promo layout (work/promo.json). Ask the AI editor instead.');
  const full = resolveMedia(dir, rel);
  if (kindOf(full) !== 'video') throw httpError(400, 'Only a video can start the timeline.');
  const len = probeSeconds(full);
  if (!(len > 0)) throw httpError(400, 'Could not read the length of that video.');
  const k = (Array.isArray(keeps) ? keeps : []).map((x) => [Math.max(0, Number(x[0])), Math.min(len, Number(x[1]))])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b - a > 0.04).sort((x, y) => x[0] - y[0]);
  if (!k.length) throw httpError(400, 'Nothing would be left to keep.');
  const { w, h } = videoSize(full);
  const fps = Math.round(videoFps(full)) || 30;
  const src = `projects/${id}/${rel}`;
  // The edit takes the footage's own shape: vertical footage makes a 9:16 edit (and export).
  const base = { ...(existing ?? EDIT_DEFAULTS(id)), format: h > w ? '9:16' : '16:9', fps, segments: [{ src, from: 0, to: r2(len) }] };
  base.durationInFrames = Math.round(len * fps);
  saveHistory(dir);
  fs.mkdirSync(editorDir(dir), { recursive: true });
  fs.writeFileSync(path.join(editorDir(dir), `${kind}-basis.json`), JSON.stringify(base, null, 2));
  const p = { ...base, segments: k.map(([a, b]) => ({ src, from: r2(a), to: r2(b) })) };
  p.durationInFrames = Math.max(1, Math.round(p.segments.reduce((n, x) => n + (x.to - x.from), 0) * fps));
  fs.mkdirSync(path.join(dir, 'work'), { recursive: true });
  saveEdit(dir, p);
  writeState(dir, { [kind]: { applied: segSig(p), source: { path: rel, name: path.basename(full), range: null, tlStart: 0 } } });
  const cut = len - p.durationInFrames / fps;
  return { ok: true, message: `Made the timeline from ${path.basename(full)} (${base.format}): ${k.length} ${k.length === 1 ? 'part' : 'parts'} kept, ${fmtClock(Math.max(0, cut))} removed.` };
}

function timelineKeep(id, { keeps, magnetic = true, source, kind = 'silence' }) {
  if (!KINDS.includes(kind)) throw httpError(400, 'Unknown kind.');
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const current = loadEdit(dir);
  // Applying again from the same session: start from the edit as it was before the last Apply,
  // so nothing is cut twice. Otherwise this edit becomes the new starting point.
  const basisFile = path.join(editorDir(dir), `${kind}-basis.json`);
  const again = !!silenceSession(dir, current, kind);
  const p = again ? JSON.parse(fs.readFileSync(basisFile, 'utf8')) : current;
  if (!again) { fs.mkdirSync(editorDir(dir), { recursive: true }); fs.writeFileSync(basisFile, JSON.stringify(current, null, 2)); }
  const fps = p.fps || 30;
  const k = (Array.isArray(keeps) ? keeps : []).map((x) => [Number(x[0]), Number(x[1])]).filter(([a, b]) => b - a > 0.02).sort((x, y) => x[0] - y[0]);
  if (!k.length) throw httpError(400, 'Nothing would be left to keep.');
  const bounds = segBounds(p);
  if (!bounds.length) throw httpError(400, 'There is no footage on the timeline.');
  const segs = [];
  (p.segments || []).forEach((s, i) => {
    const { a, b } = bounds[i];
    for (const [k0, k1] of k) {
      const x0 = Math.max(a, k0), x1 = Math.min(b, k1);
      if (x1 - x0 > 0.04) segs.push({ ...s, from: r2(s.from + (x0 - a)), to: r2(s.from + (x1 - a)) });
    }
  });
  // What goes: the gaps between the keeps, inside the footage.
  const lo = bounds[0].a, hi = bounds.at(-1).b;
  const gaps = [];
  let pos = lo;
  for (const [k0, k1] of k) { if (k0 - pos > 0.02) gaps.push([pos, Math.min(k0, hi)]); pos = Math.max(pos, k1); }
  if (hi - pos > 0.02) gaps.push([pos, hi]);
  const cut = gaps.reduce((n, [a, b]) => n + Math.max(0, b - a), 0);
  if (!gaps.length && !again) return { ok: true, message: 'Nothing to remove: the timeline already matches.' };
  saveHistory(dir);
  p.segments = segs;
  if (magnetic) for (const [a, b] of [...gaps].sort((x, y) => y[0] - x[0])) rippleRemove(p, a, b);
  const ends = [segBounds(p).at(-1)?.b ?? 0];
  if (!magnetic) for (const v of Object.values(p)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.end === 'number') ends.push(o.end);
  p.durationInFrames = Math.max(1, Math.round(Math.max(...ends) * fps));
  saveEdit(dir, p);
  if (source && typeof source.path === 'string') writeState(dir, { [kind]: { applied: segSig(p), source } });
  return { ok: true, message: `${again ? 'Updated the timeline: ' : ''}Removed ${gaps.length} ${gaps.length === 1 ? 'part' : 'parts'} (${fmtClock(cut)} in all)${again ? '' : ' from the timeline'}.` };
}

// The timeline's footage as one video (the cuts joined, no graphics), for the Silence remover when
// the timeline is more than one piece of one file. Cached by the cuts it was made from.
const footageJobs = new Map(); // id -> { state: 'running'|'done'|'failed', pct, path, error }
function timelineFootage(id) {
  const dir = projectPath(id);
  const lf = propsFileOf(dir);
  const p = lf ? readProps(dir, lf) : loadEdit(dir);
  // A one-source layout: the parts of its source that play (srcParts).
  const segs = lf && typeof p.src === 'string' ? partsOf(p).map((x) => ({ src: x.src || p.src, from: x.from, to: x.to }))
    : (p.segments || []).filter((s) => typeof s.src === 'string');
  if (!segs.length) throw httpError(400, 'There is no footage on the timeline.');
  const sig = crypto.createHash('sha1').update(JSON.stringify(segs.map((s) => [s.src, s.from, s.to]))).digest('hex').slice(0, 10);
  const rel = `work/timeline-footage-${sig}.mp4`;
  const out = path.join(dir, ...rel.split('/'));
  if (fs.existsSync(out)) return { state: 'done', pct: 100, path: rel };
  const cur = footageJobs.get(id);
  if (cur?.state === 'running') return cur;
  if (jobs.has(id)) throw busyError(id);
  // Older versions are not needed any more.
  for (const n of fs.readdirSync(path.join(dir, 'work'))) if (/^timeline-footage-[0-9a-f]+\.mp4(\.part)?$/.test(n)) fs.rmSync(path.join(dir, 'work', n), { force: true });

  const files = [...new Set(segs.map((s) => s.src))];
  const total = segs.reduce((n, s) => n + (s.to - s.from), 0);
  // This copy is only for the Silence remover to listen to and show; Apply always trims the original
  // files. So it is made quickly: 720p, ultrafast.
  // One file, cuts in order (the usual case, e.g. after removing pauses: hundreds of cuts): read the
  // file ONCE from the first cut and keep only the frames and sound inside the cuts (select). The
  // sound is split into 1 ms pieces first so each cut's length is exact and nothing drifts.
  // Otherwise (several files, or cuts out of order): trim each cut and join them (fine for a few cuts;
  // with many cuts on one input that graph crawls, which is why the first case exists).
  const oneFileInOrder = files.length === 1 && segs.every((s, i) => i === 0 || s.from >= segs[i - 1].to - 0.001);
  let graph, inputs;
  if (oneFileInOrder) {
    const src = path.join(ROOT, ...files[0].split('/'));
    const F = videoFps(src) || p.fps || 30;
    const s0 = Math.max(0, Math.floor((segs[0].from - 1) * F) / F); // start reading a little before the first cut, on a frame
    // A balanced tree of "+": ffmpeg's expression parser gives up on a flat chain of ~100+ terms.
    const tree = (l) => (l.length === 1 ? l[0] : `(${tree(l.slice(0, l.length >> 1))}+${tree(l.slice(l.length >> 1))})`);
    // Sound: exactly the cuts. Picture: whole frames, as many per cut as keep it in step with the sound's
    // running total (so over hundreds of cuts the picture never drifts more than a frame).
    const aTerms = [], vTerms = [];
    let O = 0;
    for (const s of segs) {
      const len = s.to - s.from;
      const c = Math.ceil((O + len) * F - 1e-6) - Math.ceil(O * F - 1e-6);
      const a = Math.round(s.from * F) / F;
      const eps = 0.5 / F;
      aTerms.push(`gte(t,${r3(s.from - s0)})*lt(t,${r3(s.to - s0)})`);
      if (c > 0) vTerms.push(`gte(t,${(a - s0 - eps).toFixed(4)})*lt(t,${(a + c / F - s0 - eps).toFixed(4)})`);
      O += len;
    }
    graph = `[0:v]select='${tree(vTerms)}',setpts=N/FRAME_RATE/TB,scale=-2:720[v];[0:a]asetnsamples=n=48:p=0,aselect='${tree(aTerms)}',asetpts=N/SR/TB[a]`;
    inputs = ['-ss', String(s0), '-i', src];
  } else {
    graph = segs.map((s, i) => {
      const k = files.indexOf(s.src);
      return `[${k}:v]trim=start=${s.from}:end=${s.to},setpts=PTS-STARTPTS,scale=-2:720[v${i}];[${k}:a]atrim=start=${s.from}:end=${s.to},asetpts=PTS-STARTPTS[a${i}];`;
    }).join('') + segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${segs.length}:v=1:a=1[v][a]`;
    inputs = files.flatMap((f) => ['-i', path.join(ROOT, ...f.split('/'))]);
  }
  const script = path.join(editorDir(dir), 'timeline-footage.filter');
  fs.mkdirSync(editorDir(dir), { recursive: true });
  fs.writeFileSync(script, graph);
  const st = { state: 'running', pct: 0, path: rel, error: null };
  footageJobs.set(id, st);
  // -/filter_complex reads the graph from the file (ffmpeg 7+; -filter_complex_script is gone).
  const args = ['-y', ...inputs, '-/filter_complex', script, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-progress', 'pipe:1', '-nostats', '-f', 'mp4', out + '.part'];
  const child = spawn(which('ffmpeg') || 'ffmpeg', args, { windowsHide: true });
  const me = { id, kind: 'export', child, stopped: false };
  jobs.set(id, me);
  let tail = '';
  child.stdout.on('data', (d) => { const m = String(d).match(/out_time_us=(\d+)/g); if (m) st.pct = Math.min(99, Math.round((Number(m.at(-1).split('=')[1]) / 1e6 / total) * 100)); });
  child.stderr.on('data', (d) => { tail = (tail + d).slice(-2000); });
  child.on('close', (code) => {
    if (jobs.get(id) === me) jobs.delete(id);
    drainQueue(id);
    if (code === 0) { fs.renameSync(out + '.part', out); st.state = 'done'; st.pct = 100; }
    else { fs.rmSync(out + '.part', { force: true }); st.state = 'failed'; st.error = tail.trim().split('\n').slice(-2).join(' ') || `ffmpeg exit ${code}`; }
  });
  return st;
}

// ---------- speech to words on the graphics card (whisper.cpp CUDA build) ----------
// "Find unwanted parts" in the Video Editor: much faster than Whisper in the browser, which only gets
// the built-in graphics chip. Same model as the editing pipeline (large-v3-turbo), word timings like
// tools/transcribe.py. Words come back as {w, s, e} in seconds from the start of the part.
// On the Linux server there is no graphics card: the CPU build of whisper.cpp in the image (slower).
const GPU_WHISPER = process.platform === 'win32'
  ? path.join(ROOT, 'tools', 'whisper-cuda', 'Release', 'whisper-cli.exe')
  : process.env.WHISPER_CLI || '/usr/local/bin/whisper-cli';
const ASR_MODEL = path.join(ROOT, 'models', 'ggml-large-v3-turbo-q5_0.bin');
const gpuWhisperReady = () => fs.existsSync(GPU_WHISPER) && fs.existsSync(ASR_MODEL);
const asrJobs = new Map(); // key -> { state: 'running'|'done'|'failed', stage, pct, words, error }
let asrBusy = null; // one at a time: they share the graphics card

// Online first: ElevenLabs Scribe, when ELEVENLABS_API_KEY is in .env / .env.local. Only a small
// mp3 of the sound is uploaded, so this PC's graphics card and processor stay free. If Scribe fails
// (no internet, no credits) the graphics card runs as before.
function elevenKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  for (const name of ['.env.local', '.env']) {
    let text = '';
    try { text = fs.readFileSync(path.join(ROOT, name), 'utf8'); } catch { continue; }
    const m = text.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.*?)\s*$/m);
    const v = m && m[1].replace(/^(['"])(.*)\1$/, '$2');
    if (v) return v;
  }
  return null;
}

async function scribeWords(file, key) {
  const form = new FormData();
  form.append('model_id', process.env.ELEVENLABS_STT_MODEL || 'scribe_v1');
  form.append('timestamps_granularity', 'word');
  form.append('tag_audio_events', 'false');
  form.append('language_code', 'eng');
  form.append('file', new Blob([fs.readFileSync(file)], { type: 'audio/mpeg' }), 'audio.mp3');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: form, signal: AbortSignal.timeout(10 * 60 * 1000) });
  if (!r.ok) throw new Error(`ElevenLabs Scribe ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const words = [];
  for (const x of j.words || []) {
    if ((x.type || 'word') !== 'word') continue;
    const txt = String(x.text || '').trim();
    if (!txt) continue;
    if (words.length && /^[.,!?;:]/.test(txt)) { words.at(-1).w += txt; continue; }
    words.push({ w: ' ' + txt, s: Number(x.start), e: Number(x.end) });
  }
  return words;
}

function startTranscribe(id, { path: rel, start, end }) {
  const key11 = elevenKey();
  if (key11) {
    const dir = projectPath(id);
    const full = resolveMedia(dir, String(rel || ''));
    const a = Math.max(0, Number(start) || 0), b = Number(end) || 0;
    const key = `${id}|${rel}|${a}|${b}|${fs.statSync(full).mtimeMs}|online`;
    const cur = asrJobs.get(key);
    if (cur && cur.state !== 'failed') return { key, ...cur };
    const st = { state: 'running', stage: 'Reading the sound', pct: 0, words: null, error: null };
    asrJobs.set(key, st);
    const mp3 = path.join(os.tmpdir(), `studio-asr-${crypto.randomBytes(6).toString('hex')}.mp3`);
    const ff = spawn(which('ffmpeg') || 'ffmpeg', ['-v', 'error', '-y', ...(a ? ['-ss', String(a)] : []), ...(b > a ? ['-t', String(b - a)] : []), '-i', full, '-vn', '-ac', '1', '-ar', '22050', '-b:a', '64k', mp3], { windowsHide: true });
    const fail = (err) => { fs.rmSync(mp3, { force: true }); st.state = 'failed'; st.error = String(err).slice(0, 400); };
    ff.on('error', (e) => fail(e.message));
    ff.on('close', async (code) => {
      if (code !== 0) return fail(`Could not read the sound (ffmpeg ${code}).`);
      st.stage = 'Listening to the words (online)';
      st.pct = 10;
      // No progress from Scribe: creep the bar towards 90% (about 1 s of work per 10 s of sound).
      const secs = Math.max(5, (b > a ? b - a : 60) / 10);
      const t0 = Date.now();
      const tick = setInterval(() => { st.pct = Math.min(90, 10 + Math.round(80 * (1 - Math.exp(-(Date.now() - t0) / 1000 / secs)))); }, 500);
      try {
        st.words = await scribeWords(mp3, key11);
        st.state = 'done';
        st.pct = 100;
        fs.rmSync(mp3, { force: true });
      } catch (e) {
        console.error('Scribe failed, using the graphics card:', e?.message || e);
        fs.rmSync(mp3, { force: true });
        asrJobs.delete(key);
        // Hand the job to the graphics card: the page polls by key, so copy its state across as it runs.
        try {
          const g = startTranscribe_gpu(id, { path: rel, start, end });
          const sync = setInterval(() => {
            const gs = asrJobs.get(g.key) || g;
            Object.assign(st, { state: gs.state, stage: gs.stage, pct: gs.pct, words: gs.words, error: gs.error });
            if (gs.state !== 'running') clearInterval(sync);
          }, 500);
          asrJobs.set(key, st);
        } catch (e2) { fail(`Online speech-to-text failed (${e?.message || e}) and the graphics card is not available: ${e2?.message || e2}`); asrJobs.set(key, st); }
      } finally { clearInterval(tick); }
    });
    return { key, ...st };
  }
  return startTranscribe_gpu(id, { path: rel, start, end });
}

function startTranscribe_gpu(id, { path: rel, start, end }) {
  if (!gpuWhisperReady()) throw httpError(404, 'The graphics-card speech engine is not installed.');
  const dir = projectPath(id);
  const full = resolveMedia(dir, String(rel || ''));
  const a = Math.max(0, Number(start) || 0), b = Number(end) || 0;
  const key = `${id}|${rel}|${a}|${b}|${fs.statSync(full).mtimeMs}`;
  const cur = asrJobs.get(key);
  if (cur && cur.state !== 'failed') return { key, ...cur };
  if (asrBusy && asrBusy !== key) throw httpError(409, 'The speech engine is busy with another video. Try again in a moment.');
  const st = { state: 'running', stage: 'Reading the sound', pct: 0, words: null, error: null };
  asrJobs.set(key, st);
  asrBusy = key;
  const tmp = path.join(os.tmpdir(), `studio-asr-${crypto.randomBytes(6).toString('hex')}`);
  const wav = tmp + '.wav';
  const done = (err) => {
    if (asrBusy === key) asrBusy = null;
    for (const f of [wav, tmp + '.json']) fs.rmSync(f, { force: true });
    if (err) { st.state = 'failed'; st.error = String(err).slice(0, 400); }
  };
  const ff = spawn(which('ffmpeg') || 'ffmpeg', ['-v', 'error', '-y', ...(a ? ['-ss', String(a)] : []), ...(b > a ? ['-t', String(b - a)] : []), '-i', full, '-vn', '-ac', '1', '-ar', '16000', wav], { windowsHide: true });
  ff.on('error', (e) => done(e.message));
  ff.on('close', (code) => {
    if (code !== 0) return done(`Could not read the sound (ffmpeg ${code}).`);
    st.stage = 'Listening to the words (graphics card)';
    // Single pass (-bs 1 -bo 1) and flash attention (-fa): measured on the GTX 1650, 60 s of speech in
    // 15 s instead of 17.5 s, same words. (base.en was faster but invented repeats, so it is not used.)
    const w = spawn(GPU_WHISPER, ['-m', ASR_MODEL, '-f', wav, '-l', 'en', '-ml', '1', '-sow', '-bs', '1', '-bo', '1', '-fa', '-oj', '-of', tmp, '-pp'], { windowsHide: true });
    let tail = '';
    w.stdout.on('data', () => {}); // the words as text: not needed, the JSON has them
    w.stderr.on('data', (d) => {
      const s = String(d);
      tail = (tail + s).slice(-1500);
      const m = s.match(/progress =\s*(\d+)%/g);
      if (m) st.pct = Number(m.at(-1).match(/(\d+)%/)[1]);
    });
    w.on('error', (e) => done(e.message));
    w.on('close', (code2) => {
      if (code2 !== 0) return done(`The speech engine stopped (${code2}): ${tail.trim().split('\n').slice(-2).join(' ')}`);
      try {
        const j = JSON.parse(fs.readFileSync(tmp + '.json', 'utf8'));
        // One token per segment: glue pieces without a leading space onto the word before (like transcribe.py).
        const words = [];
        for (const seg of j.transcription || []) {
          const raw = String(seg.text || '');
          const txt = raw.trim();
          if (!txt || txt.startsWith('[')) continue;
          const s = seg.offsets.from / 1000, e = seg.offsets.to / 1000;
          if (words.length && (!raw.startsWith(' ') || /^[.,!?;:]/.test(txt))) { words.at(-1).w += txt; words.at(-1).e = Math.max(words.at(-1).e, e); }
          else words.push({ w: ' ' + txt, s, e });
        }
        st.words = words;
        st.state = 'done';
        st.pct = 100;
        done(null);
      } catch (e) { done(`Could not read the words: ${e.message}`); }
    });
  });
  return { key, ...st };
}

function timelineUndo(id) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const h = path.join(editorDir(dir), 'history');
  const last = (fs.existsSync(h) ? fs.readdirSync(h) : []).filter((n) => /^edit-\d+\./.test(n)).sort().pop();
  if (!last) throw httpError(404, 'Nothing to undo.');
  const { file, layout } = historyTarget(dir, last);
  const editFile = path.join(dir, 'work', file);
  keepState(dir, 'redo', file, layout); // so Redo can put it back
  if (last.endsWith('.none')) fs.rmSync(editFile, { force: true });
  else fs.copyFileSync(path.join(h, last), editFile);
  fs.rmSync(path.join(h, last), { force: true });
  return { ok: true };
}

// Redo: the change the last Undo took back (until a new change is made).
function timelineRedo(id) {
  if (jobs.has(id)) throw busyError(id);
  const dir = projectPath(id);
  const h = path.join(editorDir(dir), 'history');
  const last = (fs.existsSync(h) ? fs.readdirSync(h) : []).filter((n) => /^redo-\d+\./.test(n)).sort().pop();
  if (!last) throw httpError(404, 'Nothing to redo.');
  const { file, layout } = historyTarget(dir, last);
  const editFile = path.join(dir, 'work', file);
  keepState(dir, 'edit', file, layout); // Undo works again after a Redo
  if (last.endsWith('.none')) fs.rmSync(editFile, { force: true });
  else fs.copyFileSync(path.join(h, last), editFile);
  fs.rmSync(path.join(h, last), { force: true });
  return { ok: true };
}

const r3 = (x) => Math.round(x * 1000) / 1000;
// A video file's frame rate (e.g. 30, 29.97), from ffprobe.
function videoFps(file) {
  const r = spawnSync(which('ffprobe') || 'ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', file], { encoding: 'utf8', windowsHide: true });
  const [n, d] = String(r.stdout || '').trim().split('/').map(Number);
  return n && d ? n / d : 0;
}
const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function stopJob(id) {
  const job = jobs.get(id);
  if (!job) return false;
  job.stopped = true;
  if (!job.child) return true;
  // Kill the whole tree: Claude starts python, ffmpeg and node renders under it.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(job.child.pid), '/T', '/F'], { windowsHide: true });
  else {
    // The job leads its own process group (OWN_GROUP): signal the group so its python, ffmpeg
    // and Remotion children stop too. Fall back to the process alone if the group is gone.
    try { process.kill(-job.child.pid, 'SIGTERM'); } catch { try { job.child.kill('SIGTERM'); } catch {} }
  }
  return true;
}

// ---------- http ----------
function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

// The skills in the editing folder's skills/ (where every edit skill lives), plus any extra ones only in
// ~/.claude/skills: name and description from each SKILL.md's frontmatter. The editing folder wins a clash.
async function listSkills() {
  const out = [];
  const seen = new Set();
  for (const dir of [path.join(ROOT, 'skills'), path.join(os.homedir(), '.claude', 'skills')]) {
    for (const s of await readSkillDir(dir)) {
      if (seen.has(s.name)) continue;
      seen.add(s.name);
      out.push(s);
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

async function readSkillDir(dir) {
  let names = [];
  try { names = await fsp.readdir(dir); } catch { return []; }
  const out = [];
  for (const n of names) {
    let text = '';
    try { text = await fsp.readFile(path.join(dir, n, 'SKILL.md'), 'utf8'); } catch { continue; }
    const lines = text.split(/\r?\n/);
    if (lines[0].trim() !== '---') continue;
    const fm = {};
    for (const line of lines.slice(1)) {
      if (line.trim() === '---') break;
      const i = line.indexOf(':');
      if (i > 0 && !line.startsWith(' ')) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    }
    out.push({ name: fm.name || n, description: (fm.description || '').slice(0, 400) });
  }
  return out;
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 1e6) throw httpError(413, 'Too large.'); }
  try { return JSON.parse(s || '{}'); } catch { throw httpError(400, 'Bad JSON.'); }
}

const safeName = (n) => {
  const b = path.basename(String(n || '')).replace(/[<>:"|?*\x00-\x1f]/g, '').trim();
  if (!b || b === '.' || b === '..') throw httpError(400, 'Bad file name.');
  return b;
};

const MIME = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.srt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.vtt': 'text/vtt' };

function serveFile(req, res, file, download) {
  const stat = fs.statSync(file);
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  if (download) headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(file))}`;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    let start = range[1] ? Number(range[1]) : stat.size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : stat.size - 1;
    if (!range[1]) end = stat.size - 1;
    if (start >= stat.size || start < 0 || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
    end = Math.min(end, stat.size - 1);
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin) {
    if (!ORIGINS.has(origin)) { res.writeHead(403); return res.end('Origin not allowed.'); }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Editor-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  try {
    if (parts[0] !== 'api') throw httpError(404, 'Not found.');
    // Only answer requests addressed to this PC by name/IP, so a web page that re-points
    // its own domain at 127.0.0.1 (DNS rebinding) is turned away.
    const host = String(req.headers.host || '').toLowerCase();
    const hostOk = CLOUD ? !!PUBLIC_HOST && host === PUBLIC_HOST : host === `127.0.0.1:${PORT}` || host === `localhost:${PORT}`;
    if (!hostOk) throw httpError(403, 'Wrong host.');
    if (parts[1] === 'ping') return send(res, 200, { ok: true, app: 'video-editor-bridge', cloud: CLOUD });
    // POST /api/session {ticket} (cloud only) -> a session token, for a ticket the Work app signed.
    if (parts[1] === 'session' && req.method === 'POST') {
      if (!origin || !ORIGINS.has(origin)) throw httpError(403, 'Only the Work app can connect.');
      const { ticket } = await readJson(req);
      return send(res, 200, openSession(ticket));
    }
    // GET /api/pair -> the token, but only for the Studio pages (browsers always send Origin
    // on these requests and a page cannot fake it). So the page connects by itself: nothing to paste.
    // Never on the cloud server: there any program could send that Origin header.
    if (parts[1] === 'pair') {
      if (CLOUD) throw httpError(404, 'Not found.');
      if (!origin || !ORIGINS.has(origin)) throw httpError(403, 'Only Content Studio can connect.');
      return send(res, 200, { token: TOKEN });
    }
    // Live preview: GET /api/live/<token>/ (the page), /live.js (the bundle), /static/projects/... and
    // /static/assets/... (the files edit.json names, as staticFile() asks for them). The token is in the
    // path because staticFile() builds the URLs. Only the Studio pages may frame it.
    if (parts[1] === 'live') {
      if (!tokenOk(parts[2])) throw httpError(401, 'Wrong or missing editor token.');
      res.setHeader('Content-Security-Policy', `frame-ancestors ${[...ORIGINS].join(' ')}`);
      const base = `/api/live/${encodeURIComponent(parts[2])}`;
      const rest = parts.slice(3);
      if (!rest.length) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(livePage(base)); }
      // /version: when the preview's code last changed (remotion/src or the entry). The Studio page checks
      // it and reloads the preview by itself when it changes, so nobody has to refresh.
      if (rest.length === 1 && rest[0] === 'version') {
        const v = Math.max(newestFile(path.join(ROOT, 'remotion', 'src')), fs.statSync(path.join(LIVE_DIR, 'entry.tsx')).mtimeMs);
        return send(res, 200, { v });
      }
      if (rest.length === 1 && rest[0] === 'live.js') {
        const f = await liveBundle();
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
        return fs.createReadStream(f).pipe(res);
      }
      if (rest[0] === 'static' && (rest[1] === 'projects' || rest[1] === 'assets')) {
        const top = path.join(ROOT, rest[1]);
        const full = path.resolve(top, ...rest.slice(2));
        if (!full.startsWith(top + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) throw httpError(404, 'File not found.');
        return serveFile(req, res, full, false);
      }
      throw httpError(404, 'Not found.');
    }
    if (!tokenOk(req.headers['x-editor-token'] || url.searchParams.get('t'))) throw httpError(401, 'Wrong or missing editor token.');

    // GET /api/skills -> [{name, description}] from skills/<name>/SKILL.md (+ ~/.claude/skills), read fresh each
    // time, so a skill made in the AI editor chat shows up in the 1st draft choices straight away.
    // GET /api/compute -> {mode: 'lambda' | 'local', lambdaReady}; POST /api/compute {mode}
    // The Lambda / Local switch in the AI editor panel. Lambda is the default (no .compute-local file).
    if (parts[1] === 'compute') {
      if (req.method === 'POST') {
        const { mode } = await readJson(req);
        if (mode !== 'lambda' && mode !== 'local') throw httpError(400, 'mode must be lambda or local.');
        setComputeLocal(mode === 'local');
      }
      return send(res, 200, { mode: computeLocal() ? 'local' : 'lambda', lambdaReady: !!lambdaConfig() || computeLocal() });
    }

    if (parts[1] === 'skills') return send(res, 200, { skills: await listSkills() });

    // Daily moral stories (stories.mjs): GET /api/stories, POST /api/stories/<action> {day, …}
    if (parts[1] === 'stories') return send(res, 200, await stories.route(req, parts, () => readJson(req)));

    // GET /api/health
    if (parts[1] === 'health') return send(res, 200, { ok: true, root: ROOT, claude: findClaude(), busy: [...jobs.keys()], gpuWhisper: gpuWhisperReady() || !!elevenKey(), onlineSpeech: !!elevenKey() });

    // Sign-in: GET /api/auth/status, POST /api/auth/login {kind?}, GET /api/auth/login,
    // POST /api/auth/code {code}, POST /api/auth/cancel, POST /api/auth/logout
    if (parts[1] === 'auth') {
      const a = parts[2];
      if (a === 'status') return send(res, 200, await authStatus());
      if (a === 'login' && req.method === 'GET') return send(res, 200, loginView());
      if (a === 'login' && req.method === 'POST') {
        const { kind } = await readJson(req);
        await startLogin(kind);
        return send(res, 200, loginView());
      }
      if (a === 'code' && req.method === 'POST') {
        const { code } = await readJson(req);
        if (login?.state !== 'waiting') throw httpError(409, 'Start the sign-in first.');
        const c = String(code || '').trim();
        if (!c || c.length > 2000) throw httpError(400, 'Paste the code from the sign-in page.');
        login.child.stdin.write(c + '\n');
        return send(res, 200, loginView());
      }
      if (a === 'cancel' && req.method === 'POST') {
        if (login?.state === 'waiting') { login.state = 'failed'; login.message = 'Cancelled.'; login.child.kill(); }
        return send(res, 200, loginView());
      }
      if (a === 'logout' && req.method === 'POST') {
        if (jobs.size) throw httpError(409, 'Wait until the editor has finished, or stop it first.');
        await new Promise((ok) => execFile(findClaude(), ['auth', 'logout'], { env: cleanEnv(), windowsHide: true, timeout: 30000 }, () => ok()));
        return send(res, 200, await authStatus());
      }
    }

    // GET /api/projects   POST /api/projects {name, group?}
    if (parts[1] === 'projects' && parts.length === 2) {
      if (req.method === 'GET') return send(res, 200, { projects: listProjects(), busy: [...jobs.keys()] });
      if (req.method === 'POST') {
        const b = await readJson(req);
        const name = safeName(b.name);
        const id = b.group ? `${safeName(b.group)}/${name}` : name;
        const dir = projectPath(id);
        if (fs.existsSync(dir)) throw httpError(409, 'A project with that name already exists.');
        for (const d of ['raw', 'work', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
        return send(res, 200, { id });
      }
    }

    // POST /api/projects/remove {id} -> takes a project that was opened from another folder off the
    // list by deleting only its link in projects\. The folder and everything in it stay untouched.
    if (parts[1] === 'projects' && parts[2] === 'remove' && req.method === 'POST') {
      const { id } = await readJson(req);
      const link = projectPath(String(id || ''));
      let st;
      try { st = fs.lstatSync(link); } catch { throw httpError(404, 'Project not found.'); }
      if (!st.isSymbolicLink()) throw httpError(400, 'This project lives in the projects folder itself, so it is not removed from here.');
      if (jobs.has(id)) throw httpError(409, 'Stop the editor or the export on this project first.');
      fs.unlinkSync(link); // removes the junction only
      return send(res, 200, { ok: true });
    }

    // POST /api/pick-folder {title} -> shows the Windows "Select folder" window and answers the chosen
    // path ({ path }) or { cancelled: true }. Opens nothing: the 1st draft's B-roll box uses it.
    if (parts[1] === 'pick-folder' && req.method === 'POST') {
      const body = await readJson(req);
      const picked = await pickFolder(body.title || 'Choose the B-roll folder');
      return send(res, 200, picked ? { path: picked } : { cancelled: true });
    }

    // POST /api/open-folder -> shows the Windows "Select folder" window on this PC and opens
    // the chosen folder as a project. Answers { id } or { cancelled: true }.
    // A typed path ({path}) skips the window, like "Add from this PC".
    if (parts[1] === 'open-folder' && req.method === 'POST') {
      const body = await readJson(req);
      const typed = String(body.path || '').trim().replace(/^"|"$/g, '');
      const picked = typed || await pickFolder(body.title);
      if (!picked) return send(res, 200, { cancelled: true });
      return send(res, 200, openFolder(picked));
    }

    // /api/p/<action>?id=<project id>
    if (parts[1] === 'p') {
      const id = url.searchParams.get('id') || '';
      const dir = projectPath(id);
      const action = parts[2];

      if (action === 'detail') return send(res, 200, projectDetail(id));

      // POST /api/p/timeline-add?id= {path, track: V1|V2|A1, at}   POST /api/p/timeline-undo?id=
      if (action === 'timeline-add' && req.method === 'POST') {
        const b = await readJson(req);
        if (b.track === 'V3') return send(res, 200, pipAdd(id, b)); // picture in picture, any layout
        const chosenL = propsFor(dir);
        if (oneSource(chosenL)) return send(res, 200, layoutAdd(id, chosenL, b));
        editLayoutOnly(dir);
        return send(res, 200, timelineAdd(id, b));
      }
      // GET /api/p/timelines?id= -> {active, list} · POST {op: new|duplicate|switch|rename|delete, name?, target?}
      if (action === 'timelines') return send(res, 200, timelinesOp(id, req.method === 'POST' ? await readJson(req) : { op: 'list' }));
      // POST /api/p/element-add?id= {el} -> a text, shape, image / SVG, emoji or background on the edit
      if (action === 'element-add' && req.method === 'POST') return send(res, 200, elementAdd(id, await readJson(req)));
      // POST /api/p/captions-set?id= {captions?: [{start, end, text}], mode: replace|add, karaoke?: {on, color}}
      if (action === 'captions-set' && req.method === 'POST') return send(res, 200, captionsSet(id, await readJson(req)));
      // GET /api/p/project-file?id= -> the edit as one JSON file · POST /api/p/project-import?id= {bundle}
      if (action === 'project-file' && req.method === 'GET') return send(res, 200, projectFile(id));
      if (action === 'project-import' && req.method === 'POST') return send(res, 200, projectImport(id, await readJson(req)));
      // GET /api/p/afx-status?id= -> {running, error}: the sound effects copies being made
      if (action === 'afx-status' && req.method === 'GET') { const a = afxJobs.get(id); return send(res, 200, { running: !!a?.running, error: a?.error || null }); }
      if (action === 'timeline-undo' && req.method === 'POST') return send(res, 200, timelineUndo(id));
      if (action === 'timeline-redo' && req.method === 'POST') return send(res, 200, timelineRedo(id));
      // GET /api/p/audio-info?id=&path=projects/... -> {state, rate, peaks, bpm, beats} (state running: ask again)
      if (action === 'audio-info' && req.method === 'GET') return send(res, 200, audioInfo(id, url.searchParams.get('path')));
      // POST /api/p/timeline-edit?id= {op: split|delete, key, index, at?, magnetic?}
      if (action === 'timeline-edit' && req.method === 'POST') {
        const b = await readJson(req);
        const chosen = propsFor(dir);
        if (OVERLAYS[b.key] && b.op !== 'set' && b.op !== 'delete-many') return send(res, 200, overlayEdit(id, propsFileOf(dir), b));
        if (oneSource(chosen)) {
          // One-source layouts: everything is edited here. The voice (src) and music sound go through
          // layoutSet; other changes in the Edit tab through timelineSet; timing through layoutEdit.
          const lf = path.basename(chosen.file);
          if (b.op === 'set') return send(res, 200, b.key === 'src' || b.key === 'music' ? layoutSet(id, chosen, b) : timelineSet(id, b, lf));
          return send(res, 200, layoutEdit(id, chosen, b));
        }
        if (chosen && chosen.comp !== 'Edit') {
          // The Promo layout: added elements and A2 sounds are edited in its own file.
          const lf = path.basename(chosen.file);
          const own = (k) => k === 'elements' || k === 'sounds';
          if (b.op === 'set' && own(b.key)) return send(res, 200, timelineSet(id, b, lf));
          if (b.op === 'delete-many' && Array.isArray(b.items) && b.items.length && b.items.every((x) => own(x?.key))) return send(res, 200, timelineDeleteMany(id, b, lf));
          if (['split', 'delete', 'trim'].includes(b.op) && own(b.key)) return send(res, 200, timelineEdit(id, b, lf));
        }
        editLayoutOnly(dir);
        return send(res, 200, b.op === 'delete-many' ? timelineDeleteMany(id, b) : b.op === 'set' ? timelineSet(id, b) : timelineEdit(id, b));
      }
      // POST /api/p/timeline-keep?id= {keeps: [[start, end], …] in timeline seconds, magnetic}
      if (action === 'timeline-keep' && req.method === 'POST') {
        const chosenK = propsFor(dir);
        if (oneSource(chosenK)) return send(res, 200, layoutKeep(id, chosenK, await readJson(req)));
        editLayoutOnly(dir);
        return send(res, 200, timelineKeep(id, await readJson(req)));
      }
      // POST /api/p/timeline-create?id= {path, keeps: [[from, to], …] file seconds, kind} -> the first timeline, from one footage file
      if (action === 'timeline-create' && req.method === 'POST') return send(res, 200, timelineCreate(id, await readJson(req)));
      // POST /api/p/timeline-footage?id= -> starts (or finds) the joined footage video; GET polls it
      if (action === 'timeline-footage') {
        if (req.method === 'POST') return send(res, 200, timelineFootage(id));
        return send(res, 200, footageJobs.get(id) || { state: 'none' });
      }

      // GET /api/p/timeline?id= -> the props that drive the Remotion render:
      // work/edit.json ("Edit" composition) or work/promo.json ("Promo"), whichever is newer.
      if (action === 'timeline') {
        const chosen = propsFor(dir);
        const pick = chosen?.file;
        if (!pick) return send(res, 200, { file: null, data: null });
        let data = null;
        try { data = JSON.parse(fs.readFileSync(pick, 'utf8')); } catch { throw httpError(500, `${path.basename(pick)} is not valid JSON right now.`); }
        // silence: the Silence remover session that made these cuts (reopening it shows that work).
        const isEdit = path.basename(pick) === 'edit.json';
        const silence = isEdit ? silenceSession(dir, data) : null;
        const unwanted = isEdit ? silenceSession(dir, data, 'unwanted') : null;
        return send(res, 200, { file: `work/${path.basename(pick)}`, composition: chosen.comp, modified: fs.statSync(pick).mtimeMs, data, silence, unwanted });
      }
      if (action === 'chat') { drainQueue(id); return send(res, 200, { events: readLog(dir), running: jobs.has(id), queue: readQueue(dir), progress: jobs.get(id)?.progress || null }); }

      if (action === 'stream') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
        res.write(`data: ${JSON.stringify({ kind: 'state', running: jobs.has(id) })}\n\n`);
        res.write(`data: ${JSON.stringify({ kind: 'queue', items: readQueue(dir) })}\n\n`);
        if (jobs.get(id)?.progress) res.write(`data: ${JSON.stringify({ kind: 'progress', ...jobs.get(id).progress })}\n\n`);
        if (!listeners.has(id)) listeners.set(id, new Set());
        listeners.get(id).add(res);
        const ping = setInterval(() => res.write(': ping\n\n'), 20000);
        req.on('close', () => { clearInterval(ping); listeners.get(id)?.delete(res); });
        return;
      }

      if (action === 'message' && req.method === 'POST') {
        const { text } = await readJson(req);
        if (!String(text || '').trim()) throw httpError(400, 'Write a message first.');
        // Busy (or others already waiting): it waits its turn and is sent when the video is free.
        if (jobs.has(id) || readQueue(dir).length) { enqueue(id, String(text).trim()); drainQueue(id); return send(res, 200, { ok: true, queued: true }); }
        runTurn(id, String(text).trim());
        return send(res, 200, { ok: true, queued: false });
      }
      // POST /api/p/unqueue?id= {qid}: take back a message that is still waiting.
      if (action === 'unqueue' && req.method === 'POST') {
        const { qid } = await readJson(req);
        unqueue(id, String(qid || ''));
        return send(res, 200, { queue: readQueue(dir) });
      }

      if (action === 'stop' && req.method === 'POST') return send(res, 200, { stopped: stopJob(id) });

      // GET /api/p/export?id=  -> what can be exported and the current/last export
      // POST /api/p/export?id= {mode:'preview'|'final'|'cancel'}
      if (action === 'export') {
        if (req.method === 'POST') {
          const { mode, opts } = await readJson(req);
          if (mode === 'cancel') { if (jobs.get(id)?.kind === 'export') stopJob(id); }
          else if (['preview', 'final', 'custom'].includes(mode)) startExport(id, mode, opts || {});
          else throw httpError(400, 'Pick preview, final or a format.');
        }
        const p = propsFor(dir);
        const name = path.basename(dir);
        // The newest copy: "name.mp4", or "name (2).mp4" when the old one was locked by a player.
        const info = (rel) => { const f = newestCopy(path.join(dir, ...rel.split('/'))); return f ? { path: `out/${path.basename(f)}`, size: fs.statSync(f).size, modified: fs.statSync(f).mtimeMs } : null; };
        return send(res, 200, {
          ready: !!p,
          props: p ? `work/${path.basename(p.file)}` : null,
          propsModified: p ? fs.statSync(p.file).mtimeMs : null,
          final: info(`out/${name}.mp4`),
          preview: info(`out/${name} - phone preview.mp4`),
          job: exportState.get(id) || null,
          busy: jobs.has(id) ? { id, kind: jobs.get(id).kind || 'editor' } : null,
        });
      }

      // GET /api/p/state?id=  POST /api/p/state?id= {…}  -> work/editor/state.json
      // Small page state that must survive a reload, e.g. where the 1st draft stands
      // (storyboard being made, storyboard to approve, draft being rendered, draft ready).
      if (action === 'state') {
        const f = path.join(editorDir(dir), 'state.json');
        let cur = {};
        try { cur = JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
        if (req.method === 'POST') {
          const patch = await readJson(req);
          cur = { ...cur, ...patch, updated: Date.now() };
          fs.mkdirSync(editorDir(dir), { recursive: true });
          fs.writeFileSync(f, JSON.stringify(cur, null, 2));
        }
        return send(res, 200, cur);
      }

      if (action === 'new-chat' && req.method === 'POST') {
        if (jobs.has(id)) throw httpError(409, 'Stop the editor first.');
        writeSession(dir, { ...readSession(dir), sessionId: null, updated: Date.now() });
        emit(id, dir, { kind: 'note', text: 'Started a new conversation. The project files are unchanged.' });
        return send(res, 200, { ok: true });
      }

      // POST /api/p/upload?id=&name=[&dir=raw|work|out]  (raw request body = the file) -> <dir>/<name>
      // Raw footage from the page, and the files the Silence remover exports (video -> raw/, cut list -> work/).
      if (action === 'upload' && req.method === 'POST') {
        const name = safeName(url.searchParams.get('name'));
        // attach: files added to the AI editor chat (notes, a SKILL.md, a .zip of a skill…), in work/attachments.
        const SUBS = { raw: 'raw', work: 'work', out: 'out', attach: path.join('work', 'attachments') };
        const sub = SUBS[url.searchParams.get('dir') || 'raw'];
        if (!sub) throw httpError(400, 'Files can only go into raw, work or out.');
        fs.mkdirSync(path.join(dir, sub), { recursive: true });
        const target = path.join(dir, sub, name);
        const tmp = target + '.uploading';
        await new Promise((ok, bad) => {
          const w = fs.createWriteStream(tmp);
          req.pipe(w);
          w.on('finish', ok);
          w.on('error', bad);
          req.on('aborted', () => bad(httpError(400, 'Upload cancelled.')));
        }).catch(async (e) => { await fsp.rm(tmp, { force: true }); throw e; });
        await fsp.rename(tmp, target);
        return send(res, 200, { ok: true, path: `${sub}/${name}` });
      }

      // POST /api/p/add-local?id=  {path} -> copies a file already on this PC into raw/
      if (action === 'add-local' && req.method === 'POST') {
        const { path: src } = await readJson(req);
        const from = path.resolve(String(src || '').replace(/^"|"$/g, ''));
        if (!fs.existsSync(from) || !fs.statSync(from).isFile()) throw httpError(404, 'No file at that path on this PC.');
        fs.mkdirSync(path.join(dir, 'raw'), { recursive: true });
        const target = path.join(dir, 'raw', path.basename(from));
        if (fs.existsSync(target)) throw httpError(409, 'raw/ already has a file with that name.');
        try { fs.linkSync(from, target); } catch { await fsp.copyFile(from, target); } // hard link when on the same drive: instant, no extra space
        return send(res, 200, { ok: true, path: `raw/${path.basename(from)}` });
      }

      // Silence remover sessions, kept in the project folder (work/editor/silence/<id>.json) as well as
      // in the browser, so the work survives a cleared browser or another browser on this PC.
      // POST /api/p/silence-session?id= {rec}   GET /api/p/silence-sessions?id= -> [rec, …]
      if (action === 'silence-session' && req.method === 'POST') {
        const { rec } = await readJson(req);
        if (!rec || typeof rec.id !== 'string' || !/^[\w-]{1,80}$/.test(rec.id)) throw httpError(400, 'Bad session.');
        const d = path.join(editorDir(dir), 'silence');
        fs.mkdirSync(d, { recursive: true });
        const f = path.join(d, `${rec.id}.json`);
        fs.writeFileSync(f + '.tmp', JSON.stringify(rec));
        fs.renameSync(f + '.tmp', f); // never a half-written file
        return send(res, 200, { ok: true });
      }
      if (action === 'silence-sessions') {
        const d = path.join(editorDir(dir), 'silence');
        const out = [];
        for (const n of fs.existsSync(d) ? fs.readdirSync(d) : []) {
          if (!n.endsWith('.json')) continue;
          try { out.push(JSON.parse(fs.readFileSync(path.join(d, n), 'utf8'))); } catch {}
        }
        return send(res, 200, { sessions: out });
      }

      // POST /api/p/transcribe?id= {path, start?, end?} -> starts (or finds) the graphics-card speech job;
      // GET /api/p/transcribe?key= -> its progress, and the words when done.
      if (action === 'transcribe') {
        if (req.method === 'POST') { const r = startTranscribe(id, await readJson(req)); return send(res, 200, { ...r, words: r.state === 'done' ? r.words : null }); }
        const st = asrJobs.get(String(url.searchParams.get('key') || ''));
        if (!st) throw httpError(404, 'No such speech job.');
        return send(res, 200, { ...st, words: st.state === 'done' ? st.words : null });
      }

      // GET /api/p/sound16k?id=&path=&start=&end= -> the sound as 16 kHz mono 32-bit floats (what Whisper
      // listens to), straight from ffmpeg: seconds, where decoding it in the browser takes minutes.
      if (action === 'sound16k') {
        const full = resolveMedia(dir, String(url.searchParams.get('path') || ''));
        const start = Math.max(0, Number(url.searchParams.get('start')) || 0);
        const end = Number(url.searchParams.get('end')) || 0;
        const args = ['-v', 'error', ...(start ? ['-ss', String(start)] : []), ...(end > start ? ['-t', String(end - start)] : []), '-i', full, '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', 'pipe:1'];
        const child = spawn(which('ffmpeg') || 'ffmpeg', args, { windowsHide: true });
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
        child.stdout.pipe(res);
        req.on('close', () => child.kill());
        return;
      }

      // GET /api/p/file?id=&path=out/x.mp4[&download=1]
      if (action === 'file') {
        const rel = String(url.searchParams.get('path') || '');
        const full = path.resolve(dir, ...rel.split('/'));
        const looseMedia = path.dirname(full) === dir && ['video', 'audio'].includes(kindOf(full));
        if (!(looseMedia || ['raw', 'work', 'out'].some((d) => full.startsWith(path.join(dir, d) + path.sep))) || !fs.existsSync(full) || !fs.statSync(full).isFile()) throw httpError(404, 'File not found.');
        return serveFile(req, res, full, url.searchParams.get('download') === '1');
      }
    }
    throw httpError(404, 'Not found.');
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.message || 'Something went wrong.' });
    else res.end();
  }
});

// Cloud: listen inside the container on all interfaces. The port is not published to the
// internet; only Caddy (HTTPS, same Docker network) reaches it.
const LISTEN = CLOUD ? '0.0.0.0' : '127.0.0.1';
if (CLOUD && (!PUBLIC_HOST || SHARED_SECRET.length < 32)) {
  console.error('Cloud mode needs EDITOR_PUBLIC_HOST and an EDITOR_SHARED_SECRET of 32+ characters.');
  process.exit(1);
}
// The daily story clock: a new script every morning, the video once every voice is set.
const stories = createStories({ renderGuard: RENDER_GUARD, root: ROOT, projects: PROJECTS, findClaude, cleanEnv, tools: ALLOWED_TOOLS, jobs, readRenderProgress, httpError, elevenKey, authStatus });
if (!CLOUD) stories.start();

server.listen(PORT, LISTEN, () => {
  console.log(`Video Editor bridge on http://${LISTEN}:${PORT}${CLOUD ? ` (cloud: https://${PUBLIC_HOST})` : ''}`);
  console.log(`Editing folder: ${ROOT}`);
  console.log(`Claude Code:    ${findClaude()}`);
  console.log('Open Content Studio > Video Editor: it connects by itself. Keep this window open while you edit.');
});
