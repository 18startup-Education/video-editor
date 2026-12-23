// Daily moral stories: a new 1-minute Telugu paper-animation script every morning, and the video by evening.
//
// Each story is a project folder, projects/DailyStories/<YYYY-MM-DD>/ (raw, work, out), so it also opens in
// the Video Editor. Its state is work/daily_story.json:
//   writing       Claude is writing the script (at SCRIPT_AT, or when asked)
//   needs_voices  the script is ready, but a character has no voice yet in the shared list (voices.json)
//   queued        every character has a voice: waiting for the video job (one at a time)
//   producing     Claude makes the video with the paper-animation skill (voices, art, music, render)
//   ready         out/final.mp4 is done (the page then adds it to the Content Calendar)
//   in_progress   a story made by hand in another project (projectId), still being edited
//   failed        the script or the video failed: `error` says why, and the page offers Try again
//
// Chintu (hero), the narrator and Kaaki the crow (wise guide) always keep the same voices. Amma and Chinni
// start with the voices used in the first two videos; any new character starts empty for the user to fill.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createDrive, folderId } from './drive.mjs';

export const FIXED_VOICES = {
  chintu: { name: 'Chintu', nameTe: 'చింటూ', voice: 'NMB - Warm & Expressive Telugu', voiceId: 'X0n7uKqfZgFpR0DVSNg1', fixed: true, role: 'Hero: always learns the lesson' },
  narrator: { name: 'Narrator', nameTe: 'కథకుడు', voice: 'Sesha B - Friendly E-Learning Tutor', voiceId: 'nbCEMhgrRe2fw9nGq2Ma', fixed: true, role: 'Tells the story' },
  kaaki: { name: 'Kaaki (crow)', nameTe: 'కాకి', voice: 'Punnamaraju - Telugu Narrator', voiceId: 'ZkN6a6cgdOqImz0vUUT1', fixed: true, role: 'Wise guide: gives the rule' },
};
const KNOWN_VOICES = {
  amma: { name: 'Amma', nameTe: 'అమ్మ', voice: 'Vandana - Warm, Calm Storyteller', voiceId: 'JuUFyNg7RooaS5f4oWhn' },
  chinni: { name: 'Chinni', nameTe: 'చిన్ని', voice: 'Deeptigamini - Expressive Telugu Voice', voiceId: 'VpOkZm7kT3DLAxS61lOD' },
};
const FOLLOW_LINE = 'ఇలాంటి మంచి నీతి కథల కోసం, ఇప్పుడే ఫాలో చేయండి!';
const DEFAULTS = { enabled: true, scriptAt: '06:00', dueAt: '18:00' };
const MAX_SECONDS = 58; // estimated length the script must stay under, leaving room inside the hard 60 s

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const atTime = (day, hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); const d = new Date(`${day}T00:00:00`); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
const words = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
// About 0.52 s a Telugu word once the lines are trimmed and sped up (the Lie Balloon: ~105 words, 59.9 s),
// plus the small gap before each line and the end card's tail.
export const estimateSeconds = (lines) => Math.round((lines.reduce((s, l) => s + words(l.text) * 0.52 + 0.15, 0) + 1.2) * 10) / 10;
// Days take turns: a people-only story (Kaaki the crow is still the guide), then a story that mixes
// animals and people. 12 Dec 2026 is a people day; the pattern runs from there in both directions.
const PEOPLE_DAY = '2026-12-12';
const dayNo = (d) => { const [y, m, n] = d.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, n) / 864e5); };
export const castKind = (day) => (((dayNo(day) - dayNo(PEOPLE_DAY)) % 2) + 2) % 2 ? 'mix' : 'people';
const CAST_RULE = {
  people: 'TODAY IS A PEOPLE DAY: apart from Kaaki the crow (the guide), every character is a person. No other animals.',
  mix: 'TODAY IS AN ANIMALS-AND-PEOPLE DAY: besides Kaaki the crow, include at least one animal character who speaks, alongside Chintu (and any other people).',
};
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30);

export function createStories({ renderGuard, root, projects, findClaude, cleanEnv, tools, jobs, readRenderProgress, httpError, elevenKey, authStatus }) {
  const base = path.join(projects, 'DailyStories');
  const settingsFile = path.join(base, 'settings.json');
  const dirOf = (day) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) throw httpError(400, 'Bad date.');
    return path.join(base, day);
  };
  const fileOf = (day) => path.join(dirOf(day), 'work', 'daily_story.json');
  const idOf = (day) => `DailyStories/${day}`;
  // A story made by hand elsewhere (projectId, e.g. "Chintu") keeps its video in that project.
  const projDir = (day, s) => (s?.projectId ? path.join(projects, ...String(s.projectId).split('/')) : dirOf(day));
  const voicesFile = path.join(base, 'voices.json');
  let writing = null; // day being written
  const batch = []; // [{day, brief}] scripts still to write, one after another (on hold: no video until asked)
  let producing = null; // { day, child }
  let uploading = null; // { day, pct }
  const drive = createDrive({ root, httpError, onConnected: () => { for (const d of days()) { const st = read(d); if (st?.drive?.status === 'failed') write(d, { ...st, drive: { ...st.drive, nextAt: 0 } }); } tick(); } });

  // ---------- trying again by itself ----------
  // Every failed story is tried again until it works. When Claude could not be reached (signed out, usage
  // limit, no internet) nothing was spent, so it is every 15 minutes, and at once after a sign-in. Any other
  // failure waits longer each time, then once a day, because making a video uses ElevenLabs credits.
  const MIN = 60000;
  const OFFLINE = /(failed to authenticate|invalid (api key|authentication)|not logged in|please run|claude auth login|api error|oauth|credit balance|usage limit|limit reached|you.?ve (hit|reached)|overloaded|connection error|network|getaddrinfo|econn|enotfound|fetch failed)/i;
  const offline = (error, didWork) => (didWork ? new RegExp(`^${OFFLINE.source}`, 'i') : OFFLINE).test(String(error || '').trim());
  function failed(s, failedAt, error, didWork = false) {
    const away = offline(error, didWork);
    const retries = (s.retries || 0) + (away ? 0 : 1);
    const wait = away ? 15 * MIN : [30 * MIN, 120 * MIN][retries - 1] ?? 24 * 60 * MIN;
    return { ...s, status: 'failed', failedAt, error: String(error).slice(0, 600), retries, away, nextRetryAt: Date.now() + wait };
  }
  let retrying = false;
  async function retryFailed() {
    if (retrying || writing || batch.length) return;
    const due = days().map((d) => [d, read(d)]).filter(([, x]) => x?.status === 'failed' && !x.userStopped && (x.nextRetryAt || 0) <= Date.now());
    if (!due.length) return;
    retrying = true;
    try {
      // Signed out: do not even try, look again in 5 minutes (a sign-in on the page wakes it at once).
      if (authStatus && !(await authStatus()).loggedIn) {
        for (const [d] of due) { const x = read(d); if (x?.status === 'failed') write(d, { ...x, away: true, nextRetryAt: Date.now() + 5 * MIN }); }
        return;
      }
      for (const [d, x] of due) {
        if (read(d)?.status !== 'failed') continue;
        if (x.failedAt === 'video' && Array.isArray(x.lines)) write(d, { ...x, status: 'queued', error: null });
        else if (!writing && settings().enabled) await generate(d, { force: true }).catch(() => {});
      }
    } finally { retrying = false; }
    if (!producing) startNext();
  }
  function signedIn() {
    for (const d of days()) { const x = read(d); if (x?.status === 'failed' && x.away !== false && !x.userStopped) write(d, { ...x, nextRetryAt: 0 }); }
    tick();
  }

  // ---------- Google Drive ----------
  const driveOf = () => settings().drive || { enabled: false, folder: '' };
  const inDrive = (s, folder) => s.drive?.status === 'done' && s.drive.folder === folder && s.drive.video === s.video;
  function uploadNext(only) {
    const { enabled, folder } = driveOf();
    if (uploading || !folder || (!enabled && !only) || !drive.connected()) return false;
    const day = (only ? [only] : days().slice().reverse()).find((d) => {
      const s = read(d);
      if (s?.status !== 'ready' || !s.video || inDrive(s, folder) || !fs.existsSync(path.join(projDir(d, s), s.video))) return false;
      return only || s.drive?.folder !== folder || (s.drive?.nextAt || 0) <= Date.now();
    });
    if (!day) return false;
    const s = read(day);
    const { video } = s;
    uploading = { day, pct: 0 };
    drive.upload(day, path.join(projDir(day, s), video), folder, (pct) => { if (uploading) uploading.pct = pct; })
      .then(({ link }) => write(day, { ...read(day), drive: { status: 'done', folder, video, link, at: Date.now() } }))
      .catch((e) => {
        const tries = (read(day)?.drive?.tries || 0) + 1;
        write(day, { ...read(day), drive: { status: 'failed', folder, video, error: e.message, tries, nextAt: Date.now() + Math.min(15 * tries, 360) * MIN } });
      })
      .finally(() => { uploading = null; if (!only) uploadNext(); });
    return true;
  }
  async function driveAction(b) {
    if (b.op === 'connect') return drive.connect();
    if (b.op === 'cancel') return drive.cancel();
    if (b.op !== 'save') throw httpError(400, 'Unknown Drive action.');
    const folder = folderId(b.link);
    if (!folder && (b.enabled || String(b.link || '').trim())) throw httpError(400, 'Paste the link of a Google Drive folder (drive.google.com/drive/folders/…).');
    if (folder) {
      if (!drive.connected()) throw httpError(409, 'Connect Google Drive first.');
      await drive.check(folder);
    }
    const next = { ...settings(), drive: { enabled: !!b.enabled, folder } };
    fs.mkdirSync(base, { recursive: true });
    fs.writeFileSync(settingsFile, JSON.stringify(next, null, 2));
    uploadNext();
    return { drive: next.drive };
  }

  const settings = () => { try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { return { ...DEFAULTS }; } };
  const read = (day) => { try { return JSON.parse(fs.readFileSync(fileOf(day), 'utf8')); } catch { return null; } };
  function write(day, s) {
    const dir = dirOf(day);
    for (const d of ['raw', 'work', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
    s.updatedAt = Date.now();
    fs.writeFileSync(fileOf(day), JSON.stringify(s, null, 2));
    return s;
  }
  // The shared voice list: every character any story has used, with its ElevenLabs voice. A character
  // keeps its key (chintu, kaaki, monkey…) across stories, so a voice set once is used from then on.
  function voiceList() {
    let lib = {};
    try { lib = JSON.parse(fs.readFileSync(voicesFile, 'utf8')); } catch {}
    for (const [k, v] of Object.entries(KNOWN_VOICES)) if (!lib[k]) lib[k] = { key: k, kind: 'person', ...v, fixed: false };
    for (const [k, v] of Object.entries(FIXED_VOICES)) lib[k] = { ...(lib[k] || {}), key: k, kind: k === 'kaaki' ? 'animal' : 'person', ...v };
    return lib;
  }
  function saveVoiceList(lib) {
    fs.mkdirSync(base, { recursive: true });
    fs.writeFileSync(voicesFile, JSON.stringify(lib, null, 2));
  }
  const days = () => { try { return fs.readdirSync(base).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && fs.existsSync(fileOf(d))).sort().reverse(); } catch { return []; } };

  // ---------- the script ----------
  function past() {
    const out = days().map(read).filter((s) => s?.title).map((s) => `- ${s.titleEn || s.title}: ${s.moralEn || s.moral}`);
    try {
      const bank = fs.readFileSync(path.join(projects, 'TeluguStories', 'story_bank.md'), 'utf8');
      if (/అబద్ధాల బెలూన్/.test(bank)) out.push('- The Lie Balloon: honesty makes you light; lies only grow (already made)');
    } catch {}
    out.push('- All Mine!: sharing makes you happy (already made)');
    return out.slice(0, 60).join('\n');
  }

  const scriptPrompt = (feedback, brief, day) => `Write ONE new Telugu moral story for kids aged 4-10, for a 1-minute paper cut-out animation on a Telugu stories channel.

Rules:
- Chintu (చింటూ, a 7-year-old boy) is ALWAYS the hero. He makes a mistake and learns the lesson himself.
- Kaaki the crow (కాకి) is ALWAYS the wise guide: she gives the rule in one short line.
- A narrator (key "narrator") tells the story.
- You may add Amma (key "amma"), his friend Chinni (key "chinni", a girl), new people, or animals. Keep the cast to 6 speaking characters or fewer.
- Shape: 1) hook: Chintu already in trouble; 2) the narrator asks why and rewinds ("ఇదంతా ఒక చిన్న ... తో మొదలైంది."); 3) the mistake three times, with something visual that grows each time; 4) a quiet lonely beat; 5) Kaaki gives the rule; 6) the fix, one step per mistake; 7) a warm ending with a kind line; 8) the narrator says the moral; 9) the LAST line is the narrator saying exactly "${FOLLOW_LINE}".
- Every scene change must be caused on screen (no jumps).
- Simple spoken Telugu a child understands. Short lines (a few words to one sentence).
- STRICTLY under 60 seconds spoken: 85 to 100 Telugu words in total across all lines (including the last line), 14 to 18 lines.
- Characters who already exist (reuse their exact key whenever they appear; give any NEW character a new short key):
${Object.values(voiceList()).map((c) => `  ${c.key}: ${c.name}${c.kind === 'animal' ? ' (animal)' : ''}${c.look ? `, ${c.look}` : ''}`).join('\n')}
- ${CAST_RULE[castKind(day)]}
${brief ? `- THIS STORY'S BRIEF (follow it): ${brief}\n- Besides Chintu, Kaaki and the narrator, use only the characters the brief names.\n` : ''}- Pick a fresh everyday situation and a moral different from these earlier stories:
${past()}
${feedback ? `\nYour last try was rejected: ${feedback}\n` : ''}
Answer with ONLY one JSON object, no other text:
{"title":"Telugu title","titleEn":"English title","moral":"moral in Telugu, one line","moralEn":"moral in English","summaryEn":"2-3 sentence summary in English","characters":[{"key":"short lowercase id, e.g. chintu, kaaki, narrator, amma, chinni, monkey","name":"English name","nameTe":"Telugu name","kind":"person or animal","look":"how to draw them, a few words"}],"lines":[{"who":"character key","text":"Telugu line","mood":"one or two English words for the delivery, e.g. scared, cheeky, kind wise"}],"scenes":[{"place":"English","what":"what happens, one line"}]}`;

  function askClaude(prompt) {
    return new Promise((resolve, reject) => {
      const child = spawn(findClaude(), ['-p', prompt, '--output-format', 'json'], { cwd: root, env: cleanEnv(), windowsHide: true });
      let out = '', err = '';
      child.stdout.on('data', (c) => { out += c; });
      child.stderr.on('data', (c) => { err = (err + c).slice(-2000); });
      child.on('error', reject);
      child.on('close', (code) => {
        let text = out;
        try { const j = JSON.parse(out); if (j.is_error) return reject(new Error(j.result || 'Claude failed.')); text = j.result || ''; } catch {}
        if (code && !text) return reject(new Error(err.trim().split('\n').pop() || `Claude stopped (exit ${code}).`));
        resolve(text);
      });
    });
  }

  function check(s, day) {
    if (!s || !Array.isArray(s.lines) || s.lines.length < 8 || !s.title) return 'the JSON was missing the title or lines';
    const keys = new Set(s.lines.map((l) => l.who));
    if (!keys.has('chintu')) return 'Chintu has no lines';
    if (!keys.has('kaaki')) return 'Kaaki the crow has no lines';
    const last = s.lines[s.lines.length - 1];
    if (last.who !== 'narrator') return 'the last line must be the narrator';
    // The cast must match the day's turn (people only, or animals and people).
    const kinds = new Map((s.characters || []).map((c) => [String(c.key || '').toLowerCase(), String(c.kind || 'person')]));
    const others = [...keys].map((k) => String(k).toLowerCase()).filter((k) => !['chintu', 'kaaki', 'narrator'].includes(k));
    const animals = others.filter((k) => kinds.get(k) === 'animal').length;
    if (day && castKind(day) === 'people' && animals) return 'today is a people day, so no animals other than Kaaki';
    if (day && castKind(day) === 'mix' && !animals) return 'today must mix animals and people: add at least one speaking animal besides Kaaki';
    const est = estimateSeconds(s.lines);
    const w = s.lines.reduce((n, l) => n + words(l.text), 0);
    if (est > MAX_SECONDS || w > 105) return `it was about ${est} s (${w} words); it must be under ${MAX_SECONDS} s, so use 85 to 100 words`;
    return '';
  }

  // The story's cast, in speaking order. New characters join the shared voice list with no voice yet.
  function castOf(story) {
    const listed = new Map((story.characters || []).map((c) => [String(c.key || '').toLowerCase(), c]));
    const order = [];
    for (const l of story.lines) { const k = String(l.who || '').toLowerCase(); if (k && !order.includes(k)) order.push(k); }
    const lib = voiceList();
    for (const key of order) {
      if (lib[key]) continue;
      const c = listed.get(key) || {};
      lib[key] = { key, name: c.name || key, nameTe: c.nameTe || '', kind: c.kind || 'person', look: c.look || '', voice: '', voiceId: '', fixed: false, addedOn: story.day || dayKey() };
    }
    saveVoiceList(lib);
    return order.map((key) => ({ key, name: lib[key].name, nameTe: lib[key].nameTe || '' }));
  }
  // The cast with today's voices from the shared list.
  function withVoices(chars) {
    const lib = voiceList();
    return (chars || []).map((c) => ({ ...c, ...(lib[c.key] || {}), key: c.key }));
  }
  const missingOf = (chars) => withVoices(chars).filter((c) => !String(c.voice || '').trim()).map((c) => c.name);

  async function generate(day = dayKey(), opts = {}) {
    const { force = false } = opts;
    if (writing) throw httpError(409, 'A story is being written right now.');
    const old = read(day);
    if (old && !force && old.status !== 'failed') throw httpError(409, 'There is already a story for that day.');
    if (old && producing?.day === day) throw httpError(409, 'That story\'s video is being made right now.');
    writing = day;
    const brief = opts.brief || old?.brief; // trying again keeps what was asked for
    const s = write(day, { day, status: 'writing', createdAt: Date.now(), scheduledFor: atTime(day, settings().dueAt), ...(brief ? { brief } : {}), ...(opts.hold ?? old?.hold ? { hold: true } : {}), retries: old?.retries || 0 });
    (async () => {
      let feedback = '';
      try {
        for (let tryNo = 1; tryNo <= 3; tryNo++) {
          const text = await askClaude(scriptPrompt(feedback, brief, day));
          const m = text.match(/\{[\s\S]*\}/);
          let story = null;
          try { story = m ? JSON.parse(m[0]) : null; } catch {}
          feedback = check(story, day);
          if (feedback) continue;
          story.lines = story.lines.map((l) => ({ who: String(l.who).toLowerCase(), text: String(l.text).trim(), mood: String(l.mood || '').trim() }));
          const characters = castOf({ ...story, day });
          write(day, { ...s, ...story, characters, estSeconds: estimateSeconds(story.lines), words: story.lines.reduce((n, l) => n + words(l.text), 0), status: missingOf(characters).length ? 'needs_voices' : 'queued', createdAt: Date.now(), error: null, retries: 0 });
          tick();
          return;
        }
        throw new Error(`The script kept coming out wrong (${feedback}).`);
      } catch (e) {
        write(day, failed(s, 'script', e.message));
      } finally {
        writing = null;
        tick();
      }
    })();
    return s;
  }

  // ---------- voices ----------
  // Saves voices in the shared list. Every story still waiting for voices that now has them all is queued.
  function saveVoices(voices) {
    const lib = voiceList();
    const before = voiceList(); // so a voice moved from one character to another keeps its id
    for (const [k, v] of Object.entries(voices || {})) {
      if (!lib[k] || lib[k].fixed) continue;
      const name = String(v ?? '').trim().slice(0, 120);
      if (name !== lib[k].voice) lib[k] = { ...lib[k], voice: name, voiceId: name ? voiceIdFor(name, null, before) : '' };
    }
    saveVoiceList(lib);
    for (const d of days()) {
      const st = read(d);
      if (st?.status === 'needs_voices' && !st.hold && !missingOf(st.characters).length) write(d, { ...st, status: 'queued', voicesSavedAt: Date.now() });
    }
    tick();
    return voicesView();
  }
  // The sample clip ElevenLabs keeps for a voice (free: nothing is generated, no credits). The library is
  // searched by voice id when the character has one, else by name. Kept for 10 minutes: some links carry a timestamp.
  const previews = new Map();
  const heard = new Map(); // typed name -> the voice id whose sample was played
  // The voice id for a name: the character's own, another character's with the same name, or the one played.
  function voiceIdFor(name, own, lib = voiceList()) {
    if (own?.voiceId && own.voice === name) return own.voiceId;
    return Object.values(lib).find((c) => c.voiceId && c.voice === name)?.voiceId || heard.get(name.toLowerCase()) || '';
  }
  async function voicePreview(key, typed) {
    const c = voiceList()[key];
    if (!c) throw httpError(404, 'Character not found.');
    const name = String(typed ?? c.voice ?? '').trim().slice(0, 120);
    if (!name) throw httpError(400, 'Type a voice name first.');
    const id = voiceIdFor(name, c);
    const at = id || name.toLowerCase();
    const kept = previews.get(at);
    if (kept && Date.now() - kept.at < 600000) return kept.out;
    const apiKey = elevenKey?.();
    if (!apiKey) throw httpError(503, 'ELEVENLABS_API_KEY is not set in the editing folder (.env.local).');
    const plain = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    const base = name.split(/\s*[-–—]\s+/)[0].trim() || name; // "Gana - Lively Narrator" -> "Gana"
    const r = await fetch(`https://api.elevenlabs.io/v1/shared-voices?page_size=100&search=${encodeURIComponent(id || base)}`, { headers: { 'xi-api-key': apiKey }, signal: AbortSignal.timeout(15000) })
      .catch(() => { throw httpError(502, 'ElevenLabs did not answer. Check the internet connection and try again.'); });
    if (!r.ok) throw httpError(502, `ElevenLabs answered ${r.status}.`);
    const found = ((await r.json()).voices || []).filter((v) => v.preview_url);
    let v = id ? found.find((x) => x.voice_id === id) : found.find((x) => plain(x.name) === plain(name));
    if (!v && !id) {
      // A short or older name ("Anusha" for "Anusha - Friendly"): the voice with that first name, Telugu ones
      // first. When several fit, ask for the full name rather than play the wrong person.
      const same = found.filter((x) => plain(String(x.name).split(/\s*[-–—]\s+/)[0]) === plain(base));
      const te = same.filter((x) => x.language === 'te');
      const fit = te.length ? te : same;
      if (fit.length > 1) throw httpError(404, `ElevenLabs has ${fit.length} voices called "${base}". Type the full name, e.g. ${fit.slice(0, 3).map((x) => `"${x.name.trim()}"`).join(', ')}.`);
      v = fit[0];
    }
    if (!v) throw httpError(404, `No sample for "${name}" on ElevenLabs. Check the voice name.`);
    const out = { url: v.preview_url, name: v.name };
    previews.set(at, { at: Date.now(), out });
    heard.set(name.toLowerCase(), v.voice_id);
    return out;
  }
  function voicesView() {
    const used = {};
    for (const d of days()) { const st = read(d); for (const c of st?.characters || []) (used[c.key] ||= []).push({ day: d, title: st.titleEn || st.title || d }); }
    const order = ['narrator', 'chintu', 'kaaki', 'amma', 'chinni'];
    return Object.values(voiceList()).map((c) => ({ ...c, usedIn: used[c.key] || [] }))
      .sort((a, b) => (!a.voice ? -1 : 0) - (!b.voice ? -1 : 0) || ((order.indexOf(a.key) + 1 || 99) - (order.indexOf(b.key) + 1 || 99)) || a.name.localeCompare(b.name));
  }

  // ---------- the video ----------
  const producePrompt = (day, s) => `Make today's daily story video. The project folder is projects/${idOf(day)}.

The script and the voices are FINAL and the user has already approved this automated daily run, so: skip the script, storyboard and final approval gates, never ask questions (nobody is watching), and make sensible choices yourself.

1. Load the paper-animation skill (Skill tool) and follow it for the look, characters, voices processing, timeline, staging, music, sound effects, mastering and checks. Reuse the existing paper characters (Chintu, Kaaki the crow, Amma, Chinni) from remotion/src/Chintu.tsx and remotion/src/LieBalloon.tsx; draw new characters in the same style.
2. The script is in projects/${idOf(day)}/work/daily_story.json ("lines", "characters", "scenes"). Each character has an ElevenLabs voice: use "voiceId" when present; otherwise find the voice named in "voice" with creative_list_voices and use its voice_id. One creative_flow for the story, then ONE creative_generate_speech per line (model eleven_v4, generations_count 1, prompt "[mood] Telugu line"). Never call a generation twice for the same line. If the last line is "${FOLLOW_LINE}", reuse projects/Chintu/work/audio/vo/f18.wav instead of generating it.
3. The finished video MUST be strictly under 60.0 seconds including the FOLLOW NOW card. Check with ffprobe; if it is longer, speed lines up within the skill's limits and tighten the gaps.
4. No captions or subtitles in the video.
5. Make a new Remotion composition for this story (copy the Chintu composition's structure), register it in remotion/src/Root.tsx, and keep the props in projects/${idOf(day)}/work/edit.json.
6. Render on AWS Lambda: "node editor-bridge/lambda-render-cli.mjs <Composition> <props.json> <out.mp4> --crf=18 2>&1 | tee projects/${idOf(day)}/work/render.log". Only if it exits 1 or 2, render locally with npx remotion render (same flags, output appended to that render.log) and note in daily_result.json that the cloud failed.
7. Save the finished, mastered video as projects/${idOf(day)}/out/final.mp4, then write projects/${idOf(day)}/work/daily_result.json as {"seconds": <length>, "file": "out/final.mp4"}.

Story: ${s.titleEn || s.title}. Moral: ${s.moralEn || s.moral}.
Finish with a short summary of what you made.`;

  // An earlier try left voice lines behind: use them, so trying again does not pay for them twice.
  const again = (dir) => {
    let n = 0;
    try { n = fs.readdirSync(path.join(dir, 'work'), { recursive: true }).filter((f) => /\.(wav|mp3)$/i.test(f)).length; } catch {}
    return n ? `\n\nAN EARLIER TRY STOPPED PART WAY. ${n} sound files are already in this project's work folder. Continue from what is there: check those files and reuse every good voice line, music and sound; generate with ElevenLabs only the lines that are missing.` : '';
  };
  function produce(day) {
    const s0 = read(day);
    if (!s0) return;
    const s = write(day, { ...s0, characters: withVoices(s0.characters) });
    const dir = dirOf(day);
    const id = idOf(day);
    if (jobs.has(id)) return; // someone is using this project in the Video Editor
    const logFile = path.join(dir, 'work', 'daily_job.log');
    const log = (t) => { try { fs.appendFileSync(logFile, `[${new Date().toLocaleTimeString()}] ${t}\n`); } catch {} };
    const args = ['-p', producePrompt(day, s) + again(dir), '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--allowedTools', ...tools, ...(renderGuard ? ['--settings', renderGuard] : [])];
    const child = spawn(findClaude(), args, { cwd: root, env: cleanEnv(), windowsHide: true });
    const me = { id, child, stopped: false, kind: 'daily-story' };
    jobs.set(id, me);
    producing = { day, child };
    write(day, { ...s, status: 'producing', startedAt: Date.now(), error: null, userStopped: false, activity: 'Starting' });
    log('Started making the video.');
    let buf = '', last = '', didWork = false;
    const note = (t) => { const cur = read(day); if (cur) write(day, { ...cur, activity: t.slice(0, 200) }); };
    child.stdout.on('data', (c) => {
      buf += c.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.type === 'assistant' && !m.parent_tool_use_id) for (const b of m.message?.content || []) {
          if (b.type === 'text' && b.text.trim()) { last = b.text.trim(); log(last); note(last.split('\n')[0]); }
          else if (b.type === 'tool_use') { didWork = true; log(`tool: ${b.name}`); }
        }
      }
    });
    let err = '';
    child.stderr.on('data', (c) => { err = (err + c).slice(-2000); });
    child.on('close', (code) => {
      if (jobs.get(id) === me) jobs.delete(id);
      producing = null;
      const cur = read(day) || s;
      const video = path.join(dir, 'out', 'final.mp4');
      if (fs.existsSync(video) && fs.statSync(video).mtimeMs > (cur.startedAt || 0)) {
        let seconds = null;
        try { seconds = JSON.parse(fs.readFileSync(path.join(dir, 'work', 'daily_result.json'), 'utf8')).seconds ?? null; } catch {}
        write(day, { ...cur, status: 'ready', finishedAt: Date.now(), video: 'out/final.mp4', seconds, retries: 0, activity: 'Done', summary: last.slice(0, 1500) });
        poster(dir, 'out/final.mp4');
        log('Video ready.');
      } else {
        const why = me.stopped ? 'Stopped.' : (last || err.trim().split('\n').pop() || `The video job stopped (exit ${code}).`);
        write(day, { ...failed(cur, 'video', why, didWork), ...(me.stopped ? { userStopped: true, nextRetryAt: null } : {}) });
        log(`Failed: ${why}`);
      }
      tick();
    });
  }

  function poster(dir, video) {
    try {
      spawn('ffmpeg', ['-y', '-ss', '6', '-i', path.join(dir, video), '-frames:v', '1', '-vf', 'scale=640:-2', path.join(dir, 'out', 'poster.jpg')], { windowsHide: true, stdio: 'ignore' });
    } catch {}
  }

  // A video made outside the button (the AI editor or a chat) never went through produce(), so look for it:
  // the newest finished .mp4 in out/ makes the story ready. Drafts, previews and small copies don't count,
  // nor does a file still being written or a project someone is working on right now.
  const NOT_FINAL = /1st draft|\bdraft\b|preview|\(small\)|storyboard|^sfx/i;
  function adoptFinished(day) {
    const s = read(day);
    if (!s || !['needs_voices', 'in_progress'].includes(s.status) || !Array.isArray(s.lines)) return;
    if (jobs.has(s.projectId || idOf(day))) return;
    const dir = projDir(day, s);
    let files = [];
    try { files = fs.readdirSync(path.join(dir, 'out')); } catch { return; }
    const best = files.filter((f) => /\.mp4$/i.test(f) && !NOT_FINAL.test(f))
      .map((f) => ({ f, st: fs.statSync(path.join(dir, 'out', f)) }))
      .filter((x) => x.st.size > 1e6 && Date.now() - x.st.mtimeMs > 120000)
      .sort((a, b) => b.st.mtimeMs - a.st.mtimeMs)[0];
    if (!best) return;
    const video = `out/${best.f}`;
    let seconds = null;
    try { seconds = Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(dir, video)], { windowsHide: true, timeout: 10000 })) * 10) / 10 || null; } catch {}
    write(day, { ...s, status: 'ready', hold: false, video, seconds, finishedAt: Math.round(best.st.mtimeMs), error: null, activity: 'Done' });
    if (!fs.existsSync(path.join(dir, 'out', 'poster.jpg'))) poster(dir, video);
  }

  // ---------- the clock ----------
  function tick() {
    const st = settings();
    const today = dayKey();
    if (!writing && batch.length) { const b = batch.shift(); generate(b.day, { brief: b.brief, hold: true, force: read(b.day)?.status === 'failed' }).catch(() => {}); }
    if (st.enabled && !writing && Date.now() >= atTime(today, st.scriptAt) && !read(today)) generate(today).catch(() => {});
    for (const d of days()) { try { adoptFinished(d); } catch {} }
    // A story whose every character has a voice in the shared list goes straight to the video.
    for (const d of days()) { const st = read(d); if (st?.status === 'needs_voices' && !st.hold && !missingOf(st.characters).length) write(d, { ...st, status: 'queued' }); }
    startNext();
    retryFailed().catch(() => {});
    uploadNext();
  }
  function startNext() {
    if (producing) return;
    const next = days().slice().reverse().find((d) => read(d)?.status === 'queued');
    if (next) produce(next);
  }
  function start() {
    // A job that was running when the bridge stopped is gone: say so, and let the user try again.
    for (const d of days()) {
      const s = read(d);
      if (s?.status === 'producing') write(d, { ...s, status: 'failed', failedAt: 'video', error: 'The editor was closed while the video was being made.', nextRetryAt: 0 });
      if (s?.status === 'writing') write(d, { ...s, status: 'failed', failedAt: 'script', error: 'The editor was closed while the script was being written.', nextRetryAt: 0 });
    }
    setTimeout(tick, 5000);
    setInterval(tick, 60000);
  }

  // ---------- what the page sees ----------
  function view(day) {
    const s = read(day);
    if (!s) return null;
    const dir = projDir(day, s);
    const has = (f) => fs.existsSync(path.join(dir, f));
    const render = s.status === 'producing' ? readRenderProgress(dir, s.startedAt || 0) : null;
    let size = null;
    if (s.video && has(s.video)) size = fs.statSync(path.join(dir, s.video)).size;
    return { ...s, characters: withVoices(s.characters), missing: missingOf(s.characters), id: s.projectId || idOf(day), dir, poster: has('out/poster.jpg') ? 'out/poster.jpg' : null, videoSize: size, render, inDrive: inDrive(s, driveOf().folder), uploading: uploading?.day === day ? uploading.pct : null };
  }
  const list = () => ({ settings: settings(), today: dayKey(), writing, batch: batch.map((x) => x.day), producing: producing?.day || null, stories: days().map(view).filter(Boolean), voices: voicesView(), driveStatus: drive.status() });

  function retry(day) {
    const s = read(day);
    if (!s) throw httpError(404, 'Story not found.');
    if (s.status !== 'failed') throw httpError(409, 'Only a failed story can be tried again.');
    if (s.failedAt === 'script' || !Array.isArray(s.lines)) return generate(day, { force: true });
    write(day, { ...s, status: 'queued', error: null, userStopped: false });
    tick();
    return read(day);
  }
  function stop(day) {
    if (producing?.day !== day) throw httpError(409, 'That video is not being made right now.');
    const me = jobs.get(idOf(day));
    if (me) me.stopped = true;
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(producing.child.pid), '/T', '/F'], { windowsHide: true });
    else producing.child.kill();
    return { ok: true };
  }
  function setCalendar(day, entryId) {
    const s = read(day);
    if (!s) throw httpError(404, 'Story not found.');
    return write(day, { ...s, calendarEntryId: String(entryId || '').slice(0, 64) || null });
  }
  function openVideo(day) {
    const s = read(day);
    const f = s?.video && path.join(projDir(day, s), s.video);
    if (!f || !fs.existsSync(f)) throw httpError(404, 'The video is not ready yet.');
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '""', f], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [f], { detached: true, stdio: 'ignore' }).unref();
    return { ok: true };
  }
  function saveSettings(b) {
    const cur = settings();
    const ok = (t) => /^\d{2}:\d{2}$/.test(String(t));
    const next = { ...cur, enabled: typeof b.enabled === 'boolean' ? b.enabled : cur.enabled, scriptAt: ok(b.scriptAt) ? b.scriptAt : cur.scriptAt, dueAt: ok(b.dueAt) ? b.dueAt : cur.dueAt };
    fs.mkdirSync(base, { recursive: true });
    fs.writeFileSync(settingsFile, JSON.stringify(next, null, 2));
    return next;
  }

  // GET /api/stories · POST /api/stories/<generate|voices|preview|retry|stop|calendar|open|settings|drive|upload> {day, …}
  async function route(req, parts, body) {
    const action = parts[2] || '';
    if (!action && req.method === 'GET') return list();
    if (req.method !== 'POST') throw httpError(404, 'Not found.');
    const b = await body();
    const day = String(b.day || dayKey());
    if (action === 'generate') return { story: await generate(day, { force: !!b.force }) };
    if (action === 'voices') return { voices: saveVoices(b.voices || {}) };
    if (action === 'preview') return voicePreview(String(b.key || ''), b.voice);
    if (action === 'retry') return { story: await retry(day) };
    if (action === 'batch') {
      // {items: [{day, brief}]}: write several scripts in a row, each on hold.
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 31).filter((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.day) && (!read(x.day) || read(x.day).status === 'failed'));
      for (const x of items) batch.push({ day: x.day, brief: String(x.brief || '').slice(0, 800) });
      tick();
      return { queued: items.map((x) => x.day) };
    }
    if (action === 'schedule') {
      const st = read(day); const t = Number(b.scheduledFor);
      if (!st) throw httpError(404, 'Story not found.');
      if (!Number.isFinite(t) || t < 1e12) throw httpError(400, 'Bad date.');
      return { story: write(day, { ...st, scheduledFor: t }) };
    }
    if (action === 'stop') return stop(day);
    // A story put on hold (hold: true) waits for this, even when every voice is set.
    if (action === 'start') { const st = read(day); if (!st) throw httpError(404, 'Story not found.'); write(day, { ...st, hold: false }); tick(); return { story: read(day) }; }
    if (action === 'calendar') return { story: setCalendar(day, b.entryId) };
    if (action === 'open') return openVideo(day);
    if (action === 'drive') return driveAction(b);
    if (action === 'upload') {
      if (!driveOf().folder || !drive.connected()) throw httpError(409, 'Set up Google Drive first.');
      if (uploading) throw httpError(409, 'Another video is uploading. This one follows when it is done.');
      return { started: uploadNext(day) };
    }
    if (action === 'settings') return { settings: saveSettings(b) };
    throw httpError(404, 'Not found.');
  }

  return { start, route, list, slug, signedIn };
}
