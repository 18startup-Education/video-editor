// Storyboard stills on AWS Lambda (each frame on its own Lambda, 40 at a time), for the AI editor.
//
//   node editor-bridge/lambda-still-cli.mjs <Composition> <props.json> <outDir> --every=60 --offset=2 [--frames=95,410] [--scale=0.5] [--png] [--prefix=sb_]
//     --every=N --offset=K   frames K, K+N, K+2N ... up to the composition's length (the 2 s storyboard: --every=60 --offset=2)
//     --frames=a,b,c         extra key frames (or the only frames, without --every)
//     --duration=N           the composition's length in frames, when the props have no durationInFrames
// Writes <outDir>/<prefix><frame 5 digits>.jpg and prints "[cloud] wrote N stills … cost $x".
// Exit 0 = done in the cloud, 1 = the cloud failed, 2 = cloud rendering is not set up.
// Exit 1 or 2 leaves .cloud-render-failed in the editing folder, so render-guard.mjs allows a local
// `npx remotion still` for 30 minutes (the fallback).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRemotionEnv, lambdaConfig, computeLocal, renderStillsOnLambda } from './lambda-render.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FAILED_MARK = path.join(ROOT, '.cloud-render-failed');
const exit = (code) => {
  try { if (code) fs.writeFileSync(FAILED_MARK, new Date().toISOString()); else fs.rmSync(FAILED_MARK, { force: true }); } catch {}
  process.exit(code);
};

loadRemotionEnv(ROOT);
const args = process.argv.slice(2);
const flag = (n) => { const a = args.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : null; };
const [comp, propsFile, outDir] = args.filter((a) => !a.startsWith('--'));
if (!comp || !propsFile || !outDir) {
  console.error('Usage: node editor-bridge/lambda-still-cli.mjs <Composition> <props.json> <outDir> --every=60 --offset=2 [--frames=a,b] [--scale=0.5] [--png] [--prefix=sb_]');
  process.exit(2);
}
const cfg = lambdaConfig();
if (!cfg) { console.error(computeLocal() ? 'Lambda is switched off (Local in the AI editor): run this on this PC instead.' : 'Cloud rendering is not set up (no REMOTION_* settings in .env / .env.local).'); exit(2); }

const props = JSON.parse(fs.readFileSync(propsFile, 'utf8'));
const frames = (flag('frames') || '').split(',').filter((x) => x.trim() !== '').map(Number).filter((n) => Number.isFinite(n) && n >= 0);
const every = Number(flag('every')) || 0;
if (every) {
  const total = Number(flag('duration')) || Number(props.durationInFrames) || 0;
  if (!total) { console.error('Give --duration=<frames>: the props have no durationInFrames.'); process.exit(2); }
  for (let f = Number(flag('offset')) || 0; f < total; f += every) frames.push(f);
}
if (!frames.length) { console.error('No frames: give --every=N or --frames=a,b,c.'); process.exit(2); }

const t0 = Date.now();
let last = '';
try {
  const r = await renderStillsOnLambda({
    cfg, root: ROOT, comp, props, frames, outDir: path.resolve(outDir),
    prefix: flag('prefix') || 'frame_', format: args.includes('--png') ? 'png' : 'jpeg', scale: Number(flag('scale')) || 1,
    onProgress: (stage, frac) => {
      const line = `${stage.startsWith('Uploading') ? 'Uploading footage' : stage} ${Math.floor(frac * 10) * 10}%`;
      if (line !== last) { last = line; console.log(`[cloud] ${line}`); }
    },
  });
  console.log(`[cloud] wrote ${r.files.length} stills to ${path.resolve(outDir)} in ${Math.round((Date.now() - t0) / 1000)} s, cost $${r.cost}`);
  exit(0);
} catch (e) {
  console.error(`[cloud] stills failed: ${String(e?.message || e).slice(0, 300)}`);
  exit(1);
}
