// Google Drive upload for the finished stories (stories.mjs), through rclone (installed on this PC).
// It has its own sign-in, kept in .rclone-stories.conf in the editing folder (never committed): the "gdrive"
// connection the cloud sync uses may only see files rclone made itself, so it cannot reach a folder the
// user made. Files go to <folder>/<YYYY-MM-DD>/<video name>. Nothing is ever shared or deleted.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';

const REMOTE = 'stories';

// A Drive folder link (…/folders/<id>, …?id=<id>) or the bare id -> the id, else ''.
export function folderId(text) {
  const t = String(text || '').trim();
  const m = t.match(/\/folders\/([\w-]{15,})/) || t.match(/[?&]id=([\w-]{15,})/) || t.match(/^([\w-]{15,})$/);
  return m ? m[1] : '';
}

export function createDrive({ root, httpError, onConnected }) {
  const conf = path.join(root, '.rclone-stories.conf');
  let login = null; // { child, url, state: 'waiting' | 'done' | 'failed', message }

  function exe() {
    const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
    try {
      for (const p of fs.readdirSync(base).filter((d) => d.startsWith('Rclone.'))) for (const v of fs.readdirSync(path.join(base, p))) {
        const f = path.join(base, p, v, 'rclone.exe');
        if (fs.existsSync(f)) return f;
      }
    } catch {}
    return 'rclone';
  }
  const connected = () => { try { return new RegExp(`\\[${REMOTE}\\][^[]*^token\\s*=\\s*\\{`, 'm').test(fs.readFileSync(conf, 'utf8')); } catch { return false; } };

  // rclone's last real message, in plain words.
  function explain(text) {
    const t = String(text || '');
    if (/invalid_grant|token.*(expired|revoked)|empty token|unauthenticated|\b401\b/i.test(t)) return 'Google Drive is not connected any more. Press Connect Google Drive again.';
    if (/notFound|File not found|directory not found/i.test(t)) return 'That Google Drive folder was not found. Check the link, and that the Google account you connected can open it.';
    if (/insufficient|forbidden|permission|\b403\b/i.test(t) && !/rate|quota/i.test(t)) return 'The connected Google account may not add files to that folder. Give it Editor access.';
    if (/storageQuota|quota/i.test(t)) return 'Google Drive is full or its daily upload limit is reached.';
    if (/dial tcp|no such host|timeout|connection/i.test(t)) return 'Google Drive could not be reached. Check the internet connection.';
    const line = t.split('\n').map((l) => l.trim()).filter((l) => l && !/NOTICE.*client_id/i.test(l)).pop() || 'The upload stopped.';
    return line.replace(/^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d\s*/, '').slice(0, 300);
  }
  const run = (args, timeout = 60000) => new Promise((resolve, reject) => {
    execFile(exe(), ['--config', conf, ...args], { windowsHide: true, timeout, maxBuffer: 8e6 }, (err, out, errText) => (err ? reject(httpError(502, err.code === 'ENOENT' ? 'rclone is not installed on this PC.' : explain(errText || err.message))) : resolve(out)));
  });
  const at = (folder) => ['--drive-root-folder-id', folder];

  const status = () => ({ connected: connected(), connecting: login?.state === 'waiting', url: login?.state === 'waiting' ? login.url : null, message: login?.state === 'failed' ? login.message : '' });

  // Opens Google's own sign-in page in the browser; rclone finishes by itself when the user allows it.
  function connect() {
    if (login?.state === 'waiting') return Promise.resolve(status());
    const child = spawn(exe(), ['--config', conf, 'config', 'create', REMOTE, 'drive', 'scope=drive', 'config_is_local=true'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const l = { child, url: null, state: 'waiting', message: '' };
    login = l;
    let text = '';
    child.stdout.resume(); // it prints the finished connection, token included: never kept or shown
    child.stderr.on('data', (d) => { text = (text + d).slice(-4000); l.url ||= text.match(/http:\/\/127\.0\.0\.1:\d+\/auth\?\S+/)?.[0] || null; });
    const stop = setTimeout(() => { if (l.state === 'waiting') { l.state = 'failed'; l.message = 'The Google sign-in was not finished in time. Press Connect Google Drive again.'; child.kill(); } }, 10 * 60000);
    child.on('error', () => { clearTimeout(stop); l.state = 'failed'; l.message = 'rclone is not installed on this PC.'; });
    child.on('close', () => {
      clearTimeout(stop);
      if (l.state !== 'waiting') return;
      l.state = connected() ? 'done' : 'failed';
      if (l.state === 'done') onConnected?.(); else l.message = 'Google Drive was not connected. Try again.';
    });
    return new Promise((resolve) => { const t0 = Date.now(); const t = setInterval(() => { if (l.url || l.state !== 'waiting' || Date.now() - t0 > 8000) { clearInterval(t); resolve(status()); } }, 150); });
  }
  function cancel() { if (login?.state === 'waiting') { login.state = 'failed'; login.message = ''; login.child.kill(); } return status(); }

  // Can we add things to this folder? Makes an empty folder in it and takes that same one away again.
  async function check(folder) {
    const name = `${REMOTE}:.studio-check`;
    await run(['mkdir', name, ...at(folder), '--retries', '1']);
    await run(['rmdir', name, ...at(folder), '--retries', '1']).catch(() => {});
  }

  function upload(day, file, folder, onPct) {
    return new Promise((resolve, reject) => {
      const child = spawn(exe(), ['--config', conf, 'copyto', file, `${REMOTE}:${day}/${path.basename(file)}`, ...at(folder), '--stats', '1s', '--stats-one-line', '-v'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
      let text = '';
      child.stderr.on('data', (d) => { text = (text + d).slice(-6000); const p = [...String(d).matchAll(/(\d{1,3})%/g)].pop(); if (p) onPct?.(Number(p[1])); });
      child.on('error', () => reject(new Error('rclone is not installed on this PC.')));
      child.on('close', async (code) => {
        if (code !== 0) return reject(new Error(explain(text)));
        let link = `https://drive.google.com/drive/folders/${folder}`;
        try { const d = JSON.parse(await run(['lsjson', `${REMOTE}:`, '--dirs-only', ...at(folder)])).find((x) => x.Name === day); if (d?.ID) link = `https://drive.google.com/drive/folders/${d.ID}`; } catch {}
        resolve({ link });
      });
    });
  }
  return { status, connected, connect, cancel, check, upload };
}
