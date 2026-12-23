// Build a cut source on AWS Lambda instead of this PC: the kept pieces of <src.mp4> (cut.json
// segments, seconds) back to back, frame-accurate, video + sound -> <out.mp4>. The clip is uploaded
// to S3 once (skipped when it is already there), Lambda renders composition CutSource, the MP4 comes back.
//
//   node editor-bridge/cut-source-cli.mjs <src.mp4> <cut.json> <out.mp4> [--crf=14]
//
// Exit codes as lambda-render-cli.mjs: 0 built in the cloud; 1 the cloud failed; 2 not set up / bad arguments.
// Called by tools/cut_source.py, which falls back to the graphics card (NVENC) on 1 or 2.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadRemotionEnv, lambdaConfig, computeLocal, renderOnLambda } from './lambda-render.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
loadRemotionEnv(ROOT);
const cfg = lambdaConfig();
const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const crf = Number((args.find((a) => a.startsWith('--crf=')) || '--crf=14').split('=')[1]);
const [srcArg, cutArg, outArg] = pos;
if (!srcArg || !cutArg || !outArg) {
  console.error('Usage: node editor-bridge/cut-source-cli.mjs <src.mp4> <cut.json> <out.mp4> [--crf=14]');
  process.exit(2);
}
if (!cfg) { console.error(computeLocal() ? 'Lambda is switched off (Local in the AI editor): run this on this PC instead.' : 'Cloud rendering is not set up (no REMOTION_* settings in .env / .env.local).'); process.exit(2); }

const src = path.resolve(srcArg);
const rel = path.relative(ROOT, src).replace(/\\/g, '/');
if (rel.startsWith('..') || !/^(projects|assets)\//.test(rel)) {
  console.error(`The clip must be inside projects/ or assets/ of the editing folder: ${src}`);
  process.exit(2);
}
const cut = JSON.parse(fs.readFileSync(cutArg, 'utf8'));
const segments = (Array.isArray(cut) ? cut : cut.segments).map((s) => ({ from: Number(s.from), to: Number(s.to) }));
const fps = Number(cut.fps) || 30;
let [width, height] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src])
  .toString().trim().split(',').map(Number);
// Phone clips stored landscape with a rotation flag (e.g. -90) play portrait: swap so the cut is not pillarboxed.
const rot = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream_side_data=rotation', '-of', 'csv=p=0', src])
  .toString().trim().split(/[\s,]+/).filter(Boolean)[0] || 0);
if (Math.abs(rot) % 180 === 90) [width, height] = [height, width];
const frames = segments.reduce((n, s) => n + Math.max(1, Math.round(s.to * fps) - Math.round(s.from * fps)), 0);
const props = { src: rel, fps, width, height, segments, durationInFrames: frames };

const target = path.resolve(outArg);
const t0 = Date.now();
let last = '';
try {
  const r = await renderOnLambda({
    cfg, root: ROOT, comp: 'CutSource', props, extra: [`--crf=${crf}`], target,
    onProgress: (stage, frac) => {
      const line = `${stage.startsWith('Uploading') ? 'Uploading the clip' : stage} ${Math.floor(frac * 10) * 10}%`;
      if (line !== last) { last = line; console.log(`[cloud] ${line}`); }
    },
    stopped: () => false,
  });
  const got = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', target]).toString().trim());
  if (got !== frames) { console.error(`[cloud] the cut has ${got} frames, expected ${frames}`); process.exit(1); }
  const mb = (fs.statSync(target).size / 1e6).toFixed(1);
  console.log(`[cloud] wrote ${target} (${mb} MB, ${segments.length} pieces, ${frames} frames) in ${Math.round((Date.now() - t0) / 1000)} s${r?.costs ? `, cost ${r.costs}` : ''}`);
  process.exit(0);
} catch (e) {
  console.error(`[cloud] the cut source failed: ${e?.message || e}`);
  process.exit(1);
}
