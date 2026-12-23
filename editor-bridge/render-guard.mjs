// PreToolUse hook for the AI editor and the daily-stories jobs (passed with --settings by server.mjs).
// Every video and storyboard still renders on AWS Lambda: a command that renders on this PC (npx remotion
// render / still, remotion-cli.js render / still, tools/render.py --local) is refused, unless the cloud render failed or is
// not set up in the last 30 minutes (lambda-render-cli.mjs leaves .cloud-render-failed in the editing folder).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FAILED_MARK = path.join(ROOT, '.cloud-render-failed');
// Speech to text runs online (ElevenLabs Scribe, tools/transcribe.py) when ELEVENLABS_API_KEY is set: Whisper on
// the graphics card and the CPU word-timing scripts (torchaudio CTC) are refused, unless Scribe failed in the last
// 30 minutes (transcribe.py leaves .speech-online-failed in the editing folder).
export const SPEECH_FAILED_MARK = path.join(ROOT, '.speech-online-failed');
const LOCAL_SPEECH = /whisper-cli|whisper-cuda|ggml-[\w.-]+\.bin|\b(?:align_ctc|ctc_windows|seg_check|show_whisper|win_stt)\.py\b|torchaudio|wav2vec2|transcribe\.py\b[^\n]*--engine[ =]whisper/i;
function elevenKeySet() {
  if (process.env.ELEVENLABS_API_KEY) return true;
  for (const name of ['.env.local', '.env']) {
    try { if (/^\s*ELEVENLABS_API_KEY\s*=\s*\S/m.test(fs.readFileSync(path.join(ROOT, name), 'utf8'))) return true; } catch {}
  }
  return false;
}
const recent = (file) => { try { return Date.now() - fs.statSync(file).mtimeMs < 30 * 60 * 1000; } catch { return false; } };
// The cut source (kept pieces of a clip, back to back) is built on Lambda by tools/cut_source.py: a hand-written
// ffmpeg trim/concat + libx264 encode (in the command, or in the .py script it runs) is refused.
const CUT_ENCODE = (t) => /libx26[45]/i.test(t) && /\bconcat=n=|\b(?:a?trim)=/i.test(t) && !/cut_source/i.test(t);
function cutEncodeIn(cmd, cwd) {
  if (CUT_ENCODE(cmd)) return true;
  for (const m of cmd.matchAll(/(?:^|[\s"'])([^\s"']+\.py)\b/g)) {
    try { if (CUT_ENCODE(fs.readFileSync(path.resolve(cwd || ROOT, m[1]), 'utf8'))) return true; } catch {}
  }
  return false;
}
// Local switched on in the AI editor panel (.compute-local): renders, stills and the cut source run on this PC.
const LOCAL_MODE = () => fs.existsSync(path.join(ROOT, '.compute-local'));
const LOCAL = /remotion(?:\.cmd)?["']?\s+(?:render|still)\b|remotion-cli\.js["']?\s+(?:render|still)\b|render\.py\b[^\n]*--local\b/i;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let raw = '';
  process.stdin.on('data', (d) => (raw += d));
  process.stdin.on('end', () => {
    let cmd = '', cwd = '';
    try { const j = JSON.parse(raw); cmd = String(j?.tool_input?.command || ''); cwd = String(j?.cwd || ''); } catch {}
    if (cutEncodeIn(cmd, cwd) && !recent(FAILED_MARK) && !LOCAL_MODE()) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: 'The cut source is built on AWS Lambda, not with ffmpeg + libx264 on this PC. In make_source.py replace the ffmpeg trim/concat/encode with: import sys; sys.path.insert(0, r"D:/Editing/tools"); from cut_source import build; build("sdr.mp4", segs, "source_30cfr.mp4", fps=FPS)  (segs = [{"from": s, "to": s}, ...] frame-snapped seconds; keep writing cut.json and words_out.json as before). Or from the shell: python tools/cut_source.py <src.mp4> <cut.json> <out.mp4>. It falls back to the graphics card by itself if the cloud fails.',
        },
      }));
      process.exit(0);
    }
    if (LOCAL_SPEECH.test(cmd) && elevenKeySet() && !recent(SPEECH_FAILED_MARK)) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: 'Speech to text and word times run online on ElevenLabs Scribe, not on this PC (no Whisper on the graphics card, no CTC / torchaudio on the CPU). Use: python tools/transcribe.py <file> --out <dir> [--start S --end E]  -> <dir>/words.json with word start/end times (about 2 s). Re-listen to a join with --start/--end around it. Use those word times for captions and cut checks. Only if transcribe.py itself fails (it then leaves .speech-online-failed) may the local tools run; then tell the user.',
        },
      }));
      process.exit(0);
    }
    if (!LOCAL.test(cmd) || LOCAL_MODE()) process.exit(0);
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
