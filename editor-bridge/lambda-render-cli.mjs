// Render one composition on Remotion Lambda (AWS) from the command line, the same way the
// editor's Export does (lambda-render.mjs): the footage the props name is uploaded to S3 once,
// Lambda renders, the MP4 comes back to <out>.
//
//   node editor-bridge/lambda-render-cli.mjs <Composition> <props.json> <out.mp4> [--scale=1 --crf=18 ...]
//   node editor-bridge/lambda-render-cli.mjs --check      is cloud rendering set up? (exit 0 = yes)
//
// Exit codes: 0 rendered in the cloud; 1 the cloud render failed (render on this PC instead);
// 2 cloud rendering is not set up (no REMOTION_* settings in .env / .env.local), or bad arguments.
// Used by tools/render.py (preview / final). Flags are the Remotion CLI's: --scale, --crf,
// --codec, --x264-preset, --jpeg-quality, --video-bitrate, --every-nth-frame, --image-format.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRemotionEnv, lambdaConfig, computeLocal, lambdaSupports, renderOnLambda } from './lambda-render.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
loadRemotionEnv(ROOT);
const cfg = lambdaConfig();
const args = process.argv.slice(2);
// Leave .cloud-render-failed in the editing folder when the cloud can't render (exit 1 or 2), so render-guard.mjs
// lets the AI editor fall back to this PC; a cloud success removes it.
const FAILED_MARK = new URL('../.cloud-render-failed', import.meta.url);
const realExit = process.exit.bind(process);
process.exit = (code) => {
  try { if (code === 1 || code === 2) fs.writeFileSync(FAILED_MARK, new Date().toISOString()); else if (code === 0 && !args.includes('--check')) fs.rmSync(FAILED_MARK, { force: true }); } catch {}
  return realExit(code);
};

if (args[0] === '--check') {
  if (!cfg) { console.log(computeLocal() ? 'Cloud rendering: OFF (Local is switched on in the AI editor)' : 'Cloud rendering: OFF (no REMOTION_* settings in .env / .env.local)'); process.exit(2); }
  console.log(`Cloud rendering: ON (${cfg.region}, ${cfg.functionName})`);
  process.exit(0);
}

const pos = args.filter((a) => !a.startsWith('--'));
const extra = args.filter((a) => a.startsWith('--'));
const [comp, propsFile, out] = pos;
if (!comp || !propsFile || !out) {
  console.error('Usage: node editor-bridge/lambda-render-cli.mjs <Composition> <props.json> <out.mp4> [--scale=1 --crf=18 ...]');
  process.exit(2);
}
if (!cfg) { console.error(computeLocal() ? 'Lambda is switched off (Local in the AI editor): run this on this PC instead.' : 'Cloud rendering is not set up (no REMOTION_* settings in .env / .env.local).'); process.exit(2); }
if (!lambdaSupports(extra)) { console.error('Image sequences render on this PC only.'); process.exit(2); }

const props = JSON.parse(fs.readFileSync(propsFile, 'utf8'));
const target = path.resolve(out);
const t0 = Date.now();
let last = '';
try {
  const r = await renderOnLambda({
    cfg, root: ROOT, comp, props, extra, target,
    onProgress: (stage, frac) => {
      const line = `${stage.startsWith('Uploading') ? 'Uploading footage' : stage} ${Math.floor(frac * 10) * 10}%`;
      if (line !== last) { last = line; console.log(`[cloud] ${line}`); }
    },
    stopped: () => false,
  });
  const mb = (fs.statSync(target).size / 1e6).toFixed(1);
  console.log(`[cloud] wrote ${target} (${mb} MB) in ${Math.round((Date.now() - t0) / 1000)} s${r.costs ? `, cost ${r.costs}` : ''}`);
  process.exit(0);
} catch (e) {
  console.error(`[cloud] render failed: ${String(e?.message || e).slice(0, 300)}`);
  process.exit(1);
}
