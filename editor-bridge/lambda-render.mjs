// Export renders on Remotion Lambda (AWS) instead of this PC.
//
// Turned on by these settings in the editing folder's .env (see .env.example):
//   REMOTION_AWS_ACCESS_KEY_ID / REMOTION_AWS_SECRET_ACCESS_KEY  this person's IAM user key
//   REMOTION_AWS_REGION        e.g. ap-southeast-2 (the region the function and bucket are in)
//   REMOTION_LAMBDA_FUNCTION   from `npx remotion lambda functions deploy`
//   REMOTION_SERVE_URL         from `npx remotion lambda sites create`
//   REMOTION_BUCKET            optional: the remotionlambda-... bucket (found by itself when left out)
//   REMOTION_LICENSE_KEY       optional: Remotion company licence key (teams of 4 or more)
//
// One render:
//   1. Every projects/... and assets/... file the props name is uploaded to the bucket under
//      editor-media/, once: the key comes from the path, size and modified time, so a re-export
//      of the same edit uploads nothing new. The objects stay private.
//   2. Lambda renders with the same props plus __mediaUrls (path -> signed link), which
//      remotion/src/media.ts uses in place of staticFile().
//   3. The finished file is downloaded to the target path, and the render is removed from S3.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { piecesEligible, pieceFrames, planPieces, cacheDirFor, readMeta, writeMeta, joinPieces, frameCount, dropCache } from './pieces.mjs';

const SIGNED_FOR = 6 * 60 * 60; // seconds the footage links stay valid (longer than any render)
const MEDIA_PREFIX = 'editor-media/';
// "AWS Concurrency limit reached (Original Error: Rate Exceeded.)" and the like: the account is out of Lambdas.
const BUSY = /concurrency limit|rate exceeded|TooManyRequests|Too Many Requests/i;
const BUSY_WAITS = [15, 30, 45, 60, 60, 60]; // seconds between tries: about 4.5 minutes in all

// Only the REMOTION_* lines of .env / .env.local are read, and only when not already set,
// so the other keys in those files (stock footage, voices) stay where the tools read them.
export function loadRemotionEnv(root) {
  for (const name of ['.env', '.env.local']) {
    let text = '';
    try { text = fs.readFileSync(path.join(root, name), 'utf8'); } catch { continue; }
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*(REMOTION_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!m || process.env[m[1]]) continue;
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

// The Lambda / Local switch in the AI editor panel: while .compute-local is in the editing folder,
// everything runs on this PC (lambdaConfig() is null, so every cloud CLI exits 2 and its caller
// takes the local path, and render-guard.mjs allows local renders). No file = Lambda (the default).
const EDIT_ROOT = process.env.EDITOR_ROOT ? path.resolve(process.env.EDITOR_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LOCAL_MARK = path.join(EDIT_ROOT, '.compute-local');
export const computeLocal = () => fs.existsSync(LOCAL_MARK);
export function setComputeLocal(on) {
  if (on) fs.writeFileSync(LOCAL_MARK, new Date().toISOString());
  else fs.rmSync(LOCAL_MARK, { force: true });
  // Exits while Local was on leave .cloud-render-failed, which would let local renders through for 30 minutes.
  fs.rmSync(path.join(EDIT_ROOT, '.cloud-render-failed'), { force: true });
}

export function lambdaConfig() {
  if (computeLocal()) return null;
  const e = process.env;
  const region = e.REMOTION_AWS_REGION || e.AWS_REGION || '';
  const functionName = e.REMOTION_LAMBDA_FUNCTION || '';
  const serveUrl = e.REMOTION_SERVE_URL || '';
  const keyed = !!(e.REMOTION_AWS_ACCESS_KEY_ID || e.AWS_ACCESS_KEY_ID || e.AWS_PROFILE);
  if (!region || !functionName || !serveUrl || !keyed) return null;
  return { region, functionName, serveUrl, bucket: e.REMOTION_BUCKET || '' };
}

// The CLI flags the export builds for a local render, as Lambda options. Image sequences
// (folders of frames) are not a Lambda output: those stay on this PC.
export function lambdaSupports(extra) {
  return !extra.includes('--sequence');
}

export function optionsFromArgs(extra) {
  const o = { codec: 'h264' };
  for (const a of extra) {
    const [k, v] = a.replace(/^--/, '').split('=');
    if (k === 'codec') o.codec = v;
    else if (k === 'crf') o.crf = Number(v);
    else if (k === 'x264-preset') o.x264Preset = v;
    else if (k === 'jpeg-quality') o.jpegQuality = Number(v);
    else if (k === 'scale') o.scale = Number(v);
    else if (k === 'video-bitrate') o.videoBitrate = v;
    else if (k === 'prores-profile') o.proResProfile = v;
    else if (k === 'every-nth-frame') o.everyNthFrame = Number(v);
    else if (k === 'image-format') o.imageFormat = v;
  }
  return o;
}

// Same walk as the bridge's stagePublic(): every string in the props that names a media file.
export function mediaPaths(props) {
  const found = new Set();
  const walk = (o) => {
    if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === 'object') Object.values(o).forEach(walk);
    else if (typeof o === 'string') {
      const s = o.replace(/\\/g, '/');
      if (s.startsWith('projects/') || s.startsWith('assets/')) found.add(o);
    }
  };
  walk(props);
  return [...found];
}

export function loadLibs(root) {
  // The packages live with Remotion (remotion/node_modules), not beside the bridge.
  const req = createRequire(path.join(root, 'remotion', 'package.json'));
  const lambda = req('@remotion/lambda/client');
  const s3 = req('@aws-sdk/client-s3');
  const { Upload } = req('@aws-sdk/lib-storage');
  return { lambda, s3, Upload };
}

function s3Client(s3, region) {
  const e = process.env;
  const credentials = e.REMOTION_AWS_ACCESS_KEY_ID && e.REMOTION_AWS_SECRET_ACCESS_KEY
    ? { accessKeyId: e.REMOTION_AWS_ACCESS_KEY_ID, secretAccessKey: e.REMOTION_AWS_SECRET_ACCESS_KEY }
    : undefined; // the usual AWS chain (AWS_* variables, a profile)
  return new s3.S3Client({ region, credentials });
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Uploads every projects/... and assets/... file the props name (once; see the top of this file) and
 * signs a link for each. Shared by video renders and storyboard stills.
 * onProgress(stage, frac) runs from 0 to 0.3 over the upload.
 * @returns {{ lambda: any, bucket: string, __mediaUrls: Record<string, string> }}
 */
export async function stageMedia({ cfg, root, props, onProgress = () => {}, stopped = () => false }) {
  const { lambda, s3, Upload } = loadLibs(root);
  const client = s3Client(s3, cfg.region);
  const check = () => { if (stopped()) throw new Error('cancelled'); };

  let bucket = cfg.bucket;
  if (!bucket) {
    const { buckets } = await lambda.getSites({ region: cfg.region });
    bucket = buckets[0]?.name;
    if (!bucket) throw new Error(`No Remotion bucket in ${cfg.region}. Run "npx remotion lambda sites create" first, or set REMOTION_BUCKET.`);
  }

  // 1. Upload what the bucket does not have yet (0-30% of the bar, by bytes).
  const named = mediaPaths(props).map((rel) => {
    const full = path.join(root, ...rel.replace(/\\/g, '/').split('/'));
    let st = null;
    try { st = fs.statSync(full); } catch {}
    return { rel, full, st };
  });
  // A file the edit names but this PC does not have (still being made, renamed, deleted) would
  // fail mid-render on Lambda with a 403, and the same way on this PC: stop now and say which.
  const absent = named.filter((f) => !f.st).map((f) => f.rel);
  if (absent.length) {
    const e = new Error(`The edit uses ${absent.length === 1 ? 'a file that is' : `${absent.length} files that are`} not on this PC yet: ${absent.slice(0, 5).join(', ')}${absent.length > 5 ? ', …' : ''}. Wait until ${absent.length === 1 ? 'it is' : 'they are'} made (or fix the edit), then export again.`);
    e.noFallback = true;
    throw e;
  }
  const files = named.filter((f) => f.st.isFile());
  for (const f of files) {
    const id = crypto.createHash('sha1').update(`${f.rel.replace(/\\/g, '/')}|${f.st.size}|${Math.round(f.st.mtimeMs)}`).digest('hex').slice(0, 20);
    f.key = `${MEDIA_PREFIX}${id}/${path.basename(f.full)}`;
  }
  const missing = [];
  for (const f of files) {
    check();
    try { await client.send(new s3.HeadObjectCommand({ Bucket: bucket, Key: f.key })); }
    catch (e) {
      // 403 too: without s3:ListBucket, S3 answers 403 for a key that is not there.
      const code = e?.$metadata?.httpStatusCode;
      if (code === 404 || code === 403 || e?.name === 'NotFound') missing.push(f);
      else throw e;
    }
  }
  const total = missing.reduce((n, f) => n + f.st.size, 0) || 1;
  let sent = 0;
  for (const f of missing) {
    check();
    onProgress(`Uploading ${path.basename(f.full)}`, 0.3 * (sent / total));
    const up = new Upload({
      client,
      params: { Bucket: bucket, Key: f.key, Body: fs.createReadStream(f.full) },
      queueSize: 4,
      partSize: 16 * 1024 * 1024,
    });
    up.on('httpUploadProgress', (p) => onProgress(`Uploading ${path.basename(f.full)}`, 0.3 * ((sent + (p.loaded || 0)) / total)));
    const watch = setInterval(() => { if (stopped()) up.abort().catch(() => {}); }, 500);
    try { await up.done(); } finally { clearInterval(watch); }
    sent += f.st.size;
  }
  check();

  // 2. Render.
  const __mediaUrls = {};
  for (const f of files) {
    __mediaUrls[f.rel] = await lambda.presignUrl({ region: cfg.region, bucketName: bucket, objectKey: f.key, expiresInSeconds: SIGNED_FOR });
  }
  return { lambda, s3, client, bucket, __mediaUrls };
}

/**
 * One renderMediaOnLambda call, waited for and downloaded to target. Waits and tries again while the
 * account is out of Lambdas. onFrac(0..1) follows the render; returns its cost in dollars.
 */
async function renderToFile({ lambda, cfg, bucket, params, target, onFrac = () => {}, onBusy = () => {}, stopped = () => false }) {
  const attempt = async () => {
    const { renderId, bucketName } = await lambda.renderMediaOnLambda({
      region: cfg.region, functionName: cfg.functionName, serveUrl: cfg.serveUrl,
      privacy: 'private', downloadBehavior: null, forceBucketName: bucket, maxRetries: 2, enableCancellation: true,
      ...(process.env.REMOTION_LICENSE_KEY ? { licenseKey: process.env.REMOTION_LICENSE_KEY } : {}),
      ...params,
    });
    for (;;) {
      if (stopped()) {
        await lambda.cancelRenderOnLambda({ region: cfg.region, bucketName, renderId }).catch(() => {});
        throw new Error('cancelled');
      }
      const prog = await lambda.getRenderProgress({ region: cfg.region, functionName: cfg.functionName, bucketName, renderId });
      if (prog.fatalErrorEncountered) {
        const err = prog.errors?.find((x) => x.isFatal) || prog.errors?.[0];
        const e = new Error(`Cloud render failed: ${err?.message || 'unknown error'}`);
        e.busy = BUSY.test(err?.message || '');
        if (e.busy) await lambda.cancelRenderOnLambda({ region: cfg.region, bucketName, renderId }).catch(() => {});
        throw e;
      }
      if (prog.done) return { prog, renderId, bucketName };
      onFrac(prog.overallProgress || 0);
      await pause(1500);
    }
  };
  let prog, renderId, bucketName;
  for (let i = 0; ; i++) {
    try { ({ prog, renderId, bucketName } = await attempt()); break; }
    catch (e) {
      const busy = e.busy || BUSY.test(`${e?.name} ${e?.message}`);
      if (!busy || stopped() || i >= BUSY_WAITS.length) throw e;
      for (let sec = BUSY_WAITS[i]; sec > 0; sec--) {
        if (stopped()) throw new Error('cancelled');
        onBusy(sec);
        await pause(1000);
      }
    }
  }
  const outBucket = prog.outBucket || bucketName;
  const link = await lambda.presignUrl({ region: cfg.region, bucketName: outBucket, objectKey: prog.outKey, expiresInSeconds: 3600 });
  const res = await fetch(link);
  if (!res.ok || !res.body) throw new Error(`Could not download the cloud render (HTTP ${res.status}).`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(target + '.part'));
  fs.renameSync(target + '.part', target);
  lambda.deleteRender?.({ region: cfg.region, bucketName: outBucket, renderId }).catch(() => {});
  return Number(prog.costs?.accruedSoFar) || 0;
}

/**
 * The export in pieces (see pieces.mjs): only the pieces that changed since the last render of this
 * video are rendered on Lambda; the rest come from .render-cache/. Returns null when this render
 * cannot be done in pieces (the caller renders it whole).
 */
async function renderInPieces({ cfg, root, comp, props, extra, target, onProgress, stopped }) {
  const opts = optionsFromArgs(extra);
  if (!piecesEligible(comp, opts, props)) return null;
  const total = props.durationInFrames;
  const dir = cacheDirFor(root, comp, opts, props);
  const old = readMeta(dir) || {};
  // Keep the earlier piece length while the video's length stays about the same, so pieces still match.
  const fresh = pieceFrames(total, props.fps);
  const size = old.size && old.total && Math.abs(old.total - total) < total * 0.5 ? old.size : fresh;
  const { pieces } = planPieces({ root, comp, props, opts, size });
  const have = (p) => {
    const o = old.size === size && old.pieces?.[p.s];
    return o && o.e === p.e && o.hash === p.hash && fs.existsSync(path.join(dir, o.file)) ? o.file : null;
  };
  const todo = pieces.filter((p) => !have(p));
  const kept = pieces.length - todo.length;
  console.log(`[pieces] ${comp}: ${pieces.length} pieces of ${size} frames, ${todo.length} to render, ${kept} unchanged`);
  if (!todo.length) {
    onProgress('Nothing changed: joining the saved parts', 0.9);
    joinPieces(pieces.map((p) => path.join(dir, have(p))), target, pieces.map((p) => p.e - p.s + 1), props.fps);
    onProgress('Done', 1);
    return { costs: '$0.000', pieces: { total: pieces.length, rendered: 0 } };
  }

  const { lambda, bucket, __mediaUrls } = await stageMedia({ cfg, root, props, onProgress, stopped });
  fs.mkdirSync(dir, { recursive: true });
  const inputProps = { ...props, __mediaUrls };
  const L = Number(process.env.REMOTION_LAMBDA_CONCURRENCY) || 8;
  // Up to 3 parts at once. The account's limit counts each part's own orchestrator too, so k parts
  // with n renderers each use k * (n + 1) of the L + 2 Lambdas (L leaves 2 spare, as for a whole render).
  const parallel = Math.max(1, Math.min(todo.length, 3, Math.floor((L + 2) / 3)));
  const perPiece = Math.max(1, Math.min(8, Math.floor((L + 2) / parallel) - 1));
  const label = todo.length === pieces.length
    ? `Rendering all ${pieces.length} parts in the cloud`
    : `Rendering ${todo.length} changed part${todo.length === 1 ? '' : 's'} in the cloud (${kept} unchanged)`;
  const frames = todo.reduce((n, p) => n + p.e - p.s + 1, 0) || 1;
  const frac = new Map();
  let busyNote = '';
  const report = () => {
    const d = todo.reduce((n, p) => n + (frac.get(p.s) || 0) * (p.e - p.s + 1), 0);
    onProgress(busyNote || label, 0.3 + 0.62 * (d / frames));
  };
  report();
  let cost = 0;
  const done = new Map();
  const ver = Date.now().toString(36);
  const one = async (p) => {
    const file = `piece_${String(p.s).padStart(6, '0')}_${p.hash.slice(0, 10)}_${ver}.mp4`;
    const len = p.e - p.s + 1;
    cost += await renderToFile({
      lambda, cfg, bucket, target: path.join(dir, file), stopped,
      params: { composition: comp, inputProps, frameRange: [p.s, p.e], concurrency: Math.max(1, Math.min(perPiece, Math.floor(len / 20))), ...opts },
      onFrac: (f) => { frac.set(p.s, f); busyNote = ''; report(); },
      onBusy: (sec) => { busyNote = `Cloud busy (another render is using it), trying again in ${sec}s`; report(); },
    });
    if (frameCount(path.join(dir, file)) !== len) throw new Error(`Part ${p.s}-${p.e} came back with the wrong number of frames.`);
    frac.set(p.s, 1);
    done.set(p.s, file);
    report();
  };
  const queue = [...todo];
  const workers = Array.from({ length: Math.min(parallel, queue.length) }, async () => { while (queue.length) await one(queue.shift()); });
  await Promise.all(workers);

  onProgress('Joining the parts', 0.93);
  const files = pieces.map((p) => done.get(p.s) || have(p));
  joinPieces(files.map((f) => path.join(dir, f)), target, pieces.map((p) => p.e - p.s + 1), props.fps);
  if (frameCount(target) !== total) {
    dropCache(dir);
    throw new Error(`The joined video has ${frameCount(target)} frames, not ${total}.`);
  }
  const meta = { size, total, comp, pieces: {} };
  pieces.forEach((p, i) => { meta.pieces[p.s] = { e: p.e, hash: p.hash, file: files[i] }; });
  writeMeta(dir, meta);
  onProgress('Done', 1);
  return { costs: `$${cost.toFixed(3)}`, pieces: { total: pieces.length, rendered: todo.length } };
}

/**
 * Renders one export on Lambda.
 * @param {object} a
 * @param {object} a.cfg       lambdaConfig()
 * @param {string} a.root      the editing folder
 * @param {string} a.comp      composition id (Edit, Testimonial, ...)
 * @param {object} a.props     the props (work/edit.json etc.)
 * @param {string[]} a.extra   the local render's CLI flags (codec, crf, scale, ...)
 * @param {string} a.target    where the finished file goes
 * @param {(stage: string, frac: number) => void} a.onProgress  frac 0..1 over the whole job
 * @param {() => boolean} a.stopped  true once the user pressed Stop
 */
export async function renderOnLambda({ cfg, root, comp, props, extra, target, onProgress, stopped }) {
  try {
    const r = await renderInPieces({ cfg, root, comp, props, extra, target, onProgress, stopped });
    if (r) return r;
  } catch (e) {
    if (stopped() || e?.message === 'cancelled' || e?.noFallback) throw e;
    console.error('[pieces] failed, rendering the whole video instead:', e?.message || e);
  }
  const { lambda, s3, client, bucket, __mediaUrls } = await stageMedia({ cfg, root, props, onProgress, stopped });
  const check = () => { if (stopped()) throw new Error('cancelled'); };
  const attempt = async () => {
    onProgress('Starting the cloud render', 0.3);
    const { renderId, bucketName } = await lambda.renderMediaOnLambda({
      region: cfg.region,
      functionName: cfg.functionName,
      serveUrl: cfg.serveUrl,
      composition: comp,
      inputProps: { ...props, __mediaUrls },
      privacy: 'private',
      downloadBehavior: null,
      forceBucketName: bucket,
      maxRetries: 2,
      enableCancellation: true,
      // How many Lambdas render one video at once. A new AWS account may run only 10 at a time
      // (npm run lambda:quotas); the render also needs 1 for itself, so 8 leaves room.
      // Raise REMOTION_LAMBDA_CONCURRENCY in .env once AWS has raised the limit (50 tested best).
      concurrency: Number(process.env.REMOTION_LAMBDA_CONCURRENCY) || 8,
      ...(process.env.REMOTION_LICENSE_KEY ? { licenseKey: process.env.REMOTION_LICENSE_KEY } : {}),
      ...optionsFromArgs(extra),
    });
    for (;;) {
      if (stopped()) {
        await lambda.cancelRenderOnLambda({ region: cfg.region, bucketName, renderId }).catch(() => {});
        throw new Error('cancelled');
      }
      const prog = await lambda.getRenderProgress({ region: cfg.region, functionName: cfg.functionName, bucketName, renderId });
      if (prog.fatalErrorEncountered) {
        const err = prog.errors?.find((x) => x.isFatal) || prog.errors?.[0];
        const e = new Error(`Cloud render failed: ${err?.message || 'unknown error'}`);
        e.busy = BUSY.test(err?.message || '');
        // Stop what is still running of it, so it frees its Lambdas for the next try.
        if (e.busy) await lambda.cancelRenderOnLambda({ region: cfg.region, bucketName, renderId }).catch(() => {});
        throw e;
      }
      if (prog.done) return { prog, renderId, bucketName };
      onProgress('Rendering in the cloud', 0.3 + 0.6 * (prog.overallProgress || 0));
      await pause(2000);
    }
  };

  // The AWS account runs only so many Lambdas at once. When another export, or a stopped one still
  // winding down, holds them, wait and try again instead of failing.
  let prog, renderId, bucketName;
  for (let i = 0; ; i++) {
    try { ({ prog, renderId, bucketName } = await attempt()); break; }
    catch (e) {
      const busy = e.busy || BUSY.test(`${e?.name} ${e?.message}`);
      if (!busy || stopped() || i >= BUSY_WAITS.length) {
        if (busy) e.message = `The cloud is busy: the AWS account's limit on Lambdas running at once was still reached after ${BUSY_WAITS.length} tries. ${e.message}`;
        throw e;
      }
      for (let sec = BUSY_WAITS[i]; sec > 0; sec--) {
        if (stopped()) throw new Error('cancelled');
        onProgress(`Cloud busy (another render is using it), trying again in ${sec}s`, 0.3);
        await pause(1000);
      }
    }
  }

  // 3. Download, then drop the render from S3 (the footage stays for the next export).
  onProgress('Downloading the render', 0.9);
  const outBucket = prog.outBucket || bucketName;
  const link = await lambda.presignUrl({ region: cfg.region, bucketName: outBucket, objectKey: prog.outKey, expiresInSeconds: 3600 });
  const res = await fetch(link);
  if (!res.ok || !res.body) throw new Error(`Could not download the cloud render (HTTP ${res.status}).`);
  const size = Number(res.headers.get('content-length')) || prog.outputSizeInBytes || 0;
  let got = 0;
  const body = Readable.fromWeb(res.body);
  body.on('data', (c) => { got += c.length; if (size) onProgress('Downloading the render', 0.9 + 0.1 * (got / size)); });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await pipeline(body, fs.createWriteStream(target));
  lambda.deleteRender?.({ region: cfg.region, bucketName: outBucket, renderId }).catch(() => {});
  onProgress('Done', 1);
  return { renderId, costs: prog.costs?.displayCost || null };
}

/**
 * Renders storyboard stills on Lambda: one Lambda per frame, `parallel` at a time, each image downloaded
 * into outDir as <prefix><frame>.<format> (frame zero-padded to 5). The media are uploaded once first.
 * @returns {{ files: string[], cost: number }}
 */
export async function renderStillsOnLambda({ cfg, root, comp, props, frames, outDir, prefix = 'frame_', format = 'jpeg', scale = 1, jpegQuality = 85, parallel = 40, onProgress = () => {} }) {
  const { lambda, bucket, __mediaUrls } = await stageMedia({ cfg, root, props, onProgress: (st, f) => onProgress(st, f) });
  fs.mkdirSync(outDir, { recursive: true });
  const ext = format === 'png' ? 'png' : 'jpg';
  const files = [];
  let cost = 0, done = 0;
  const queue = [...new Set(frames)].sort((a, b) => a - b);
  const count = queue.length;
  const one = async (frame) => {
    let r = null, last = null;
    for (let attempt = 0; attempt < 3 && !r; attempt++) {
      try {
        r = await lambda.renderStillOnLambda({
          region: cfg.region, functionName: cfg.functionName, serveUrl: cfg.serveUrl, composition: comp,
          inputProps: { ...props, __mediaUrls }, imageFormat: format, frame, scale, privacy: 'private',
          forceBucketName: bucket, maxRetries: 1, downloadBehavior: null,
          ...(format === 'jpeg' ? { jpegQuality } : {}),
          ...(process.env.REMOTION_LICENSE_KEY ? { licenseKey: process.env.REMOTION_LICENSE_KEY } : {}),
        });
      } catch (e) { last = e; await pause(1500 * (attempt + 1)); }
    }
    if (!r) throw new Error(`frame ${frame}: ${String(last?.message || last).slice(0, 200)}`);
    const link = await lambda.presignUrl({ region: cfg.region, bucketName: r.bucketName, objectKey: r.outKey, expiresInSeconds: 3600 });
    const res = await fetch(link);
    if (!res.ok) throw new Error(`frame ${frame}: download failed (HTTP ${res.status})`);
    const file = path.join(outDir, `${prefix}${String(frame).padStart(5, '0')}.${ext}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    lambda.deleteRender?.({ region: cfg.region, bucketName: r.bucketName, renderId: r.renderId }).catch(() => {});
    cost += r.estimatedPrice?.accruedSoFar || 0;
    files.push(file);
    done++;
    onProgress('Rendering stills in the cloud', 0.3 + 0.7 * (done / count));
  };
  onProgress('Rendering stills in the cloud', 0.3);
  const workers = Array.from({ length: Math.min(parallel, queue.length) }, async () => {
    while (queue.length) await one(queue.shift());
  });
  await Promise.all(workers);
  return { files: files.sort(), cost: Math.round(cost * 1000) / 1000 };
}
