// Render in pieces: re-render only the parts of a video that changed.
//
// The video is split into pieces of a few seconds (10 s for a short video, longer for long ones; see
// pieceFrames). Each piece is rendered on Lambda on its own (frameRange, with its sound) and kept on this PC
// in .render-cache/. The next render of the same video works out, for each piece, a fingerprint of
// everything that can be seen in it, and renders on Lambda only the pieces whose fingerprint changed.
// Then ffmpeg joins the pieces: the picture is copied as it is; the pieces' sound is decoded, joined
// and encoded once to AAC (a second or two), so there are no gaps or clicks where pieces meet.
//
// What a piece's fingerprint holds:
//   - everything in the props that is not tied to a time (grade, framings, caption style, the
//     format, ...): a change there re-renders every piece;
//   - every timed item (start/end, or at/dur, in seconds on the output timeline) that overlaps the
//     piece, padded by PAD seconds for animations around it, together with the items before and after
//     it in its list (cuts pan or transition from their neighbour);
//   - Edit's cuts (segments) at their place on the timeline, worked out as Edit.tsx does;
//   - for every media file named, its size and modified time (a file rebuilt in place re-renders);
//   - the Remotion code itself (remotion/src): a code change re-renders everything.
// Only the compositions in PIECE_COMPS are done this way: their timing fields were checked by hand.
// Anything else renders whole, as before.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

export const PIECE_COMPS = new Set(['Edit', 'Testimonial', 'AlumniStory']);
const PAD = 1.5; // seconds around a timed item (fades, slide-ins, camera moves)
const SEG_PAD = 2; // Edit cuts: transitions run up to 1.5 s past the cut
const LADDER = [10, 20, 30, 60, 90, 120, 180]; // piece length in seconds, chosen by the video's length
const KEEP_DAYS = 14; // caches of videos not rendered for this long are deleted

const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const num = (x) => typeof x === 'number' && Number.isFinite(x);

export function piecesEligible(comp, opts, props) {
  if (process.env.REMOTION_PIECES === '0') return false;
  return PIECE_COMPS.has(comp) && (opts.codec || 'h264') === 'h264' && !opts.everyNthFrame
    && num(props?.fps) && props.fps > 0 && num(props?.durationInFrames) && props.durationInFrames > 1;
}

// About 12 pieces at most, so a long video is not slowed down by many small renders.
export function pieceFrames(total, fps) {
  const want = total / fps / 12;
  return Math.round((LADDER.find((s) => s >= want) ?? LADDER.at(-1)) * fps);
}

function mediaSigner(root) {
  const seen = new Map();
  return (s) => {
    const n = s.replace(/\\/g, '/');
    if (!n.startsWith('projects/') && !n.startsWith('assets/')) return s;
    if (!seen.has(n)) {
      let st = null;
      try { st = fs.statSync(path.join(root, ...n.split('/'))); } catch {}
      seen.set(n, st ? `${n}#${st.size}#${Math.round(st.mtimeMs)}` : `${n}#missing`);
    }
    return seen.get(n);
  };
}

// The Remotion code: file names, sizes and times under remotion/src (backups left out).
function codeSig(root) {
  const out = [];
  const walk = (d) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(f); }
      else if (/\.(tsx?|css|json|svg)$/.test(e.name)) {
        const st = fs.statSync(f);
        out.push(`${path.relative(root, f)}|${st.size}|${Math.round(st.mtimeMs)}`);
      }
    }
  };
  walk(path.join(root, 'remotion', 'src'));
  return sha(out.sort().join('\n'));
}

// Splits the props into the part tied to no time (global) and timed items [{a, b, data}] in seconds.
function splitProps(comp, props, sign) {
  const S = (v) => JSON.stringify(v, (_k, x) => (typeof x === 'string' ? sign(x) : x));
  const global = {};
  const items = [];
  const fps = props.fps;
  const timed = (o) => isObj(o) && ((num(o.start) && num(o.end)) || num(o.at));
  for (const [k, v] of Object.entries(props)) {
    if (k === '__mediaUrls' || k === 'durationInFrames') continue;
    if (comp === 'Edit' && k === 'segments' && Array.isArray(v)) {
      // As in Edit.tsx: cuts back to back from introPreroll, each (to - from) / speed long.
      let cursor = Math.round((props.introPreroll ?? 0) * fps);
      v.forEach((s, i) => {
        const sp = Math.max(0.25, Math.min(4, s.speed ?? 1));
        const len = Math.round(((s.to - s.from) / sp) * fps);
        items.push({ a: cursor / fps - SEG_PAD, b: (cursor + len) / fps + SEG_PAD, data: S({ k, i, at: cursor, len, s, prev: v[i - 1] ?? null, next: v[i + 1] ?? null }) });
        cursor += len;
      });
      continue;
    }
    if (Array.isArray(v) && v.length && v.every(timed)) {
      v.forEach((o, i) => {
        const a = num(o.start) ? o.start : o.at;
        const b = num(o.end) ? o.end : o.at + (num(o.dur) ? o.dur : 0);
        items.push({ a: a - PAD, b: b + PAD, data: S({ k, i, o, prev: v[i - 1] ?? null, next: v[i + 1] ?? null }) });
      });
      // Testimonial / AlumniStory show the last shot wherever no shot covers the time.
      if (k === 'shots') global['shots#last'] = v.at(-1);
      continue;
    }
    if (isObj(v) && num(v.start) && num(v.end)) { items.push({ a: v.start - PAD, b: v.end + PAD, data: S({ k, v }) }); continue; }
    // Something that starts at a time and stays (Edit's reel): from then to the end.
    if (isObj(v) && num(v.at) && !num(v.end)) { items.push({ a: v.at - PAD, b: Infinity, data: S({ k, v }) }); continue; }
    global[k] = v;
  }
  return { global: S(global), items };
}

/** The pieces of this render: [{s, e, hash}] (frames, e inclusive), and the hash of the whole thing. */
export function planPieces({ root, comp, props, opts, size }) {
  const sign = mediaSigner(root);
  const total = props.durationInFrames, fps = props.fps;
  const { global, items } = splitProps(comp, props, sign);
  const g = sha([comp, JSON.stringify(opts), codeSig(root), global, String(fps)].join('\n'));
  const pieces = [];
  for (let s = 0; s < total; s += size) {
    const e = Math.min(total, s + size) - 1;
    const a = s / fps, b = (e + 1) / fps;
    const inside = items.filter((it) => it.b > a && it.a < b).map((it) => it.data);
    // The voice and music fade out over the video's last seconds, worked out from its length.
    const nearEnd = b > total / fps - 8 ? `total=${total}` : '';
    pieces.push({ s, e, hash: sha([g, s, e, nearEnd, ...inside].join('\n')).slice(0, 20) });
  }
  return { pieces };
}

export function cacheDirFor(root, comp, opts, props) {
  const id = sha([comp, JSON.stringify(opts), props.project || props.src || ''].join('|')).slice(0, 16);
  return path.join(root, '.render-cache', id);
}

/** Forgets one video's saved pieces (only ever a folder inside .render-cache). */
export function dropCache(dir) {
  if (path.basename(path.dirname(dir)) !== '.render-cache') return;
  fs.rmSync(path.join(dir, 'meta.json'), { force: true });
}

export function readMeta(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')); } catch { return null; }
}

export function writeMeta(dir, meta) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  // Drop files the meta no longer names, and caches of videos not rendered for KEEP_DAYS.
  const keep = new Set(['meta.json', ...Object.values(meta.pieces || {}).map((p) => p.file), meta.audio?.file].filter(Boolean));
  for (const n of fs.readdirSync(dir)) if (!keep.has(n) && !n.endsWith('.part')) fs.rmSync(path.join(dir, n), { force: true });
  const top = path.dirname(dir);
  for (const n of fs.readdirSync(top)) {
    const d = path.join(top, n);
    try { if (d !== dir && Date.now() - fs.statSync(path.join(d, 'meta.json')).mtimeMs > KEEP_DAYS * 864e5) fs.rmSync(d, { recursive: true, force: true }); } catch {}
  }
}

const tool = (name) => process.env[`${name.toUpperCase()}_PATH`] || name;

/** How many frames a video file has (packets of its video stream). */
export function frameCount(file) {
  const r = spawnSync(tool('ffprobe'), ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file], { encoding: 'utf8', windowsHide: true });
  return Number(String(r.stdout || '').trim()) || 0;
}

// AAC starts every file with 1024 samples of encoder delay and pads its end; each part's sound is
// trimmed to exactly its picture before joining (measured: without this the sound drifted ~48 ms a join).
const AAC_DELAY = 1024;

function audioRate(file) {
  const r = spawnSync(tool('ffprobe'), ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', file], { encoding: 'utf8', windowsHide: true });
  return Number(String(r.stdout || '').trim()) || 0;
}

/**
 * Joins the pieces (in order) into target: the picture copied as it is, the sound of each piece trimmed
 * to its picture's length (frames[i] / fps), joined and encoded once.
 */
export function joinPieces(files, target, frames, fps) {
  const list = target + '.pieces.txt';
  fs.writeFileSync(list, files.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const tmp = target + '.joining.mp4';
  const args = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  const sr = audioRate(files[0]);
  if (sr && files.every((f) => audioRate(f) === sr)) {
    files.forEach((f) => args.push('-i', f));
    const parts = files.map((_, i) => {
      const n = Math.round((frames[i] / fps) * sr);
      return `[${i + 1}:a]atrim=start_sample=${AAC_DELAY}:end_sample=${AAC_DELAY + n},asetpts=N/SR/TB,apad=whole_len=${n}[a${i}]`;
    });
    args.push('-filter_complex', `${parts.join(';')};${files.map((_, i) => `[a${i}]`).join('')}concat=n=${files.length}:v=0:a=1[a]`,
      '-map', '0:v:0', '-map', '[a]');
  } else {
    args.push('-map', '0:v:0');
  }
  args.push('-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', tmp);
  const r = spawnSync(tool('ffmpeg'), args, { encoding: 'utf8', windowsHide: true });
  fs.rmSync(list, { force: true });
  if (r.status !== 0) { fs.rmSync(tmp, { force: true }); throw new Error(`Joining the pieces failed: ${String(r.stderr || '').slice(-300)}`); }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.renameSync(tmp, target);
}
