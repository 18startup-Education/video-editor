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
import { spawn } from 'node:child_process';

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

export function createStories({ renderGuard, root, projects, findClaude, cleanEnv, tools, jobs, readRenderProgress, httpError }) {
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
    const s = write(day, { day, status: 'writing', createdAt: Date.now(), scheduledFor: atTime(day, settings().dueAt), ...(opts.brief ? { brief: opts.brief } : {}), ...(opts.hold ? { hold: true } : {}) });
    (async () => {
      let feedback = '';
      try {
        for (let tryNo = 1; tryNo <= 3; tryNo++) {
          const text = await askClaude(scriptPrompt(feedback, opts.brief, day));
          const m = text.match(/\{[\s\S]*\}/);
          let story = null;
          try { story = m ? JSON.parse(m[0]) : null; } catch {}
          feedback = check(story, day);
          if (feedback) continue;
          story.lines = story.lines.map((l) => ({ who: String(l.who).toLowerCase(), text: String(l.text).trim(), mood: String(l.mood || '').trim() }));
          const characters = castOf({ ...story, day });
          write(day, { ...s, ...story, characters, estSeconds: estimateSeconds(story.lines), words: story.lines.reduce((n, l) => n + words(l.text), 0), status: missingOf(characters).length ? 'needs_voices' : 'queued', createdAt: Date.now(), error: null });
          tick();
          return;
        }
        throw new Error(`The script kept coming out wrong (${feedback}).`);
      } catch (e) {
        write(day, { ...s, status: 'failed', failedAt: 'script', error: e.message });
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
    for (const [k, v] of Object.entries(voices || {})) {
      if (!lib[k] || lib[k].fixed) continue;
      const name = String(v ?? '').trim().slice(0, 120);
      if (name !== lib[k].voice) lib[k] = { ...lib[k], voice: name, voiceId: '' };
    }
    saveVoiceList(lib);
    for (const d of days()) {
      const st = read(d);
      if (st?.status === 'needs_voices' && !st.hold && !missingOf(st.characters).length) write(d, { ...st, status: 'queued', voicesSavedAt: Date.now() });
    }
    tick();
    return voicesView();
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

  function produce(day) {
    const s0 = read(day);
    if (!s0) return;
    const s = write(day, { ...s0, characters: withVoices(s0.characters) });
    const dir = dirOf(day);
    const id = idOf(day);
    if (jobs.has(id)) return; // someone is using this project in the Video Editor
    const logFile = path.join(dir, 'work', 'daily_job.log');
    const log = (t) => { try { fs.appendFileSync(logFile, `[${new Date().toLocaleTimeString()}] ${t}\n`); } catch {} };
    const args = ['-p', producePrompt(day, s), '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--allowedTools', ...tools, ...(renderGuard ? ['--settings', renderGuard] : [])];
    const child = spawn(findClaude(), args, { cwd: root, env: cleanEnv(), windowsHide: true });
    const me = { id, child, stopped: false, kind: 'daily-story' };
    jobs.set(id, me);
    producing = { day, child };
    write(day, { ...s, status: 'producing', startedAt: Date.now(), error: null, activity: 'Starting' });
    log('Started making the video.');
    let buf = '', last = '';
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
          else if (b.type === 'tool_use') log(`tool: ${b.name}`);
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
        write(day, { ...cur, status: 'ready', finishedAt: Date.now(), video: 'out/final.mp4', seconds, activity: 'Done', summary: last.slice(0, 1500) });
        poster(dir);
        log('Video ready.');
      } else {
        const why = me.stopped ? 'Stopped.' : (last || err.trim().split('\n').pop() || `The video job stopped (exit ${code}).`);
        write(day, { ...cur, status: 'failed', failedAt: 'video', error: why.slice(0, 600) });
        log(`Failed: ${why}`);
      }
      tick();
    });
  }

  function poster(dir) {
    try {
      spawn('ffmpeg', ['-y', '-ss', '6', '-i', path.join(dir, 'out', 'final.mp4'), '-frames:v', '1', '-vf', 'scale=640:-2', path.join(dir, 'out', 'poster.jpg')], { windowsHide: true, stdio: 'ignore' });
    } catch {}
  }

  // ---------- the clock ----------
  function tick() {
    const st = settings();
    const today = dayKey();
    if (!writing && batch.length) { const b = batch.shift(); generate(b.day, { brief: b.brief, hold: true, force: read(b.day)?.status === 'failed' }).catch(() => {}); }
    if (st.enabled && !writing && Date.now() >= atTime(today, st.scriptAt) && !read(today)) generate(today).catch(() => {});
    // A story whose every character has a voice in the shared list goes straight to the video.
    for (const d of days()) { const st = read(d); if (st?.status === 'needs_voices' && !st.hold && !missingOf(st.characters).length) write(d, { ...st, status: 'queued' }); }
    if (!producing) {
      const next = days().slice().reverse().find((d) => read(d)?.status === 'queued');
      if (next) produce(next);
    }
  }
  function start() {
    // A job that was running when the bridge stopped is gone: say so, and let the user try again.
    for (const d of days()) {
      const s = read(d);
      if (s?.status === 'producing') write(d, { ...s, status: 'failed', failedAt: 'video', error: 'The editor was closed while the video was being made.' });
      if (s?.status === 'writing') write(d, { ...s, status: 'failed', failedAt: 'script', error: 'The editor was closed while the script was being written.' });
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
    return { ...s, characters: withVoices(s.characters), missing: missingOf(s.characters), id: s.projectId || idOf(day), dir, poster: has('out/poster.jpg') ? 'out/poster.jpg' : null, videoSize: size, render };
  }
  const list = () => ({ settings: settings(), today: dayKey(), writing, batch: batch.map((x) => x.day), producing: producing?.day || null, stories: days().map(view).filter(Boolean), voices: voicesView() });

  function retry(day) {
    const s = read(day);
    if (!s) throw httpError(404, 'Story not found.');
    if (s.status !== 'failed') throw httpError(409, 'Only a failed story can be tried again.');
    if (s.failedAt === 'script' || !Array.isArray(s.lines)) return generate(day, { force: true });
    write(day, { ...s, status: 'queued', error: null });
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
    const next = { enabled: typeof b.enabled === 'boolean' ? b.enabled : cur.enabled, scriptAt: ok(b.scriptAt) ? b.scriptAt : cur.scriptAt, dueAt: ok(b.dueAt) ? b.dueAt : cur.dueAt };
    fs.mkdirSync(base, { recursive: true });
    fs.writeFileSync(settingsFile, JSON.stringify(next, null, 2));
    return next;
  }

  // GET /api/stories · POST /api/stories/<generate|voices|retry|stop|calendar|open|settings> {day, …}
  async function route(req, parts, body) {
    const action = parts[2] || '';
    if (!action && req.method === 'GET') return list();
    if (req.method !== 'POST') throw httpError(404, 'Not found.');
    const b = await body();
    const day = String(b.day || dayKey());
    if (action === 'generate') return { story: await generate(day, { force: !!b.force }) };
    if (action === 'voices') return { voices: saveVoices(b.voices || {}) };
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
    if (action === 'settings') return { settings: saveSettings(b) };
    throw httpError(404, 'Not found.');
  }

  return { start, route, list, slug };
}
