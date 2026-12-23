import React from 'react';
import {AbsoluteFill, Audio, Img, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont as loadLato} from '@remotion/google-fonts/Lato';
import {Person, Laptop, Phone, Rocket, Tick, Bulb, SpeechDots, HeartBubble, Ink} from './wb/Illustrations';

// Platform explainer: VO over a plain white board. Each scene shows one product screenshot in a hand-drawn
// frame (a camera eases in on the part being explained) and doodle highlights draw on over the items named.
// Driven by projects/<name>/work/edit.json (composition "Guide"). Times are seconds on the VO timeline.
const {fontFamily: LATO} = loadLato('normal', {weights: ['400', '700', '900'], subsets: ['latin']});
const FONT = `${LATO}, sans-serif`;
const GREEN = '#1FA24A'; // only for the "done / unlocked" ticks (user asked for green)
const K = {orange: '#F37335', yellow: '#FFF392', black: '#171717', grey: '#494949', white: '#FFFFFF'};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const IO = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const prog = (t: number, at: number, d: number) => IO(clamp01((t - at) / d));

type Rect = {x: number; y: number; w: number; h: number};
// A doodle highlight. Coordinates: image px on a shot scene, canvas px on a board scene.
export type Mark = Rect & {
  type: 'box' | 'circle' | 'underline' | 'arrow' | 'click' | 'tick' | 'unlock'; // tick = green check in a white disc; unlock = white pill with a green check + "Unlocked"
  at: number; out?: number; color?: 'orange' | 'black';
  note?: {text: string; x: number; y: number; size?: number; at?: number; hl?: string; arrow?: boolean; canvas?: boolean}; // x,y = note's left/top in the same space (canvas px when canvas)
};
export type Cam = Rect & {at: number; dur?: number}; // focus rect (image px) the camera eases to at `at`
export type Line = {text: string; x: number; y: number; at: number; size?: number; weight?: number; hl?: string; hlColor?: 'yellow' | 'orange'; color?: string; align?: 'left' | 'center'};
export type Art = {kind: 'person' | 'laptop' | 'phone' | 'rocket' | 'tick' | 'bulb' | 'dots' | 'heart' | 'mail' | 'lock' | 'badge'; x: number; y: number; s?: number; at: number;
  pose?: 'talk' | 'confused' | 'idle'; shirt?: 'orange' | 'yellow'; flip?: boolean; label?: string};
export type Pic = Rect & {src: string; at: number; rot?: number; frame?: boolean; fit?: 'cover' | 'contain'};
type TitleT = {text: string; at: number; hl?: string; step?: number; instant?: boolean}; // instant = already written (same title as the scene before)
type Base = {start: number; end: number; fadeIn?: number; titles?: TitleT[]};
export type Scene = Base & (
  | {kind: 'shot'; img: {src: string; w: number; h: number}; area?: Rect; cams?: Cam[]; marks: Mark[]}
  | {kind: 'board'; lines: Line[]; art: Art[]; pics?: Pic[]; marks?: Mark[]}
);
export type GuideProps = {
  fps: number; durationInFrames: number; audio: string; voiceVolume?: number;
  music?: {src: string; volume?: number; duckVolume?: number; fadeIn?: number; fadeOut?: number} | null;
  logo: string; scenes: Scene[]; captions: {start: number; end: number; text: string}[];
};
export const guideDuration = (p: GuideProps) => p.durationInFrames;

const AREA: Rect = {x: 110, y: 150, w: 1700, h: 760}; // screenshot area: below the title strip, above the captions

const SketchFilter: React.FC = () => (
  <svg width="0" height="0" style={{position: 'absolute'}}>
    <filter id="wb-sketch" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
      <feDisplacementMap in="SourceGraphic" scale="3.2" />
    </filter>
  </svg>
);
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;

// ---- text that writes on (clip reveal + pen tip), optional highlighter swash behind one phrase ----
const writeDur = (s: string) => Math.min(1.0, 0.15 + s.length * 0.03);
const Write: React.FC<{l: Line; t: number}> = ({l, t}) => {
  if (t < l.at) return null;
  const p = OUT(clamp01((t - l.at) / writeDur(l.text)));
  const size = l.size ?? 60;
  const hl = l.hl && l.text.includes(l.hl) ? l.hl : null;
  const parts = hl ? l.text.split(hl) : [l.text];
  const swP = OUT(clamp01((t - l.at - writeDur(l.text) * 0.6) / 0.4));
  return (
    <div style={{position: 'absolute', left: l.x, top: l.y, transform: l.align === 'center' ? 'translateX(-50%)' : undefined}}>
      <div style={{position: 'relative', fontFamily: FONT, fontSize: size, fontWeight: l.weight ?? 700, color: l.color ?? K.black, whiteSpace: 'pre', lineHeight: 1.2}}>
        <div style={{clipPath: `inset(-25% ${((1 - p) * 100).toFixed(2)}% -25% -6%)`}}>
          {hl ? (
            <>
              {parts[0]}
              <span style={{position: 'relative', display: 'inline-block'}}>
                <span style={{position: 'absolute', left: -8, right: -10, top: '28%', bottom: '0%', background: l.hlColor === 'orange' ? K.orange : K.yellow, borderRadius: '12px 20px 16px 10px', transform: `rotate(-0.8deg) scaleX(${swP.toFixed(3)})`, transformOrigin: 'left center', opacity: l.hlColor === 'orange' ? 0.75 : 1}} />
                <span style={{position: 'relative'}}>{hl}</span>
              </span>
              {parts.slice(1).join(hl)}
            </>
          ) : l.text}
        </div>
        {p > 0.02 && p < 0.98 && <div style={{position: 'absolute', top: '12%', bottom: '12%', left: `${(p * 100).toFixed(2)}%`, width: 3, borderRadius: 2, background: K.black, opacity: 0.5}} />}
      </div>
    </div>
  );
};

// Handwritten-style label on a soft-yellow tag with a marker border: pops in, then the words write on.
const NoteTag: React.FC<{text: string; x: number; y: number; size: number; at: number; t: number}> = ({text, x, y, size, at, t}) => {
  if (t < at) return null;
  const e = OUT(clamp01((t - at) / 0.25));
  const p = OUT(clamp01((t - at - 0.1) / writeDur(text)));
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `scale(${(0.85 + 0.15 * e).toFixed(3)}) rotate(-1.2deg)`, transformOrigin: 'left center', opacity: e,
      background: K.yellow, border: `3.5px solid ${K.black}`, borderRadius: '16px 12px 18px 10px', padding: '6px 18px 8px', boxShadow: '0 6px 18px rgba(0,0,0,0.12)'}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color: K.black, whiteSpace: 'pre', lineHeight: 1.15, clipPath: `inset(-20% ${((1 - p) * 100).toFixed(2)}% -20% -4%)`}}>{text}</div>
    </div>
  );
};

// ---- doodle highlight, drawn in `space` (image px) then mapped to the canvas with scale S and offset ox/oy ----
type Map = {S: number; ox: number; oy: number};
const toCanvas = (m: Map, x: number, y: number) => [m.ox + x * m.S, m.oy + y * m.S] as const;
const MarkView: React.FC<{k: Mark; t: number; map: Map; fps: number}> = ({k, t, map, fps}) => {
  if (t < k.at) return null;
  const o = k.out !== undefined ? 1 - IO(clamp01((t - k.out) / 0.3)) : 1;
  if (o <= 0) return null;
  const ink = k.color === 'black' ? K.black : K.orange;
  const [x, y] = toCanvas(map, k.x, k.y);
  const w = k.w * map.S, h = k.h * map.S;
  const pad = 8;
  let shape: React.ReactNode = null;
  if (k.type === 'box') {
    const p = prog(t, k.at, 0.55);
    shape = <path d={rr(x - pad, y - pad, w + 2 * pad, h + 2 * pad, 14)} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#wb-sketch)" />;
  } else if (k.type === 'circle') {
    const p = prog(t, k.at, 0.6);
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2 + 22, ry = h / 2 + 18;
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const th = (-100 + (i / 60) * 400) * Math.PI / 180;
      const g = 1 + 0.07 * (i / 60);
      pts.push(`${(cx + Math.cos(th) * rx * g).toFixed(1)},${(cy + Math.sin(th) * ry * g).toFixed(1)}`);
    }
    shape = <path d={'M' + pts.join(' L')} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#wb-sketch)" />;
  } else if (k.type === 'underline') {
    const p = prog(t, k.at, 0.45);
    const yy = y + h + 8;
    const d = `M${x - 6},${yy} C${x + w * 0.3},${yy + 7} ${x + w * 0.65},${yy - 5} ${x + w + 8},${yy + 3}`;
    shape = <path d={d} fill="none" stroke={ink} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#wb-sketch)" />;
  } else if (k.type === 'arrow') {
    const p = prog(t, k.at, 0.5);
    const x2 = x + w, y2 = y + h;
    const mx = (x + x2) / 2 - (y2 - y) * 0.18, my = (y + y2) / 2 + (x2 - x) * 0.18;
    const ang = Math.atan2(y2 - my, x2 - mx);
    const hd = (a: number) => `${(x2 - Math.cos(ang + a) * 26).toFixed(1)},${(y2 - Math.sin(ang + a) * 26).toFixed(1)}`;
    const hp = clamp01((t - k.at - 0.45) / 0.15);
    shape = <g filter="url(#wb-sketch)">
      <path d={`M${x},${y} Q${mx},${my} ${x2},${y2}`} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
      {hp > 0 && <path d={`M${hd(0.5)} L${x2},${y2} L${hd(-0.5)}`} fill="none" stroke={ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={hp} />}
    </g>;
  } else if (k.type === 'click') {
    // cursor taps the spot, two ripples spread from it
    const cx = x + w / 2, cy = y + h / 2;
    const e = OUT(clamp01((t - k.at) / 0.4));
    const px = cx + 70 * (1 - e), py = cy + 60 * (1 - e);
    const tap = t - k.at - 0.4;
    const press = tap > 0 && tap < 0.18 ? 0.88 : 1;
    shape = <g>
      {[0, 0.25].map((d, i) => {
        const r = clamp01((tap - d) / 0.7);
        return tap - d > 0 && r < 1 ? <circle key={i} cx={cx} cy={cy} r={14 + r * 60} fill="none" stroke={K.orange} strokeWidth={6 * (1 - r) + 1} opacity={1 - r} /> : null;
      })}
      <g transform={`translate(${px},${py}) scale(${press})`}>
        <path d="M0,0 L0,46 L12,35 L21,55 L30,51 L21,32 L37,32 Z" fill={K.white} stroke={K.black} strokeWidth={4} strokeLinejoin="round" />
      </g>
    </g>;
  }
  if (k.type === 'tick') {
    // green check in a white disc, drawn over the item's own icon
    const cx = x + w / 2, cy = y + h / 2, r = Math.max(w, h) / 2 + 4;
    const e = OUT(clamp01((t - k.at) / 0.2));
    const p = prog(t, k.at + 0.1, 0.3);
    shape = <g>
      <circle cx={cx} cy={cy} r={r * e} fill={K.white} stroke={GREEN} strokeWidth={4} />
      <path d={`M${cx - r * 0.5},${cy + r * 0.02} L${cx - r * 0.12},${cy + r * 0.42} L${cx + r * 0.55},${cy - r * 0.45}`} fill="none" stroke={GREEN} strokeWidth={Math.max(5, r * 0.28)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </g>;
  }
  // handwritten note beside the mark (canvas-space text, fixed size)
  let note: React.ReactNode = null;
  let arrow: React.ReactNode = null;
  if (k.note) {
    const at = k.note.at ?? k.at + 0.35;
    const [nx, ny] = k.note.canvas ? [k.note.x, k.note.y] : toCanvas(map, k.note.x, k.note.y);
    const size = k.note.size ?? 40;
    note = <NoteTag text={k.note.text} x={nx} y={ny} size={size} at={at} t={t} />;
    if (k.note.arrow) {
      // from the tag's edge facing the mark to the mark's edge facing the tag
      const tw = k.note.text.length * size * 0.56 + 40, th = size * 1.15 + 18;
      const ncx = nx + tw / 2, ncy = ny + th / 2, mcx = x + w / 2, mcy = y + h / 2;
      const edge = (cx: number, cy: number, hw: number, hh: number, dx: number, dy: number) => {
        const k2 = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : 1e9);
        return [cx + dx * k2, cy + dy * k2] as const;
      };
      const [sx, sy] = edge(ncx, ncy, tw / 2 + 8, th / 2 + 8, mcx - ncx, mcy - ncy);
      const [tx, ty] = edge(mcx, mcy, w / 2 + pad + 10, h / 2 + pad + 10, ncx - mcx, ncy - mcy);
      const p = prog(t, at + 0.3, 0.4);
      const ang = Math.atan2(ty - sy, tx - sx);
      const hd = (a: number) => `${(tx - Math.cos(ang + a) * 20).toFixed(1)},${(ty - Math.sin(ang + a) * 20).toFixed(1)}`;
      arrow = <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080"><g filter="url(#wb-sketch)">
        <path d={`M${sx},${sy} Q${(sx + tx) / 2 + (ty - sy) * 0.15},${(sy + ty) / 2 - (tx - sx) * 0.15} ${tx},${ty}`} fill="none" stroke={K.black} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        {p > 0.95 && <path d={`M${hd(0.55)} L${tx},${ty} L${hd(-0.55)}`} fill="none" stroke={K.black} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      </g></svg>;
    }
  }
  void fps;
  if (k.type === 'unlock') {
    const e = OUT(clamp01((t - k.at) / 0.3));
    const p = prog(t, k.at + 0.2, 0.35);
    const hh = Math.max(h, 40);
    return (
      <div style={{position: 'absolute', inset: 0, opacity: o}}>
        <div style={{position: 'absolute', left: x - 4, top: y + h / 2 - hh / 2 - 4, width: w + 8, height: hh + 8, borderRadius: (hh + 8) / 2, background: '#E9F8EE', border: `3.5px solid ${GREEN}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, opacity: e, transform: `scale(${(0.85 + 0.15 * e).toFixed(3)})`, boxShadow: '0 6px 18px rgba(0,0,0,0.12)'}}>
          <svg width={hh * 0.75} height={hh * 0.75} viewBox="0 0 40 40"><path d="M7,21 L16,30 L34,10" fill="none" stroke={GREEN} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} /></svg>
          <span style={{fontFamily: FONT, fontWeight: 900, fontSize: hh * 0.62, color: GREEN}}>Unlocked</span>
        </div>
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">{shape}</svg>
      {arrow}
      {note}
    </div>
  );
};

// ---- small doodles drawn here (mail, open padlock, numbered badge) + library art ----
const ArtView: React.FC<{a: Art; t: number}> = ({a, t}) => {
  const p = {x: a.x, y: a.y, s: a.s ?? 1, at: a.at, t};
  switch (a.kind) {
    case 'person': return <Person {...p} pose={a.pose ?? 'idle'} shirt={a.shirt ?? 'orange'} flip={a.flip} />;
    case 'laptop': return <Laptop {...p} screen="lines" />;
    case 'phone': return <Phone {...p} />;
    case 'rocket': return <Rocket {...p} />;
    case 'tick': return <Tick {...p} />;
    case 'bulb': return <Bulb {...p} />;
    case 'dots': return <SpeechDots {...p} />;
    case 'heart': return <HeartBubble {...p} />;
    case 'mail': return <g transform={`translate(${a.x},${a.y}) scale(${a.s ?? 1})`}>
      <Ink t={t} at={a.at} fill={K.white} d="M10,20 H190 Q200,20 200,30 V130 Q200,140 190,140 H10 Q0,140 0,130 V30 Q0,20 10,20 Z" />
      <Ink t={t} at={a.at + 0.3} d="M4,28 L100,92 L196,28" />
      <Ink t={t} at={a.at + 0.5} fill={K.orange} w={4} d="M168,0 C186,0 196,12 196,26 C196,40 186,52 168,52 C150,52 140,40 140,26 C140,12 150,0 168,0 Z" />
    </g>;
    case 'lock': return <g transform={`translate(${a.x},${a.y}) scale(${a.s ?? 1})`}>
      {/* open shackle swings up after the body is drawn */}
      <g transform={`rotate(${(-28 * OUT(clamp01((t - a.at - 0.7) / 0.5))).toFixed(2)} 150 80)`}>
        <Ink t={t} at={a.at + 0.3} w={9} d="M50,92 V56 C50,22 76,4 100,4 C124,4 150,22 150,56 V80" />
      </g>
      <Ink t={t} at={a.at} fill={K.yellow} d="M20,90 H180 Q194,90 194,104 V206 Q194,220 180,220 H20 Q6,220 6,206 V104 Q6,90 20,90 Z" />
      <Ink t={t} at={a.at + 0.4} fill={K.black} w={4} d="M100,130 C112,130 118,138 118,148 C118,156 112,162 106,164 L110,188 H90 L94,164 C88,162 82,156 82,148 C82,138 88,130 100,130 Z" />
    </g>;
    case 'badge': {
      const k = OUT(clamp01((t - a.at) / 0.3));
      if (t < a.at) return null;
      const r = 34 * (a.s ?? 1);
      return <g transform={`translate(${a.x},${a.y}) scale(${k})`}>
        <circle r={r} fill={K.orange} stroke={K.black} strokeWidth={4} filter="url(#wb-sketch)" />
        <text y={r * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={r * 1.05} fill={K.white}>{a.label}</text>
      </g>;
    }
  }
  return null;
};

// ---- the camera: eased move between focus rects, clamped so the frame never shows empty space ----
const camAt = (cams: Cam[] | undefined, img: {w: number; h: number}, t: number): Rect => {
  const full: Rect = {x: 0, y: 0, w: img.w, h: img.h};
  if (!cams || !cams.length) return full;
  let cur = full;
  for (const c of cams) {
    if (t < c.at) break;
    const e = IO(clamp01((t - c.at) / (c.dur ?? 0.9)));
    cur = {x: cur.x + (c.x - cur.x) * e, y: cur.y + (c.y - cur.y) * e, w: cur.w + (c.w - cur.w) * e, h: cur.h + (c.h - cur.h) * e};
  }
  return cur;
};

const ShotView: React.FC<{s: Extract<Scene, {kind: 'shot'}>; t: number; fps: number}> = ({s, t, fps}) => {
  const A0 = s.area ?? AREA;
  const base = Math.min(A0.w / s.img.w, A0.h / s.img.h);
  const A: Rect = {w: s.img.w * base, h: s.img.h * base, x: A0.x + (A0.w - s.img.w * base) / 2, y: A0.y + (A0.h - s.img.h * base) / 2};
  const f = camAt(s.cams, s.img, t);
  const z = Math.max(1, Math.min(s.img.w / f.w, s.img.h / f.h));
  const S = base * z;
  let ox = A.x + A.w / 2 - (f.x + f.w / 2) * S;
  let oy = A.y + A.h / 2 - (f.y + f.h / 2) * S;
  ox = Math.min(A.x, Math.max(A.x + A.w - s.img.w * S, ox));
  oy = Math.min(A.y, Math.max(A.y + A.h - s.img.h * S, oy));
  const inP = OUT(clamp01((t - s.start) / 0.6));
  const frameP = prog(t, s.start, 0.6);
  const pad = 14;
  return (
    <>
      <div style={{position: 'absolute', left: A.x, top: A.y, width: A.w, height: A.h, overflow: 'hidden', borderRadius: 14, background: '#F4F4F4',
        boxShadow: '0 10px 34px rgba(0,0,0,0.10)', opacity: inP, transform: `scale(${(0.975 + 0.025 * inP).toFixed(4)})`}}>
        <Img src={staticFile(s.img.src)} style={{position: 'absolute', left: ox - A.x, top: oy - A.y, width: s.img.w * S, height: s.img.h * S}} />
      </div>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
        <path d={rr(A.x - pad, A.y - pad, A.w + 2 * pad, A.h + 2 * pad, 24)} fill="none" stroke={K.black} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - frameP} filter="url(#wb-sketch)" />
      </svg>
      <div style={{position: 'absolute', left: A.x, top: A.y, width: A.w, height: A.h, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: -A.x, top: -A.y, width: 1920, height: 1080}}>
          {s.marks.filter((k) => !k.note).map((k, i) => <MarkView key={i} k={k} t={t} map={{S, ox, oy}} fps={fps} />)}
        </div>
      </div>
      {/* marks with notes are not clipped, so a note may sit outside the screenshot */}
      {s.marks.filter((k) => k.note).map((k, i) => <MarkView key={'n' + i} k={k} t={t} map={{S, ox, oy}} fps={fps} />)}
    </>
  );
};

const BoardView: React.FC<{s: Extract<Scene, {kind: 'board'}>; t: number; fps: number}> = ({s, t, fps}) => (
  <>
    {(s.pics ?? []).map((p, i) => {
      if (t < p.at) return null;
      const e = OUT(clamp01((t - p.at) / 0.5));
      const fp = prog(t, p.at, 0.6);
      return (
        <React.Fragment key={i}>
          <div style={{position: 'absolute', left: p.x, top: p.y, width: p.w, height: p.h, overflow: 'hidden', borderRadius: p.frame === false ? 0 : 12, opacity: e, transform: `rotate(${p.rot ?? 0}deg) scale(${(0.96 + 0.04 * e).toFixed(4)})`, boxShadow: p.frame === false ? undefined : '0 8px 26px rgba(0,0,0,0.10)'}}>
            <Img src={staticFile(p.src)} style={{width: '100%', height: '100%', objectFit: p.fit ?? 'cover', objectPosition: 'top'}} />
          </div>
          {p.frame !== false && <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', transform: `rotate(${p.rot ?? 0}deg)`, transformOrigin: `${p.x + p.w / 2}px ${p.y + p.h / 2}px`}} width="1920" height="1080">
            <path d={rr(p.x - 12, p.y - 12, p.w + 24, p.h + 24, 20)} fill="none" stroke={K.black} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - fp} filter="url(#wb-sketch)" />
          </svg>}
        </React.Fragment>
      );
    })}
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
      {s.art.map((a, i) => <ArtView key={i} a={a} t={t} />)}
    </svg>
    {s.lines.map((l, i) => <Write key={i} l={l} t={t} />)}
    {(s.marks ?? []).map((k, i) => <MarkView key={i} k={k} t={t} map={{S: 1, ox: 0, oy: 0}} fps={fps} />)}
  </>
);

const Title: React.FC<{tt: TitleT; t: number}> = ({tt, t}) => (
  <>
    {tt.step !== undefined && (
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
        <ArtView a={{kind: 'badge', x: 150, y: 82, at: tt.instant ? tt.at - 5 : tt.at, label: String(tt.step)}} t={t} />
      </svg>
    )}
    <Write l={{text: tt.text, x: tt.step !== undefined ? 205 : 110, y: 48, at: tt.instant ? tt.at - 5 : tt.at + (tt.step !== undefined ? 0.15 : 0), size: 50, hl: tt.hl, weight: 900}} t={t} />
  </>
);

export const Guide: React.FC<GuideProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const scenes = [...p.scenes].sort((a, b) => a.start - b.start).filter((s) => t >= s.start && t < s.end);
  const speaking = p.captions.some((c) => t >= c.start - 0.2 && t < c.end + 0.2);
  const m = p.music;
  const fade = m ? Math.min(1, m.fadeIn ? t / m.fadeIn : 1, m.fadeOut ? (total - t) / m.fadeOut : 1) : 0;
  const musicVol = m ? (speaking ? m.duckVolume ?? 0.05 : m.volume ?? 0.12) * Math.max(0, fade) : 0;
  const cap = p.captions.find((c) => t >= c.start && t < c.end);
  return (
    <AbsoluteFill style={{background: K.white, fontFamily: FONT}}>
      <SketchFilter />
      {scenes.map((s, i) => {
        const fi = s.fadeIn ?? 0.4;
        const o = fi > 0 ? IO(clamp01((t - s.start) / fi)) : 1;
        return (
          <AbsoluteFill key={s.start + '-' + i} style={{background: K.white, opacity: o}}>
            {s.kind === 'shot' ? <ShotView s={s} t={t} fps={fps} /> : <BoardView s={s} t={t} fps={fps} />}
            {(() => { const cur = (s.titles ?? []).filter((x) => t >= x.at).pop(); return cur ? <Title key={cur.text} tt={cur} t={t} /> : null; })()}
          </AbsoluteFill>
        );
      })}
      <Img src={staticFile(p.logo)} style={{position: 'absolute', right: 110, top: 46, height: 58}} />
      {cap && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 40, display: 'flex', justifyContent: 'center'}}>
          <div style={{fontSize: 40, fontWeight: 900, color: K.white, background: '#000', padding: '9px 18px', borderRadius: 8, textAlign: 'center', maxWidth: 1500}}>{cap.text}</div>
        </div>
      )}
      <Audio src={staticFile(p.audio)} volume={p.voiceVolume ?? 1} />
      {m && <Audio src={staticFile(m.src)} volume={musicVol} loop />}
    </AbsoluteFill>
  );
};
