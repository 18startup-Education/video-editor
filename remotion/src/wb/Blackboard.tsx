// Blackboard style for Alumni Stories (user's prompt, 2026-11-27):
// pitch-black #000000 background, clean thin white lines #FFFFFF, orange #F37335 ONLY on the focal point;
// thin, consistent, slightly organic lines (subtle hand-drawn wobble), simple geometric objects, lots of empty space,
// slender characters with minimal faces; smooth looping idle motion (breathing, sway, pulse) + crisp actions on the words.
// Canvas 1440 x 960. Every element has `at` (seconds on the video timeline) and draws on from there.
import React from 'react';
import {Easing} from 'remotion';
import {staticFile} from '../media';
import {loadFont} from '@remotion/google-fonts/Lato';

const {fontFamily: LATO} = loadFont('normal', {weights: ['700', '900'], subsets: ['latin']});
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.2, 0.8, 0.3, 1);
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export const WHITE = '#FFFFFF', ORANGE = '#F37335';
const col = (c?: string) => (c === 'orange' ? ORANGE : c && c.startsWith('#') ? c : WHITE);
const SW = 4; // line width in canvas units (~3 px on screen at boardScale 0.75)

type P = [number, number];
export type Pose = 'stand' | 'look' | 'tap' | 'sad' | 'cheer' | 'walk' | 'point';
export type BBEl =
  | {type: 'text'; text: string; x: number; y: number; size?: number; color?: string; at: number; align?: 'center' | 'left'; weight?: number}
  | {type: 'person'; x: number; y: number; s?: number; at: number; pose?: Pose; poseAt?: number; from?: Pose; hood?: boolean; flip?: boolean; walkTo?: number; walkDur?: number}
  | {type: 'pedestal'; x: number; y: number; s?: number; at: number; glowAt?: number; tapAt?: number}
  | {type: 'clock'; x: number; y: number; s?: number; at: number; color?: string; spin?: boolean}
  | {type: 'arrow'; from: P; to: P; at: number; color?: string; bend?: number; dur?: number}
  | {type: 'cross'; x: number; y: number; s?: number; at: number; color?: string}
  | {type: 'xgrid'; x: number; y: number; cols: number; rows: number; gap: number; at: number; dur: number; s?: number; color?: string}
  | {type: 'path'; d: string; at: number; dur?: number; color?: string; dash?: string; width?: number}
  | {type: 'coin'; x: number; y: number; s?: number; at: number; color?: string}
  | {type: 'image'; src: string; x: number; y: number; w: number; h: number; at: number}; // e.g. a white version of a company logo, x = centre
export type BBScene = {els: BBEl[]};

// one hand-drawn stroke that draws on from `at` over `dur`
const S: React.FC<{d: string; t: number; at: number; dur?: number; c?: string; w?: number; fill?: string; dash?: string}> = ({d, t, at, dur = 0.6, c = WHITE, w = SW, fill, dash}) => {
  const k = OUT(c01((t - at) / dur));
  if (k <= 0) return null;
  return (
    <>
      {fill && <path d={d} fill={fill} stroke="none" opacity={c01((t - at - dur * 0.8) / 0.25)} />}
      <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1}
        strokeDasharray={dash ? undefined : '1 1'} strokeDashoffset={dash ? undefined : 1 - k} style={dash ? {strokeDasharray: dash, opacity: k} : undefined} />
    </>
  );
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const POSES: Record<Pose, {front: number; back: number; head: number; elbowF?: number}> = {
  stand: {front: 6, back: -5, head: 0},
  look: {front: 4, back: -8, head: 10},
  tap: {front: 62, back: -6, head: 12},
  point: {front: 80, back: -6, head: 0},
  sad: {front: 2, back: -2, head: 18},
  cheer: {front: 150, back: -150, head: -10},
  walk: {front: 14, back: -14, head: 2},
};

// slender MALE character (user 2026-11-27: the hooded version read as female) - short hair, square jaw, short beard, broad shoulders. Local coords: feet at (0,0), ~600 units tall, faces right.
const Person: React.FC<{e: Extract<BBEl, {type: 'person'}>; t: number}> = ({e, t}) => {
  const s = e.s ?? 1, at = e.at;
  const pa = POSES[e.from ?? 'stand'], pb = POSES[e.pose ?? 'stand'];
  const k = e.poseAt !== undefined ? EASE(c01((t - e.poseAt) / 0.45)) : 1;
  const P = {front: lerp(pa.front, pb.front, k), back: lerp(pa.back, pb.back, k), head: lerp(pa.head, pb.head, k)};
  const walking = e.walkTo !== undefined && t >= (e.poseAt ?? at) && t < (e.poseAt ?? at) + (e.walkDur ?? 1.5);
  const wk = e.walkTo !== undefined ? EASE(c01((t - (e.poseAt ?? at)) / (e.walkDur ?? 1.5))) : 0;
  const x = e.walkTo !== undefined ? lerp(e.x, e.walkTo, wk) : e.x;
  const breath = Math.sin(t * 2.1) ; // looping idle
  const sway = Math.sin(t * 1.3) * 0.6 + (walking ? Math.sin(t * 9) * 1.2 : 0);
  const swing = walking ? Math.sin(t * 9) * 16 : 0;
  const bob = breath * 2 + (walking ? Math.abs(Math.sin(t * 9)) * -5 : 0);
  const sy = 1 + breath * 0.006;
  const arm = (ang: number, sx: number, sy0: number, a0: number) => (
    <g transform={`translate(${sx} ${sy0}) rotate(${-ang})`}>
      <S t={t} at={a0} d="M -7 0 L -6 168 Q 0 180 6 168 L 7 0" />
      <S t={t} at={a0 + 0.2} d="M -9 172 Q 0 192 9 172 Q 0 162 -9 172 Z" dur={0.3} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${e.y + bob}) scale(${(e.flip ? -1 : 1) * s} ${s}) rotate(${sway})`}>
      {/* legs + feet */}
      <g transform={`rotate(${swing * 0.6} 0 -250)`}><S t={t} at={at} d="M -24 -250 L -25 -6 L -10 -6 L -8 -250" /><S t={t} at={at + 0.25} d="M -28 0 Q -27 -14 -8 -10 L 0 0 Z" dur={0.3} fill={WHITE} /></g>
      <g transform={`rotate(${-swing * 0.6} 0 -250)`}><S t={t} at={at + 0.05} d="M 2 -250 L 3 -6 L 18 -6 L 20 -250" /><S t={t} at={at + 0.3} d="M 0 0 Q 2 -14 20 -10 L 28 0 Z" dur={0.3} fill={WHITE} /></g>
      <g transform={`scale(1 ${sy}) translate(0 ${(1 - sy) * 250})`}>
        {arm(P.back, -30, -434, at + 0.25)}
        {/* shirt body: broad shoulders, narrower waist, small V collar */}
        <S t={t} at={at + 0.1} d="M -30 -250 Q -34 -350 -40 -428 Q -38 -450 -12 -454 L 30 -454 Q 50 -450 50 -428 Q 44 -340 36 -250 Z" dur={0.7} />
        <S t={t} at={at + 0.4} d="M -30 -262 L 36 -262" dur={0.3} />
        <S t={t} at={at + 0.45} d="M 2 -454 L 12 -432 L 22 -454" dur={0.25} />
        {/* head: short hair, square jaw, short beard (male) */}
        <g transform={`rotate(${P.head} 10 -460)`}>
          <S t={t} at={at + 0.2} d="M 4 -470 L 4 -454 M 20 -470 L 20 -454" dur={0.2} />
          <S t={t} at={at + 0.3} d="M -6 -544 Q 18 -552 40 -540 Q 46 -516 42 -490 Q 38 -468 20 -464 Q 2 -464 -4 -482 Q -10 -514 -6 -544 Z" dur={0.5} />
          <S t={t} at={at + 0.45} d="M -10 -530 Q -14 -566 14 -572 Q 40 -574 46 -550 Q 46 -538 41 -536 Q 30 -548 10 -544 Q -2 -544 -6 -530 Z" dur={0.3} fill={WHITE} />
          <S t={t} at={at + 0.5} d="M 42 -500 Q 40 -470 20 -462 Q 2 -462 -3 -480 Q 10 -480 18 -482 Q 32 -486 42 -500 Z" dur={0.3} fill={WHITE} />
          <S t={t} at={at + 0.55} d="M -5 -520 Q -14 -512 -5 -500" dur={0.15} />
          <S t={t} at={at + 0.6} d="M 25 -516 L 33 -516" dur={0.15} />
        </g>
        {arm(P.front, 40, -434, at + 0.35)}
      </g>
    </g>
  );
};

const Pedestal: React.FC<{e: Extract<BBEl, {type: 'pedestal'}>; t: number}> = ({e, t}) => {
  const s = e.s ?? 1, at = e.at;
  const g = e.glowAt !== undefined ? c01((t - e.glowAt) / 0.4) : 0;
  const pulse = g * (0.72 + 0.28 * Math.sin(t * 4));
  const tap = e.tapAt !== undefined ? Math.max(0, 1 - Math.abs(t - e.tapAt - 0.15) / 0.25) : 0;
  return (
    <g transform={`translate(${e.x} ${e.y}) scale(${s})`}>
      <S t={t} at={at} d="M -75 0 L -75 -330 L 75 -330 L 75 0 Z" dur={0.7} />
      <S t={t} at={at + 0.3} d="M 0 -330 L 0 0" dur={0.4} />
      <S t={t} at={at + 0.45} d="M -10 -330 L -10 -352 L 10 -352 L 10 -330" dur={0.25} />
      <g transform="translate(0 -360) rotate(-14)">
        {g > 0 && <rect x={-58} y={-92} width={116} height={86} rx={6} fill={ORANGE} opacity={0.35 * pulse + tap * 0.4} style={{filter: 'blur(18px)'}} />}
        <S t={t} at={at + 0.55} d="M -66 0 L -66 -100 L 66 -100 L 66 0 Z" dur={0.5} />
        {g > 0 && <rect x={-56} y={-90} width={112} height={80} rx={3} fill={ORANGE} opacity={0.55 + 0.45 * pulse} />}
        {!g && <S t={t} at={at + 0.75} d="M -56 -10 L -56 -90 L 56 -90 L 56 -10 Z" dur={0.4} w={2.5} />}
      </g>
    </g>
  );
};

const Clock: React.FC<{e: Extract<BBEl, {type: 'clock'}>; t: number}> = ({e, t}) => {
  const s = e.s ?? 1, c = col(e.color);
  const a = e.spin ? (t - e.at) * 260 : 40;
  return (
    <g transform={`translate(${e.x} ${e.y}) scale(${s})`}>
      <S t={t} at={e.at} c={c} d="M 0 -62 A 62 62 0 1 1 -0.1 -62" dur={0.6} />
      <S t={t} at={e.at + 0.2} c={c} d="M -16 -82 L 16 -82 M 0 -82 L 0 -64" dur={0.3} />
      <g transform={`rotate(${a})`}><S t={t} at={e.at + 0.4} c={c} d="M 0 0 L 0 -44" dur={0.25} /></g>
      <S t={t} at={e.at + 0.45} c={c} d="M 0 0 L 28 0" dur={0.25} />
    </g>
  );
};

const Arrow: React.FC<{e: Extract<BBEl, {type: 'arrow'}>; t: number}> = ({e, t}) => {
  const [x1, y1] = e.from, [x2, y2] = e.to;
  const dx = x2 - x1, dy = y2 - y1, b = e.bend ?? 0;
  const mx = (x1 + x2) / 2 - dy * b, my = (y1 + y2) / 2 + dx * b;
  const ang = Math.atan2(y2 - my, x2 - mx), L = 26;
  const h1 = [x2 - L * Math.cos(ang - 0.5), y2 - L * Math.sin(ang - 0.5)], h2 = [x2 - L * Math.cos(ang + 0.5), y2 - L * Math.sin(ang + 0.5)];
  const dur = e.dur ?? 0.5, c = col(e.color ?? 'orange');
  return (<>
    <S t={t} at={e.at} c={c} dur={dur} d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`} w={SW + 1} />
    <S t={t} at={e.at + dur * 0.9} c={c} dur={0.2} d={`M ${h1[0]} ${h1[1]} L ${x2} ${y2} L ${h2[0]} ${h2[1]}`} w={SW + 1} />
  </>);
};

const Text: React.FC<{e: Extract<BBEl, {type: 'text'}>; t: number; id: string}> = ({e, t, id}) => {
  const size = e.size ?? 80, est = e.text.length * size * 0.56 + 20;
  const dur = Math.min(1.0, 0.15 + e.text.length * 0.045);
  const k = EASE(c01((t - e.at) / dur));
  if (k <= 0) return null;
  const x0 = e.align === 'left' ? e.x - 10 : e.x - est / 2;
  return (<>
    <clipPath id={id}><rect x={x0} y={e.y - size * 1.1} width={est * k} height={size * 1.5} /></clipPath>
    <text x={e.x} y={e.y} textAnchor={e.align === 'left' ? 'start' : 'middle'} fontFamily={LATO} fontWeight={e.weight ?? 700} fontSize={size}
      fill={col(e.color)} clipPath={`url(#${id})`}>{e.text}</text>
  </>);
};

const Cross: React.FC<{x: number; y: number; s: number; at: number; t: number; c: string}> = ({x, y, s, at, t, c}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <S t={t} at={at} c={c} dur={0.12} d="M -20 -20 L 20 20" w={SW + 1} />
    <S t={t} at={at + 0.1} c={c} dur={0.12} d="M 20 -20 L -20 20" w={SW + 1} />
  </g>
);

export const Blackboard: React.FC<{scene: BBScene; t: number}> = ({scene, t}) => {
  const seed = Math.floor(t * 6) % 3; // gentle line boil (hand-drawn feel), 6 fps
  return (
    <svg width={1440} height={960} viewBox="0 0 1440 960" style={{overflow: 'visible'}}>
      <defs>
        <filter id={`bb-wob`} x="-10%" y="-10%" width="120%" height="120%" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={seed + 1} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter="url(#bb-wob)">
        {scene.els.map((e, i) => {
          if (t < e.at) return null;
          switch (e.type) {
            case 'person': return <Person key={i} e={e} t={t} />;
            case 'pedestal': return <Pedestal key={i} e={e} t={t} />;
            case 'clock': return <Clock key={i} e={e} t={t} />;
            case 'arrow': return <Arrow key={i} e={e} t={t} />;
            case 'cross': return <Cross key={i} x={e.x} y={e.y} s={e.s ?? 1} at={e.at} t={t} c={col(e.color ?? 'orange')} />;
            case 'xgrid': {
              const n = e.cols * e.rows, out: React.ReactNode[] = [];
              for (let j = 0; j < n; j++) {
                const r = Math.floor(j / e.cols), cc = j % e.cols;
                out.push(<Cross key={j} x={e.x + cc * e.gap + (r % 2) * e.gap * 0.3} y={e.y + r * e.gap} s={e.s ?? 0.6} at={e.at + (j / n) * e.dur} t={t} c={col(e.color ?? 'orange')} />);
              }
              return <g key={i}>{out}</g>;
            }
            case 'path': return <S key={i} t={t} at={e.at} dur={e.dur ?? 0.6} c={col(e.color)} d={e.d} dash={e.dash} w={e.width ?? SW} />;
            case 'coin': {
              const s = e.s ?? 1, c = col(e.color ?? 'orange');
              return <g key={i} transform={`translate(${e.x} ${e.y}) scale(${s})`}><S t={t} at={e.at} c={c} dur={0.4} d="M 0 -40 A 40 40 0 1 1 -0.1 -40" /><S t={t} at={e.at + 0.3} c={c} dur={0.3} d="M -14 -18 L 14 -18 M -14 -6 L 14 -6 M -10 -18 Q 16 -16 2 -2 L -10 -2 L 12 22" w={3} /></g>;
            }
            default: return null;
          }
        })}
      </g>
      {scene.els.map((e, i) => {
        if (e.type !== 'image' || t < e.at) return null;
        const k = EASE(c01((t - e.at) / 0.35));
        return <image key={'i' + i} href={staticFile(e.src)} x={e.x - e.w / 2} y={e.y + (1 - k) * 14} width={e.w} height={e.h} opacity={k} />;
      })}
      {/* text drawn outside the wobble filter so it stays crisp */}
      {scene.els.map((e, i) => (e.type === 'text' && t >= e.at ? <Text key={'t' + i} e={e} t={t} id={`bbt-${i}`} /> : null))}
    </svg>
  );
};
