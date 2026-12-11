// Alumni Story reel (9:16, 1080x1920): ONE speaker talking to camera about an alumnus.
// - shots: jump cuts between framings of the one source (small eased punch-ins hide the editor's jump cuts).
// - boards: BLACKBOARD scenes (pitch black, thin white organic lines, orange only on the focal point) jump-cut in
//   over the top half while the speaker sits in the bottom half.
// - brolls: the user's clips / photos FULL FRAME on black with slightly rounded corners (muted).
// - captions: black box, white Lato 900, *keyword* in yellow, inside the Instagram safe zone. Logo top-right.
// Driven by projects/<name>/work/alumni.json (built by work/build_alumni.py).
import React from 'react';
import {fadeGain} from './fade';
import {SrcChain, SrcPart} from './srcparts';
import {El, Elements} from './elements';
import {Fx, FxWrap} from './effects';
import {Grade} from './grade';
import {GradeDefs, gradeCss, Vignette} from './look';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/Lato';
import {BBScene, Blackboard} from './wb/Blackboard';

const {fontFamily: LATO} = loadFont('normal', {weights: ['700', '900'], subsets: ['latin']});
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

type Frame = {s: number; cx: number; cy: number};
export type AShot = {start: number; end: number; kind: string; zoomTo?: number; fx?: Fx}; // fx: the Edit tab's look for this shot (no keyframes) // zoomTo: slow eased push-in over the shot
export type ABoard = {start: number; end: number; scene: BBScene; top?: number; dx?: number};
export type ABroll = {start: number; end: number; src: string; kind?: 'video' | 'photo'; fadeIn?: number; zoom?: number; scroll?: number;
  boxH?: number; boxTop?: number; fit?: 'cover' | 'contain'; bg?: string; trimBefore?: number;
  label?: {lines: {text: string; size: number; color?: string; weight?: number}[]; at?: number}}; // text on a dark fade at the bottom of the card (name + role)
export type ACaption = {start: number; end: number; text: string};
export type AlumniProps = {
  fps: number; durationInFrames: number; src: string; srcW: number; srcH: number;
  srcParts?: SrcPart[] | null; // the parts of the source that play (Video Editor cuts); none = all of it
  framings: Record<string, {full: Frame; split: Frame}>; shots: AShot[]; boards: ABoard[]; brolls: ABroll[]; captions: ACaption[];
  boardFraming?: string; seam?: number; boardScale?: number; boardTop?: number;
  margin?: number; radius?: number;
  logo?: {src: string; w: number; h: number; right: number; top: number; opacity?: number; start?: number; end?: number}; // start / end in seconds (default: the whole video)
  music?: {src: string; volume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null}; // fades in seconds
  voiceVolume?: number; voiceFadeIn?: number; voiceFadeOut?: number;
  voiceAfxFile?: string | null; // the source's sound with the voice effects baked in by the bridge
  elements?: El[]; // text, shapes, images, emoji, backgrounds added in the Video Editor
  sounds?: {src: string; start: number; end: number; from?: number; volume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null}[]; // second audio track (A2) // the speaker's sound (the source video), 1 = as recorded
  grade?: Grade; // the Color tab's grade on the speaker video (curves, wheels, LUT, hue…; neutral = 1)
  capBottom?: number; capBottomBoard?: number; capSize?: number; hl?: string; // capBottomBoard: caption position while a board is in (keeps it off the face)
};

const W = 1080, H = 1920;

const cover = (f: Frame, X0: number, Y0: number, win: [number, number, number, number], sw: number, sh: number): Frame => {
  const [x0, y0, x1, y1] = win;
  const s = Math.max(f.s, (x1 - x0) / sw, (y1 - y0) / sh);
  const cxMin = (X0 - x0) / s, cxMax = sw - (x1 - X0) / s;
  const cyMin = (Y0 - y0) / s, cyMax = sh - (y1 - Y0) / s;
  return {s, cx: Math.max(cxMin, Math.min(cxMax, f.cx)), cy: Math.max(cyMin, Math.min(cyMax, f.cy))};
};

const Caption: React.FC<{c: ACaption; t: number; size: number; hl: string; bottom: number}> = ({c, t, size, hl, bottom}) => {
  const f = (t - c.start) * 30;
  const sc = f < 4 ? 0.92 + 0.08 * EASE(clamp01(f / 4)) : 1;
  const parts = c.text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <div style={{position: 'absolute', left: 90, right: 90, bottom, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: '#000000', borderRadius: 18, padding: '10px 28px 14px', maxWidth: 900, textAlign: 'center',
        fontFamily: LATO, fontWeight: 900, fontSize: size, lineHeight: 1.18, color: '#FFFFFF', transform: `scale(${sc.toFixed(3)})`}}>
        {parts.map((p, i) => p.startsWith('*') ? <span key={i} style={{color: hl}}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>)}
      </div>
    </div>
  );
};

export const AlumniStory: React.FC<AlumniProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const seam = p.seam ?? 960;
  const board = p.boards.find((x) => t >= x.start && t < x.end);
  const shot = p.shots.find((x) => t >= x.start && t < x.end) ?? p.shots[p.shots.length - 1];
  const fr = p.framings[board && p.boardFraming ? p.boardFraming : shot.kind];
  let f: Frame;
  if (board) f = cover(fr.split, W / 2, (seam + H) / 2, [0, seam, W, H], p.srcW, p.srcH);
  else {
    const z = shot.zoomTo ? 1 + (shot.zoomTo - 1) * EASE(clamp01((t - shot.start) / Math.max(0.1, shot.end - shot.start))) : 1;
    f = cover({...fr.full, s: fr.full.s * z}, W / 2, H / 2, [0, 0, W, H], p.srcW, p.srcH);
  }
  const top = board ? seam : 0;
  const Y0 = board ? (seam + H) / 2 : H / 2;
  const bs = p.boardScale ?? 0.75;
  const m = p.margin ?? 32, r = p.radius ?? 28;
  const cap = p.captions.find((c) => t >= c.start && t < c.end);
  const gf = gradeCss(p.grade, 'as-grade');
  return (
    <AbsoluteFill style={{background: '#000000'}}>
      <div style={{position: 'absolute', left: 0, top, width: W, height: H - top, overflow: 'hidden'}}>
        <GradeDefs gr={p.grade} id="as-grade" />
        <FxWrap f={shot?.fx ? {...shot.fx, keys: null} : undefined}>
        <SrcChain parts={p.srcParts} fps={fps}>{(pt) => (
        <OffthreadVideo src={staticFile(pt.src ?? p.src)} trimBefore={pt.trimBefore} volume={(fr) => (p.voiceVolume ?? 1) * fadeGain((fr + pt.offset) / p.fps, p.durationInFrames / p.fps, p.voiceFadeIn, p.voiceFadeOut)} muted={!!p.voiceAfxFile && !pt.src} useWebAudioApi={(p.voiceVolume ?? 1) > 1} allowAmplificationDuringRender
          style={pt.src ? {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', filter: gf} : {position: 'absolute', maxWidth: 'none', width: p.srcW * f.s, height: p.srcH * f.s,
          left: W / 2 - f.cx * f.s, top: Y0 - top - f.cy * f.s, filter: gf}} />
        )}</SrcChain>
        </FxWrap>
        <Vignette gr={p.grade} />
      </div>
      {p.boards.map((x, i) => {
        if (t < x.start || t >= x.end) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: 0, width: W, height: seam, background: '#000000', overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: (W - 1440 * bs) / 2 + (x.dx ?? 0), top: x.top ?? p.boardTop ?? 120, width: 1440, height: 960,
              transform: `scale(${bs})`, transformOrigin: 'top left'}}>
              <Blackboard scene={x.scene} t={t} />
            </div>
          </div>
        );
      })}
      {p.brolls.map((b, i) => {
        // frame-exact window (same rounding for visibility and the video Sequence: a mismatch left a 1-frame black box)
        const f0 = Math.round(b.start * fps), f1 = Math.round(b.end * fps);
        if (frame < f0 || frame >= f1) return null;
        const fi = b.fadeIn ?? 8, ff = frame - f0;
        const o = fi > 0 ? EASE(clamp01(ff / fi)) : 1;
        const u = clamp01((t - b.start) / (b.end - b.start));
        const bw = W - 2 * m, bh = b.boxH ?? H - 2 * m;
        const z = 1 + (b.zoom ?? 0) * EASE(u);
        return (
          <AbsoluteFill key={'b' + i} style={{background: '#000000', opacity: o, justifyContent: b.boxTop !== undefined ? 'flex-start' : 'center', alignItems: 'center'}}>
            <div style={{width: bw, height: bh, borderRadius: r, overflow: 'hidden', position: 'relative', background: b.bg ?? '#000000', marginTop: b.boxTop ?? 0}}>
              {b.kind === 'photo'
                ? <Img src={staticFile(b.src)} style={{position: 'absolute', left: 0, top: b.scroll ? -b.scroll * EASE(u) : 0, width: bw,
                    height: b.scroll ? 'auto' : bh, objectFit: b.fit ?? 'cover', transform: `scale(${z.toFixed(4)})`}} />
                : <Sequence from={f0} durationInFrames={f1 - f0} layout="none">
                    <OffthreadVideo src={staticFile(b.src)} muted trimBefore={Math.round((b.trimBefore ?? 0) * fps)}
                      style={{width: bw, height: bh, objectFit: 'cover', transform: `scale(${z.toFixed(4)})`, filter: gf}} />
                  </Sequence>}
              {b.label && (() => {
                const lk = EASE(clamp01((t - (b.label.at ?? b.start + 0.25)) / 0.4));
                return (
                  <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '160px 48px 40px', textAlign: 'left',
                    background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.78) 70%)'}}>
                    {b.label.lines.map((l, j) => (
                      <div key={j} style={{fontFamily: LATO, fontWeight: l.weight ?? 900, fontSize: l.size, lineHeight: 1.15, color: l.color ?? '#FFFFFF',
                        opacity: clamp01(lk * 1.6 - j * 0.4), transform: `translateY(${((1 - clamp01(lk * 1.6 - j * 0.4)) * 16).toFixed(1)}px)`}}>{l.text}</div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </AbsoluteFill>
        );
      })}
      {p.logo && t >= (p.logo.start ?? 0) && t < (p.logo.end ?? Infinity) && <div style={{position: 'absolute', right: p.logo.right, top: p.logo.top, opacity: p.logo.opacity ?? 1}}>
        <Img src={staticFile(p.logo.src)} style={{width: p.logo.w, height: p.logo.h, display: 'block'}} />
      </div>}
      {p.voiceAfxFile && <SrcChain parts={p.srcParts} fps={fps}>{(pt) => (pt.src ? null : <Audio src={staticFile(p.voiceAfxFile!)} trimBefore={pt.trimBefore} volume={(f) => (p.voiceVolume ?? 1) * fadeGain((f + pt.offset) / p.fps, p.durationInFrames / p.fps, p.voiceFadeIn, p.voiceFadeOut)} useWebAudioApi={(p.voiceVolume ?? 1) > 1} allowAmplificationDuringRender />)}</SrcChain>}
      <Elements items={p.elements} />
      {(p.sounds ?? []).map((x, i) => (
        <Sequence key={'snd' + i} from={Math.round(x.start * p.fps)} durationInFrames={Math.max(1, Math.round((x.end - x.start) * p.fps))}>
          <Audio src={staticFile(x.afxFile || x.src)} startFrom={Math.round((x.from ?? 0) * p.fps)} volume={(f) => (x.volume ?? 1) * fadeGain(f / p.fps, x.end - x.start, x.fadeIn, x.fadeOut)} />
        </Sequence>
      ))}
      {p.music && <Audio src={staticFile(p.music.afxFile || p.music.src)} volume={(f) => (p.music!.volume ?? 1) * fadeGain(f / p.fps, p.durationInFrames / p.fps, p.music!.fadeIn, p.music!.fadeOut)} useWebAudioApi={(p.music.volume ?? 1) > 1} allowAmplificationDuringRender />}
      {cap && <Caption c={cap} t={t} size={p.capSize ?? 64} hl={p.hl ?? '#FFE066'} bottom={board && p.capBottomBoard !== undefined ? p.capBottomBoard : (p.capBottom ?? 490)} />}
    </AbsoluteFill>
  );
};
