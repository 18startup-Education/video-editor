import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig, Easing, interpolate, spring} from 'remotion';
import {staticFile} from './media';
import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';
import {Look} from './story/Puppet';
import {PuppetScene, PuppetSceneView} from './story/Scenes';

// Story animation (story-animation skill): illustrated shots generated from the story bible, cut on the
// beat, each with a slow camera move, optional collage stickers (torn photo, polaroid, cut-out) that pop,
// fall or drift in, and small lyric / narration captions at the bottom. Times are in seconds.
const {fontFamily: POPPINS} = loadPoppins('normal', {weights: ['500', '600'], subsets: ['latin', 'devanagari']});

type Cam = {s?: number; x?: number; y?: number}; // scale, offset as a fraction of the frame
export type Layer = {
  src: string;
  x: number; y: number; w: number; // centre and width, fractions of the frame
  rot?: number; at?: number; out?: number; // seconds from the shot start
  frame?: 'none' | 'torn' | 'polaroid';
  enter?: 'pop' | 'fall' | 'rise' | 'slide-left' | 'slide-right' | 'fade';
  drift?: {x?: number; y?: number; rot?: number}; // slow movement over the shot (fractions / degrees)
  wobble?: boolean; // a gentle sway, for stickers that "float"
  flip?: boolean;
};
export type Shot = {
  id?: string; start: number; end: number;
  src?: string; // the shot's image, or an animated clip (.mp4/.webm/.mov)
  scene?: PuppetScene; // OR a scene drawn and animated in code (story/Scenes.tsx + story/Puppet.tsx)
  volume?: number; // a clip's own sound (default 1)
  from?: Cam; to?: Cam; // camera move; default a slow push-in
  enter?: 'cut' | 'fade' | 'flash' | 'whip';
  layers?: Layer[];
};
export type Caption = {start: number; end: number; text: string};
export type StoryProps = {
  format: '16:9' | '9:16'; fps: number; durationInFrames: number;
  audio?: {src: string; volume?: number; from?: number} | null;
  sfx?: {src: string; at: number; volume?: number}[];
  cast?: Look[]; // puppet characters, defined once for the whole video
  shots: Shot[]; captions: Caption[];
  captionStyle?: {size?: number; bottom?: number; color?: string};
  fadeIn?: number; fadeOut?: number;
};

const ease = Easing.bezier(0.33, 0, 0.2, 1);
const pub = (p: string) => (/^(https?:|data:)/.test(p) ? p : staticFile(p));

// Irregular torn-paper edge: the same jagged polygon every render (seeded), in % of the box.
const tornPath = (seed: number) => {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pts: string[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${rnd() * 2.2}%`);
  for (let i = 0; i <= n; i++) pts.push(`${100 - rnd() * 1.6}% ${(i / n) * 100}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - rnd() * 2.2}%`);
  for (let i = n; i >= 0; i--) pts.push(`${rnd() * 1.6}% ${(i / n) * 100}%`);
  return `polygon(${pts.join(',')})`;
};

const LayerView: React.FC<{l: Layer; t: number; dur: number; i: number}> = ({l, t, dur, i}) => {
  const {width, height, fps} = useVideoConfig();
  const at = l.at ?? 0.15;
  if (t < at || (l.out != null && t > l.out + 0.25)) return null;
  const k = spring({frame: Math.round((t - at) * fps), fps, config: {damping: 13, stiffness: 170, mass: 0.7}});
  const outK = l.out != null ? interpolate(t, [l.out, l.out + 0.25], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const life = Math.max(0.001, dur - at);
  const p = Math.min(1, (t - at) / life);
  let dx = (l.drift?.x ?? 0) * p, dy = (l.drift?.y ?? 0) * p, rot = (l.rot ?? 0) + (l.drift?.rot ?? 0) * p, sc = 1, op = 1;
  const enter = l.enter ?? 'pop';
  if (enter === 'pop') { sc = 0.4 + 0.6 * k; op = Math.min(1, k * 2); }
  if (enter === 'fall') { dy += (k - 1) * 0.6; rot += (1 - k) * -12; }
  if (enter === 'rise') { dy += (1 - k) * 0.6; }
  if (enter === 'slide-left') { dx += (1 - k) * 0.7; }
  if (enter === 'slide-right') { dx -= (1 - k) * 0.7; }
  if (enter === 'fade') { op = Math.min(1, (t - at) / 0.3); }
  if (l.wobble) rot += Math.sin((t + i) * 2.4) * 2.2;
  const w = l.w * width;
  const frame = l.frame ?? 'none';
  const img = <Img src={pub(l.src)} style={{width: '100%', display: 'block', transform: l.flip ? 'scaleX(-1)' : undefined}} />;
  const box: React.CSSProperties = {
    position: 'absolute', left: (l.x + dx) * width - w / 2, top: (l.y + dy) * height, width: w,
    transform: `translateY(-50%) rotate(${rot}deg) scale(${sc})`, opacity: op * outK,
    filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.35))',
  };
  if (frame === 'torn') return <div style={box}><div style={{background: '#FBF8F1', padding: w * 0.025, clipPath: tornPath(i + 3)}}>{img}</div></div>;
  if (frame === 'polaroid') return <div style={box}><div style={{background: '#FDFDFB', padding: `${w * 0.045}px ${w * 0.045}px ${w * 0.16}px`}}>{img}</div></div>;
  return <div style={box}>{img}</div>;
};

const ShotView: React.FC<{s: Shot; cast: Look[]}> = ({s, cast}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const dur = Math.max(0.05, s.end - s.start);
  const p = ease(Math.min(1, t / dur));
  const a = {s: 1.0, x: 0, y: 0, ...(s.from || {})};
  const b = {s: 1.08, x: 0, y: 0, ...(s.to || {})};
  const sc = a.s + (b.s - a.s) * p, x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p;
  const enter = s.enter ?? 'cut';
  const fadeK = enter === 'fade' ? Math.min(1, t / 0.35) : 1;
  const whip = enter === 'whip' ? (1 - Math.min(1, t / 0.18)) : 0;
  const flash = enter === 'flash' ? Math.max(0, 1 - t / 0.22) : 0;
  return (
    <AbsoluteFill style={{opacity: fadeK, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${(x + whip * 0.12) * width}px, ${y * height}px) scale(${sc * (1 + whip * 0.3)})`, filter: whip ? `blur(${whip * 18}px)` : undefined}}>
        {s.scene ? <PuppetSceneView sc={s.scene} cast={cast} t={t} W={width} H={height} /> : !s.src ? null : /\.(mp4|webm|mov)$/i.test(s.src) ? <OffthreadVideo src={pub(s.src)} volume={s.volume ?? 1} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <Img src={pub(s.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
      </AbsoluteFill>
      {(s.layers || []).map((l, i) => <LayerView key={i} l={l} t={t} dur={dur} i={i} />)}
      {flash > 0 && <AbsoluteFill style={{background: '#FFF8E7', opacity: flash}} />}
    </AbsoluteFill>
  );
};

const Captions: React.FC<{caps: Caption[]; style?: StoryProps['captionStyle']}> = ({caps, style}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const c = caps.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const k = Math.min(1, (t - c.start) / 0.15) * Math.min(1, (c.end - t) / 0.12);
  const size = (style?.size ?? 0.0165) * Math.max(width, height);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: (style?.bottom ?? 0.035) * height}}>
      <div style={{fontFamily: POPPINS, fontWeight: 500, fontSize: size, color: style?.color ?? '#FFFFFF', opacity: k,
        textShadow: '0 1px 3px rgba(0,0,0,0.85), 0 0 10px rgba(0,0,0,0.45)', textAlign: 'center', maxWidth: '80%', letterSpacing: 0.2}}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};

export const Story: React.FC<StoryProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const fi = (props.fadeIn ?? 0.4) * fps, fo = (props.fadeOut ?? 0.8) * fps;
  const master = Math.min(fi ? frame / fi : 1, fo ? (durationInFrames - frame) / fo : 1, 1);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{opacity: Math.max(0, master)}}>
        {props.shots.map((s, i) => (
          <Sequence key={i} from={Math.round(s.start * fps)} durationInFrames={Math.max(1, Math.round((s.end - s.start) * fps))}>
            <ShotView s={s} cast={props.cast || []} />
          </Sequence>
        ))}
        <Captions caps={props.captions || []} style={props.captionStyle} />
      </AbsoluteFill>
      {props.audio?.src && <Audio src={pub(props.audio.src)} volume={props.audio.volume ?? 1} startFrom={Math.round((props.audio.from ?? 0) * fps)} />}
      {(props.sfx || []).map((x, i) => (
        <Sequence key={`sfx${i}`} from={Math.round(x.at * fps)}><Audio src={pub(x.src)} volume={x.volume ?? 0.6} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
