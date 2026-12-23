// Testimonial reel (9:16, 1080x1920): two people standing, podcast-style camera.
// - shots: hard cuts between framings of the one source ('both' two-shot, 'a' / 'b' single close-ups).
// - panels: a white whiteboard / B-roll panel slides down over the top half while the video slides into the
//   bottom half (and reframes the current speaker there); both slide back when the panel ends.
// - captions: black box, white Lato 900, *keyword* in yellow; kept inside the Instagram safe zone.
// Driven by projects/<name>/work/testimonial.json (built by work/build_testimonial.py).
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
import {Whiteboard, WhiteboardProps} from './Whiteboard';

const {fontFamily: LATO} = loadFont('normal', {weights: ['700', '900'], subsets: ['latin']});
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export type Frame = {s: number; cx: number; cy: number}; // scale + source point that sits at the window centre
export type TShot = {start: number; end: number; kind: string; full?: Frame; split?: Frame; pan?: number; fx?: Fx}; // fx: the Edit tab's look for this shot // pan = seconds of horizontal slide (with motion blur) from the previous shot; omitted = jump cut
export type TPanel = {start: number; end: number; inDur?: number; outDur?: number; scene: WhiteboardProps; top?: number; dx?: number; full?: boolean; scale?: number}; // full = whiteboard covers the whole frame (speaker hidden, voice continues); scale = canvas scale for this panel // top/dx: per-panel placement (centre the drawn content)
export type TCaption = {start: number; end: number; text: string};
// Drawing in a white circle over the speaker (no whiteboard panel): circle centre x/y and radius r in frame px; the
// scene's 1440 x 960 canvas is scaled by `scale` and its point (cx, cy) sits at the circle centre. Pops in over popIn s.
export type TCircle = {start: number; end: number; x: number; y: number; r: number; scale?: number; cx?: number; cy?: number; popIn?: number; popOut?: number; scene: WhiteboardProps; img?: string}; // img: the user's picture filling the circle instead of the drawing // popOut: seconds it shrinks away at the end (0 = hard off)
export type TBroll = {start: number; end: number; src: string; fadeIn?: number; fadeOut?: number; trimBefore?: number; kind?: 'video' | 'photo'}; // trimBefore: seconds into the file // full-frame, muted; fades in frames (0 = hard cut)
export type TestimonialProps = {
  fps: number; durationInFrames: number; src: string; srcW: number; srcH: number;
  srcParts?: SrcPart[] | null; // the parts of the source that play (Video Editor cuts); none = all of it
  framings: Record<string, {full: Frame; split: Frame}>;
  shots: TShot[]; panels: TPanel[]; captions: TCaption[]; brolls?: TBroll[]; circles?: TCircle[];
  music?: {src: string; volume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null}; // fades in seconds
  grade?: Grade; // the Color tab's grade on the speakers' video
  gradeParts?: {start: number; end: number; grade: Grade}[]; // a different grade on part of the output timeline (e.g. one clip graded in the Video Editor); outside them `grade` applies
  voiceVolume?: number; voiceFadeIn?: number; voiceFadeOut?: number;
  voiceAfxFile?: string | null; // the source's sound with the voice effects baked in by the bridge
  elements?: El[]; // text, shapes, images, emoji, backgrounds added in the Video Editor
  sounds?: {src: string; start: number; end: number; from?: number; volume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null}[]; // second audio track (A2) // the speakers' sound (the source video), 1 = as recorded
  logo?: {src: string; w: number; h: number; right: number; top: number; opacity?: number; start?: number; end?: number}; // brand bug; opacity 0..1 (default 1); start / end in seconds (default: the whole video)
  blur?: number; // motion-blur strength (stdDev per px/frame of horizontal speed)
  panelFraming?: string; // framing used in the bottom half while a panel is in (e.g. 'both'); default = the current shot's
  seam?: number; // y of the split line (default 960)
  boardTop?: number; boardScale?: number; // whiteboard canvas (1440 x 960 units) placement inside the panel
  capBottom?: number; // caption box bottom edge, px from the frame bottom (Instagram: keep >= 420)
  capSize?: number; hl?: string;
  capBottomPanel?: number; // caption bottom while a whiteboard panel is in (keeps it off the face in the bottom half)
  capBg?: string; capColor?: string; // caption box / text colour (default black box, white text; Ads: white box, black text)
};

const W = 1080, H = 1920;

const panelK = (p: TPanel | undefined, t: number) => {
  if (!p) return 0;
  const i = p.inDur ?? 0.6, o = p.outDur ?? 0.6; // 0 = jump cut in / out
  const a = i > 0 ? EASE(clamp01((t - p.start) / i)) : (t >= p.start ? 1 : 0);
  const b = o > 0 ? EASE(clamp01((p.end - t) / o)) : (t < p.end ? 1 : 0);
  return Math.min(a, b);
};

// Keep the window [x0,x1]x[y0,y1] fully covered by the scaled source.
const cover = (f: Frame, X0: number, Y0: number, win: [number, number, number, number], sw: number, sh: number): Frame => {
  const [x0, y0, x1, y1] = win;
  const s = Math.max(f.s, (x1 - x0) / sw, (y1 - y0) / sh);
  const cxMin = X0 - x0 > 0 ? (X0 - x0) / s : 0, cxMax = sw - (x1 - X0) / s;
  const cyMin = (Y0 - y0) / s, cyMax = sh - (y1 - Y0) / s;
  return {s, cx: Math.max(cxMin, Math.min(cxMax, f.cx)), cy: Math.max(cyMin, Math.min(cyMax, f.cy))};
};

const Caption: React.FC<{c: TCaption; t: number; size: number; hl: string; bottom: number; bg?: string; color?: string}> = ({c, t, size, hl, bottom, bg = '#000000', color = '#FFFFFF'}) => {
  const f = (t - c.start) * 30;
  const sc = f < 4 ? 0.92 + 0.08 * EASE(clamp01(f / 4)) : 1;
  const parts = c.text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <div style={{position: 'absolute', left: 90, right: 90, bottom, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: bg, borderRadius: 18, padding: '10px 28px 14px', maxWidth: 900, textAlign: 'center',
        fontFamily: LATO, fontWeight: 900, fontSize: size, lineHeight: 1.18, color, transform: `scale(${sc.toFixed(3)})`}}>
        {parts.map((p, i) => p.startsWith('*') ? <span key={i} style={{color: hl}}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>)}
      </div>
    </div>
  );
};

export const Testimonial: React.FC<TestimonialProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const seam = p.seam ?? 960;
  const panel = p.panels.find((x) => t >= x.start && t < x.end);
  const k = panelK(panel, t);
  const fullAt = (tt: number): Frame => {
    const i = Math.max(0, p.shots.findIndex((x) => tt >= x.start && tt < x.end));
    const sh = p.shots[i] ?? p.shots[p.shots.length - 1];
    const cur = cover(sh.full ?? p.framings[sh.kind].full, W / 2, H / 2, [0, 0, W, H], p.srcW, p.srcH);
    if (!sh.pan || i === 0) return cur;
    const u = clamp01((tt - sh.start) / sh.pan);
    if (u >= 1) return cur;
    const pv = p.shots[i - 1];
    const prev = cover(pv.full ?? p.framings[pv.kind].full, W / 2, H / 2, [0, 0, W, H], p.srcW, p.srcH);
    const e = EASE(u);
    return {s: prev.s + (cur.s - prev.s) * e, cx: prev.cx + (cur.cx - prev.cx) * e, cy: prev.cy + (cur.cy - prev.cy) * e};
  };
  const shot = p.shots.find((x) => t >= x.start && t < x.end) ?? p.shots[p.shots.length - 1];
  const full = fullAt(t);
  const f0 = fullAt(t - 1 / fps);
  const speed = shot.pan && t - shot.start < shot.pan + 1 / fps ? Math.abs(full.cx * full.s - f0.cx * f0.s) : 0; // output px per frame
  const blurX = Math.min(40, speed * (p.blur ?? 0.3));
  const split = cover(p.panelFraming ? p.framings[p.panelFraming].split : (shot.split ?? p.framings[shot.kind].split), W / 2, (seam + H) / 2, [0, seam, W, H], p.srcW, p.srcH);
  const s = full.s + (split.s - full.s) * k;
  const cx = full.cx + (split.cx - full.cx) * k;
  const cy = full.cy + (split.cy - full.cy) * k;
  const Y0 = H / 2 + ((seam + H) / 2 - H / 2) * k;
  const top = seam * k;
  const bs = p.boardScale ?? 0.75;
  const cap = p.captions.find((c) => t >= c.start && t < c.end);
  const gr = p.gradeParts?.find((g) => t >= g.start && t < g.end)?.grade ?? p.grade;
  return (
    <AbsoluteFill style={{background: '#FFFFFF'}}>
      {/* video window: whole frame, shrinking to the bottom half while a panel is in */}
      <div style={{position: 'absolute', left: 0, top, width: W, height: H - top, overflow: 'hidden'}}>
        <svg width="0" height="0" style={{position: 'absolute'}}><filter id="tm-mblur" x="-5%" y="0%" width="110%" height="100%"><feGaussianBlur stdDeviation={`${blurX.toFixed(2)} 0`} /></filter></svg>
        <GradeDefs gr={gr} id="tm-grade" />
        <FxWrap f={shot?.fx ? {...shot.fx, keys: null} : undefined}>
        <SrcChain parts={p.srcParts} fps={fps}>{(pt) => (
        <OffthreadVideo src={staticFile(pt.src ?? p.src)} trimBefore={pt.trimBefore} volume={(f) => (p.voiceVolume ?? 1) * fadeGain((f + pt.offset) / p.fps, p.durationInFrames / p.fps, p.voiceFadeIn, p.voiceFadeOut)} muted={!!p.voiceAfxFile && !pt.src} useWebAudioApi={(p.voiceVolume ?? 1) > 1} allowAmplificationDuringRender
          style={pt.src ? {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', filter: gradeCss(gr, 'tm-grade') || undefined} : {position: 'absolute', maxWidth: 'none', width: p.srcW * s, height: p.srcH * s,
          left: W / 2 - cx * s, top: Y0 - top - cy * s, filter: [blurX > 0.3 ? 'url(#tm-mblur)' : '', gradeCss(gr, 'tm-grade') ?? ''].filter(Boolean).join(' ') || undefined}} />
        )}</SrcChain>
        </FxWrap>
        <Vignette gr={gr} />
      </div>
      {/* panel slides down from the top */}
      {p.panels.map((x, i) => {
        const pk = panelK(x, t);
        if (t < x.start - 0.05 || t > x.end + 0.05 || pk <= 0) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: -(x.full ? H : seam) * (1 - pk), width: W, height: x.full ? H : seam, background: '#FFFFFF', overflow: 'hidden',
            boxShadow: '0 10px 36px rgba(0,0,0,0.22)'}}>
            <div style={{position: 'absolute', left: (W - 1440 * (x.scale ?? bs)) / 2 + (x.dx ?? 0), top: x.top ?? p.boardTop ?? 230, width: 1440, height: 960, transform: `scale(${x.scale ?? bs})`, transformOrigin: 'top left'}}>
              <Sequence from={Math.round(x.start * fps)} durationInFrames={Math.max(1, Math.round((x.end - x.start) * fps))} layout="none">
                <Whiteboard x={{...x.scene, start: x.start, end: x.end, noPip: true, fadeIn: 0, fadeOut: 0}} dur={Math.round((x.end - x.start) * fps)} />
              </Sequence>
            </div>
          </div>
        );
      })}
      {(p.brolls ?? []).map((b, i) => {
        // B-roll is premounted 1 s early (loaded + seeked while hidden) so the player never shows the speaker for a
        // frame when it starts; when another B-roll takes over at its end, it stays 3 frames longer underneath that one.
        const handoff = (p.brolls ?? []).some((n, j) => j > i && Math.abs(n.start - b.end) < 1.5 / fps);
        const end = b.end + (handoff ? 3 / fps : 0);
        const fi = b.fadeIn ?? 8, fo = handoff ? 0 : (b.fadeOut ?? 8), f = (t - b.start) * fps, g = (b.end - t) * fps;
        const o = t < b.start || t >= end ? 0 : Math.min(fi > 0 ? EASE(clamp01(f / fi)) : 1, fo > 0 ? EASE(clamp01(g / fo)) : 1);
        return (
          <Sequence key={'b' + i} from={Math.round(b.start * fps)} durationInFrames={Math.max(1, Math.round((end - b.start) * fps))} premountFor={fps}>
            <AbsoluteFill style={{opacity: o}}>{b.kind === 'photo' || /\.(png|jpe?g|webp|gif|svg)$/i.test(b.src)
              ? <Img src={staticFile(b.src)} style={{width: W, height: H, objectFit: 'cover'}} />
              : <OffthreadVideo src={staticFile(b.src)} muted trimBefore={Math.round((b.trimBefore ?? 0) * fps)} style={{width: W, height: H, objectFit: 'cover'}} />}</AbsoluteFill>
          </Sequence>
        );
      })}
      {(p.circles ?? []).map((c, i) => {
        if (t < c.start || t >= c.end) return null;
        const pop = c.popIn ?? 0.25, u = pop > 0 ? clamp01((t - c.start) / pop) : 1;
        const po = c.popOut ?? 0, v = po > 0 ? clamp01((c.end - t) / po) : 1;
        const sc = (0.6 + 0.4 * EASE(u)) * (po > 0 ? 0.6 + 0.4 * EASE(v) : 1), cs = c.scale ?? 1;
        return (
          <div key={'c' + i} style={{position: 'absolute', left: c.x - c.r, top: c.y - c.r, width: 2 * c.r, height: 2 * c.r, borderRadius: '50%', overflow: 'hidden',
            background: '#FFFFFF', border: '8px solid #171717', boxSizing: 'border-box', boxShadow: '0 10px 30px rgba(0,0,0,0.25)', transform: `scale(${sc.toFixed(3)})`, opacity: Math.min(1, u * 3, po > 0 ? v * 2 : 1)}}>
            {c.img ? <Img src={staticFile(c.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /> :
            <div style={{position: 'absolute', left: c.r - (c.cx ?? 720) * cs, top: c.r - (c.cy ?? 480) * cs, width: 1440, height: 960, transform: `scale(${cs})`, transformOrigin: 'top left'}}>
              <Sequence from={Math.round(c.start * fps)} durationInFrames={Math.max(1, Math.round((c.end - c.start) * fps))} layout="none">
                <Whiteboard x={{...c.scene, start: c.start, end: c.end, noPip: true, fadeIn: 0, fadeOut: 0}} dur={Math.round((c.end - c.start) * fps)} />
              </Sequence>
            </div>}
          </div>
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
      {cap && <Caption c={cap} t={t} size={p.capSize ?? 60} hl={p.hl ?? '#FFE066'} bottom={panel && !panel.full && p.capBottomPanel ? p.capBottomPanel + seam * (1 - k) /* rides in with a sliding board */ : (p.capBottom ?? 450)} bg={p.capBg} color={p.capColor} />}
    </AbsoluteFill>
  );
};
