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
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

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

export function lambdaConfig() {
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

  // The AWS account runs only so many Lambdas at once (10 on a new account). When another export,
  // or a stopped one still winding down, holds them, wait and try again instead of failing.
  let prog, renderId, bucketName;
  for (let i = 0; ; i++) {
    try { ({ prog, renderId, bucketName } = await attempt()); break; }
    catch (e) {
      const busy = e.busy || BUSY.test(`${e?.name} ${e?.message}`);
      if (!busy || stopped() || i >= BUSY_WAITS.length) {
        if (busy) e.message = `The cloud is busy: the AWS account's limit on Lambdas running at once was still reached after ${BUSY_WAITS.length} tries. ${e.message}`;
        throw e;
      }
      for (let s = BUSY_WAITS[i]; s > 0; s--) {
        if (stopped()) throw new Error('cancelled');
        onProgress(`Cloud busy (another render is using it), trying again in ${s}s`, 0.3);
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
