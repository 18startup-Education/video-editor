// PreToolUse hook for the AI editor and the daily-stories jobs (passed with --settings by server.mjs).
// Every video and storyboard still renders on AWS Lambda: a command that renders on this PC (npx remotion
// render / still, remotion-cli.js render / still, tools/render.py --local) is refused, unless the cloud render failed or is
// not set up in the last 30 minutes (lambda-render-cli.mjs leaves .cloud-render-failed in the editing folder).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FAILED_MARK = path.join(ROOT, '.cloud-render-failed');
const LOCAL = /remotion(?:\.cmd)?["']?\s+(?:render|still)\b|remotion-cli\.js["']?\s+(?:render|still)\b|render\.py\b[^\n]*--local\b/i;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = '';
  process.stdin.on('data', (d) => (raw += d));
  process.stdin.on('end', () => {
    let cmd = '';
    try { cmd = String(JSON.parse(raw)?.tool_input?.command || ''); } catch {}
    if (!LOCAL.test(cmd)) process.exit(0);
    let failedAt = 0;
    try { failedAt = fs.statSync(FAILED_MARK).mtimeMs; } catch {}
    if (Date.now() - failedAt < 30 * 60 * 1000) process.exit(0); // the cloud just failed: local is the fallback
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: 'Renders and stills run on AWS Lambda, not on this PC. Video: node editor-bridge/lambda-render-cli.mjs <Composition> <props.json> <out.mp4> --crf=18 2>&1 | tee projects/<name>/work/render.log  (or python tools/render.py <name> without --local). Storyboard stills: node editor-bridge/lambda-still-cli.mjs <Composition> <props.json> <outDir> --every=60 --offset=2 --duration=<frames> [--frames=key,frames] [--scale=0.5] 2>&1 | tee projects/<name>/work/stills.log. A local render or still is allowed only after one of those exits 1 or 2; then tell the user the cloud failed.',
      },
    }));
    process.exit(0);
  });
}
