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
    await renderStill({serveUrl, composition, inputProps, frame: f, output: out, imageFormat: 'jpeg', jpegQuality: 85});
    process.stdout.write(`frame ${f} -> ${path.basename(out)}\n`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
