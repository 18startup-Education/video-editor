// Renders one still per timestamp from the "Edit" composition, bundling once.
// node storyboard.js <props.json> <outDir> <everySeconds> [t1,t2,... seconds instead of a fixed step]
const path = require('path');
const fs = require('fs');
const {bundle} = require('@remotion/bundler');
const {renderStill, selectComposition} = require('@remotion/renderer');

(async () => {
  const [propsPath, outDir, every, times] = process.argv.slice(2);
  const inputProps = JSON.parse(fs.readFileSync(propsPath, 'utf-8').replace(/^﻿/, ''));
  const serveUrl = await bundle({entryPoint: path.join(__dirname, 'src', 'index.ts'), publicDir: path.join(__dirname, '..', 'public')});
  const composition = await selectComposition({serveUrl, id: process.env.COMP || 'Edit', inputProps});
  fs.mkdirSync(outDir, {recursive: true});
  const step = Math.round(Number(every) * composition.fps);
  const frames = times
    ? times.split(',').map((s) => Math.round(Number(s) * composition.fps))
    : Array.from({length: Math.ceil(composition.durationInFrames / step)}, (_, k) => k * step);
  let i = 0;
  for (const f of frames) {
    const out = path.join(outDir, `f_${String(i++).padStart(3, '0')}.jpg`);
    // Google font fetches sometimes time out (30 s default): longer timeout + up to 3 retries per still.
    for (let attempt = 1; ; attempt++) {
      try { await renderStill({serveUrl, composition, inputProps, frame: f, output: out, imageFormat: 'jpeg', jpegQuality: 85, timeoutInMilliseconds: 120000}); break; }
      catch (e) { if (attempt >= 3) throw e; process.stdout.write(`frame ${f} failed (${String(e.message).slice(0, 80)}), retry ${attempt}\n`); }
    }
    process.stdout.write(`frame ${f} -> ${path.basename(out)}\n`);
    // renderStill copies the whole source video into %TEMP%/remotion-*assets* per still and never deletes it:
    // long storyboards (225 stills x 1 GB) filled C:. Remove the copies after every still.
    const tmp = require('os').tmpdir();
    for (const d of fs.readdirSync(tmp)) if (d.startsWith('remotion-') && d.includes('assets')) {
      try { fs.rmSync(path.join(tmp, d), {recursive: true, force: true}); } catch (e) { /* still in use: removed on a later pass or by clean_remotion_temp() */ }
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
