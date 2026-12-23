// "ఓపిక విత్తనం" (The Patience Seed) - daily story 2026-12-11, paper cut-out style copied from Tatayya.tsx / Chintu.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-11/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'amma' | 'kaaki' | 'chinni';
export type SeedLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type SeedProps = {
  lines: SeedLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: SeedLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const seedDuration = (p: SeedProps) => {
  const L = timeLines(p.lines);
  return L[L.length - 1].e + (p.tail ?? 0.7) + NAME_PAUSE;
};

const W = 1920, H = 1080, GY = 915;
const ease = Easing.inOut(Easing.cubic);
const pop = Easing.out(Easing.back(2.2));
const ip = (t: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  t <= a ? v0 : t >= b ? v1 : v0 + (v1 - v0) * e((t - a) / (b - a));
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
  const c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
  let d = '';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * Math.PI, x = rx * Math.cos(a), y = ry * Math.sin(a);
    d += `${i ? 'L' : 'M'}${(cx + x * c - y * s).toFixed(1)},${(cy + x * s + y * c).toFixed(1)} `;
  }
  return d + 'Z';
};
const rect = (x0: number, y0: number, x1: number, y1: number) => `M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`;
const zig = (x0: number, x1: number, y: number, h: number, n: number) => {
  const st = (x1 - x0) / n;
  let d = '';
  for (let i = 0; i < n; i++) d += `L${(x0 + i * st + st / 2).toFixed(0)},${y - h} L${(x0 + (i + 1) * st).toFixed(0)},${y} `;
  return d;
};
const quad = (t: number, p0: number[], c: number[], p1: number[]) => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
];
const Piece: React.FC<{d: string; fill: string; flat?: boolean; marker?: boolean; opacity?: number; children?: React.ReactNode}> = ({d, fill, flat, marker = true, opacity, children}) => (
  <g filter={`url(#${flat ? 'flat' : 'cut'})`} opacity={opacity}>
    <path d={d} fill={fill} />
    {marker && <path d={d} fill="url(#mk)" />}
    {children}
  </g>
);
const Line: React.FC<{d: string; w?: number; c?: string}> = ({d, w = 7, c = '#1E1A1A'}) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

const Defs = () => (
  <defs>
    <filter id="cut" x="-15%" y="-15%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="w" />
      <feDisplacementMap in="SourceGraphic" in2="w" scale={5} xChannelSelector="R" yChannelSelector="G" result="piece" />
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.22" numOctaves={3} seed={8} result="streak" />
      <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 0.45" result="sa" />
      <feComposite in="sa" in2="piece" operator="in" result="dark" />
      <feGaussianBlur in="piece" stdDeviation={6} result="b" />
      <feOffset in="b" dx={10} dy={12} result="o" />
      <feFlood floodColor="#1B2A3A" floodOpacity={0.3} />
      <feComposite in2="o" operator="in" result="shadow" />
      <feMerge><feMergeNode in="shadow" /><feMergeNode in="piece" /><feMergeNode in="dark" /></feMerge>
    </filter>
    <filter id="flat" x="-20%" y="-20%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={5} result="w" />
      <feDisplacementMap in="SourceGraphic" in2="w" scale={3} xChannelSelector="R" yChannelSelector="G" result="piece" />
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.3" numOctaves={3} seed={11} result="streak" />
      <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.6 0.3" result="sa" />
      <feComposite in="sa" in2="piece" operator="in" result="dark" />
      <feGaussianBlur in="piece" stdDeviation={2.5} result="b" />
      <feOffset in="b" dx={4} dy={5} result="o" />
      <feFlood floodColor="#1B2A3A" floodOpacity={0.24} />
      <feComposite in2="o" operator="in" result="shadow" />
      <feMerge><feMergeNode in="shadow" /><feMergeNode in="piece" /><feMergeNode in="dark" /></feMerge>
    </filter>
    <filter id="paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={2} result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.42 0.21" />
    </filter>
    <pattern id="mkbg" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <rect width="4" height="34" fill="#000" opacity="0.035" /><rect x="14" width="7" height="34" fill="#FFF" opacity="0.06" />
      <rect x="26" width="2" height="34" fill="#000" opacity="0.025" />
    </pattern>
    <pattern id="mk" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(62)">
      <rect width="3" height="22" fill="#000" opacity="0.09" /><rect x="7" width="5" height="22" fill="#000" opacity="0.05" />
      <rect x="15" width="2" height="22" fill="#FFF" opacity="0.15" />
    </pattern>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#2FB4FF" /><stop offset="1" stopColor="#BDEEFF" />
    </linearGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#3A3F8F" /><stop offset="1" stopColor="#FF9A5A" />
    </linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.72" stopColor="#13202E" stopOpacity="0" /><stop offset="1" stopColor="#13202E" stopOpacity="0.16" />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- faces
type Mouth = 'smile' | 'open' | 'o' | 'worried' | 'grin' | 'frown' | 'strain';
const mouthEl = (m: Mouth, y: number, k = 1) => {
  switch (m) {
    case 'open': return <Piece d={ell(0, y + 4, 17 * k, 21 * k)} fill="#7A1E2A" flat marker={false}><path d={ell(0, y + 16 * k, 10 * k, 6 * k)} fill="#E86A7A" /></Piece>;
    case 'o': return <Piece d={ell(0, y + 2, 10 * k, 11 * k)} fill="#7A1E2A" flat marker={false} />;
    case 'grin': return <Piece d={`M${-30 * k},${y - 6} Q0,${y + 36 * k} ${30 * k},${y - 6} Z`} fill="#7A1E2A" flat marker={false}><path d={`M${-26 * k},${y - 4} L${26 * k},${y - 4} L${22 * k},${y + 4} L${-22 * k},${y + 4} Z`} fill="#FFF" /></Piece>;
    case 'strain': return <Piece d={rect(-26 * k, y - 6, 26 * k, y + 10)} fill="#FFFFFF" flat marker={false}><path d={`M${-26 * k},${y + 2} L${26 * k},${y + 2}`} stroke="#1E1A1A" strokeWidth={4} /></Piece>;
    case 'worried': return <Line d={`M${-20 * k},${y + 6} Q0,${y - 10} ${20 * k},${y + 6}`} />;
    case 'frown': return <Line d={`M${-18 * k},${y + 6} Q0,${y - 2} ${18 * k},${y + 6}`} />;
    default: return <Line d={`M${-24 * k},${y - 4} Q0,${y + 20 * k} ${24 * k},${y - 4}`} />;
  }
};
type Brows = 'normal' | 'worried' | 'up' | 'cross';
const browsEl = (kind: Brows, ex: number, y: number) => {
  const up = kind === 'up' ? -12 : 0;
  const tilt = kind === 'worried' ? 8 : kind === 'cross' ? -8 : 0;
  return (
    <>
      <Line d={`M${-ex - 18},${y + up} L${-ex + 16},${y + up - tilt}`} w={7} />
      <Line d={`M${ex + 18},${y + up} L${ex - 16},${y + up - tilt}`} w={7} />
    </>
  );
};
// ---------------------------------------------------------------- mango + basket
const Mango: React.FC<{x: number; y: number; k?: number; rot?: number; bite?: boolean}> = ({x, y, k = 1, rot = -20, bite}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot}) scale(${k})`}>
    <Piece d={ell(0, 0, 40, 31)} fill="#FFB81C" flat marker={false}>
      <path d={ell(16, 8, 20, 15)} fill="#FF7A2E" opacity={0.45} />
      <path d={ell(-16, -12, 9, 5, -20)} fill="#FFF" opacity={0.45} />
      {bite && <path d={ell(-38, -6, 14, 16)} fill="#FFE27A" />}
    </Piece>
    <path d="M36,-6 L48,-14" stroke="#5B3A29" strokeWidth={5} strokeLinecap="round" />
    <Piece d="M46,-14 Q66,-34 84,-20 Q64,-6 46,-14 Z" fill="#1FAE45" flat marker={false} />
  </g>
);

// ---------------------------------------------------------------- kids (feet at (0,0), head top near y=-520)
type KidLook = {
  raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number;
  happyEyes?: boolean; armLen?: number; holdL?: boolean; holdR?: boolean; bite?: boolean; back?: boolean; sweat?: number;
  mud?: number; drip?: number; towel?: boolean; sit?: boolean; tears?: number;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};
const CHINTU_WET: KidStyle = {...CHINTU, shirt: '#D92A22', shorts: '#2357C4'};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, holdL, holdR, bite, back, sweat = 0, mud = 0, drip = 0, towel, sit, tears = 0}) => {
  const L = armLen;
  const arm = (side: -1 | 1, raise: number, hold?: boolean) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 70} -285)`}>
      <Piece d={rect(side * 70 - 14, -285, side * 70 + 14, -285 + L - 8)} fill={s.skin} />
      {s.girl && <path d={rect(side * 70 - 16, -285 + L - 34, side * 70 + 16, -285 + L - 26)} fill="#E8B83A" />}
      {s.girl && <path d={rect(side * 70 - 16, -285 + L - 22, side * 70 + 16, -285 + L - 14)} fill="#FF3B30" />}
      <Piece d={ell(side * 70, -285 + L, 22, 22)} fill={s.skin} flat marker={false} />
      <Piece d={rect(side * 70 - 21, -294, side * 70 + 21, -238)} fill={s.shirt} flat />
      {hold && <Mango x={side * 70} y={-285 + L + 6} k={0.9} rot={side * 30 + 90} bite={bite} />}
    </g>
  );
  const hair = '#1E1A1A';
  return (
    <g>
      {sit && [-1, 1].map((sd) => (
        <g key={`x${sd}`}>
          <Piece d={ell(sd * 58, -104, 86, 24, sd * 6)} fill={s.skin} />
          <Piece d={ell(-sd * 118, -96, 26, 14)} fill={s.girl ? '#C2185B' : '#5B3A29'} flat marker={false} />
        </g>
      ))}
      {!sit && [-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 32} -125)`}>
          <Piece d={rect(sd * 32 - 16, -125, sd * 32 + 16, -20)} fill={s.skin} />
          {mud >= 2 && <Piece d={rect(sd * 32 - 17, -80, sd * 32 + 17, -18)} fill="#7A4A22" flat marker={false} />}
          <Piece d={ell(sd * 40, -12, 30, 14)} fill={s.girl ? '#C2185B' : '#5B3A29'} flat marker={false} />
        </g>
      ))}
      {!s.girl && <Piece d="M-78,-188 L78,-188 L86,-110 L10,-110 L0,-132 L-10,-110 L-86,-110 Z" fill={s.shorts!} />}
      {mud >= 2 && [[-50, -128, 20, 13], [40, -120, 16, 11]].map(([x, y, rx, ry], i) => <Piece key={`ms${i}`} d={ell(x, y, rx, ry)} fill="#7A4A22" flat marker={false} />)}
      {s.girl && back && [-1, 1].map((sd) => <Piece key={sd} d={`M${sd * 84},-420 Q${sd * 112},-340 ${sd * 96},-250 L${sd * 76},-252 Q${sd * 86},-340 ${sd * 66},-410 Z`} fill={hair} flat />)}
      {arm(-1, raiseL, holdL)}
      {arm(1, raiseR, holdR)}
      {s.girl ? (
        <Piece d="M-70,-302 Q0,-318 70,-302 L118,-112 Q0,-96 -118,-112 Z" fill={s.frock!}>
          {[[-40, -250], [30, -230], [-60, -160], [10, -170], [70, -150]].map(([x, y], i) => <path key={i} d={ell(x, y, 9, 9)} fill="#FFFFFF" opacity={0.85} />)}
          <path d="M-118,-112 Q0,-96 118,-112 L113,-132 Q0,-118 -113,-132 Z" fill="#FF3B30" />
        </Piece>
      ) : (
        <Piece d="M-70,-302 Q0,-318 70,-302 L84,-176 L-84,-176 Z" fill={s.shirt}>
          {s.star && <path d="M-50,-262 L-41,-246 L-24,-244 L-37,-232 L-33,-214 L-50,-224 L-67,-214 L-63,-232 L-76,-244 L-59,-246 Z" fill="#FFD54A" />}
        </Piece>
      )}
      {mud >= 3 && [[-22, -262, 38, 28], [42, -208, 28, 20], [-52, -196, 20, 15]].map(([x, y, rx, ry], i) => <Piece key={`mb${i}`} d={ell(x, y, rx, ry)} fill="#7A4A22" flat marker={false} />)}
      <Piece d={rect(-18, -322, 18, -296)} fill={s.skin} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -320)`}>
        {s.girl && !back && [-1, 1].map((sd) => (
          <g key={sd}>
            <Piece d={`M${sd * 84},-420 Q${sd * 116},-330 ${sd * 100},-236 L${sd * 78},-238 Q${sd * 90},-330 ${sd * 64},-410 Z`} fill={hair} flat />
            <Piece d={ell(sd * 92, -236, 18, 12)} fill="#FF3B30" flat marker={false} />
          </g>
        ))}
        <Piece d={ell(-88, -392, 16, 22)} fill={s.skin} flat marker={false} />
        <Piece d={ell(88, -392, 16, 22)} fill={s.skin} flat marker={false} />
        <Piece d={ell(0, -398, 88, 92)} fill={back ? hair : s.skin} />
        {back ? (
          s.girl && <Piece d={ell(0, -474, 30, 14)} fill="#FF3B30" flat marker={false} />
        ) : (
          <>
            {s.girl ? (
              <Piece d="M-94,-394 C-104,-512 104,-512 94,-394 C84,-450 44,-474 0,-470 C-44,-474 -84,-450 -94,-394 Z" fill={hair} />
            ) : (
              <>
                <Piece d="M-94,-394 C-104,-505 104,-515 96,-394 L84,-430 L66,-404 L44,-440 L16,-412 L-12,-446 L-38,-412 L-64,-438 L-80,-406 Z" fill={hair} />
                <Piece d="M-44,-474 L-34,-522 L-12,-482 L2,-532 L22,-484 L46,-518 L52,-472 Z" fill={hair} flat marker={false} />
              </>
            )}
            {s.girl && <path d={ell(0, -436, 6, 6)} fill="#D62A2A" />}
            {[-32, 32].map((ex) =>
              happyEyes ? (
                <Line key={ex} d={`M${ex - 18},${-386} Q${ex},${-408} ${ex + 18},${-386}`} w={7} />
              ) : (
                <Piece key={ex} d={ell(ex, -392, 19, 23)} fill="#FFFDF4" flat marker={false}>
                  <path d={ell(ex + look[0] * 7, -390 + look[1] * 9, 10, 12)} fill="#1E1A1A" />
                  <path d={ell(ex + look[0] * 7 - 3, -394 + look[1] * 9, 3.5, 3.5)} fill="#FFF" />
                  {s.girl && <path d={`M${ex - 20},${-404} L${ex - 26},${-414} M${ex + 20},${-404} L${ex + 26},${-414}`} stroke="#1E1A1A" strokeWidth={4} />}
                </Piece>
              ),
            )}
            {browsEl(brows, 32, -428)}
            <path d={ell(-56, -360, 14, 9)} fill="#E8737A" opacity={0.55} />
            <path d={ell(56, -360, 14, 9)} fill="#E8737A" opacity={0.55} />
            {mouthEl(mouth, -350)}
            {mud >= 3 && [[-54, -366, 16, 11], [44, -444, 18, 10], [-24, -488, 30, 14]].map(([x, y, rx, ry], i) => <Piece key={`mf${i}`} d={ell(x, y, rx, ry)} fill="#7A4A22" flat marker={false} />)}
            {towel && (
              <Piece d="M-106,-408 C-114,-548 114,-548 106,-408 L98,-366 L76,-420 Q0,-474 -76,-420 L-98,-366 Z" fill="#FFD21F">
                <path d="M-90,-470 Q0,-512 90,-470" stroke="#FF8A1F" strokeWidth={10} fill="none" />
              </Piece>
            )}
            {drip > 0 && [[-74, -470], [66, -482], [4, -510]].map(([x, y], i) => (
              <Piece key={`d${i}`} d={`M${x},${(y + ((drip + i / 3) % 1) * 70).toFixed(1)} q-10,18 0,26 q10,-8 0,-26 Z`} fill="#8FD8FF" flat marker={false} />
            ))}
            {tears > 0 && [-32, 32].map((ex, i) => (
              <Piece key={`t${i}`} d={`M${ex + 8},${(-372 + ((tears + i * 0.5) % 1) * 70).toFixed(1)} q-9,16 0,23 q9,-7 0,-23 Z`} fill="#8FD8FF" flat marker={false} />
            ))}
            {sweat > 0 && [[-104, -440], [112, -420]].map(([x, y], i) => (
              <Piece key={i} d={`M${x},${y + sweat * 8 * (i + 1)} q-12,22 0,30 q12,-8 0,-30 Z`} fill="#8FD8FF" flat marker={false} />
            ))}
          </>
        )}
      </g>
    </g>
  );
};

// crow faces left, centre of body at (0,0); beak tip near (-124,-30)
const Crow: React.FC<{wing: number; beakOpen?: boolean; look?: number; mango?: boolean}> = ({wing, beakOpen, look = 0, mango}) => (
  <g>
    <Line d="M-12,34 L-14,62 M14,34 L16,62" w={6} c="#3A3A40" />
    <Piece d="M48,-6 L112,-30 L118,4 L54,16 Z" fill="#23232B" />
    <Piece d={ell(0, 0, 62, 40)} fill="#23232B" />
    <Piece d={ell(-38, -16, 28, 24)} fill="#6E7280" flat />
    <Piece d={ell(-56, -38, 34, 32)} fill="#23232B" />
    <g transform={`rotate(${beakOpen ? 16 : 0} -84 -30)`}><Piece d="M-84,-34 L-124,-26 L-84,-20 Z" fill="#45454D" flat marker={false} /></g>
    <Piece d="M-84,-44 L-128,-32 L-84,-30 Z" fill="#55555D" flat marker={false} />
    {mango && <Mango x={-128} y={-14} k={0.7} rot={70} />}
    <Piece d={ell(-62, -44, 12, 13)} fill="#FFFDF4" flat marker={false}>
      <path d={ell(-64 + look * 4, -43, 6, 7)} fill="#1E1A1A" />
      <path d={ell(-66, -46, 2, 2)} fill="#FFF" />
    </Piece>
    <g transform={`rotate(${wing.toFixed(1)} 6 -14)`}>
      <Piece d={ell(16, -6, 52, 24, -12)} fill="#2F2F3A" />
    </g>
  </g>
);

// ---------------------------------------------------------------- scenery
const Cloud: React.FC<{x: number; y: number; k: number; c?: string}> = ({x, y, k, c = '#FFFFFF'}) => (
  <Piece fill={c} d={`M${x},${y} C${x - 10},${y - 60 * k} ${x + 70 * k},${y - 90 * k} ${x + 110 * k},${y - 50 * k} C${x + 140 * k},${y - 110 * k} ${x + 240 * k},${y - 90 * k} ${x + 240 * k},${y - 30 * k} C${x + 300 * k},${y - 40 * k} ${x + 310 * k},${y + 20 * k} ${x + 260 * k},${y + 30 * k} L${x + 10},${y + 30 * k} C${x - 40 * k},${y + 30 * k} ${x - 40 * k},${y} ${x},${y} Z`} />
);

// ---------------------------------------------------------------- FOLLOW card (from LieBalloon)
const Hand: React.FC = () => (
  <g transform="rotate(-38)">
    <Piece d={rect(-14, 0, 14, 90)} fill="#D9955F" />
    <Piece d={ell(0, 120, 46, 50)} fill="#D9955F" />
    {[-30, -10, 10].map((x) => <Piece key={x} d={ell(x + 16, 96, 12, 16)} fill="#C98252" flat marker={false} />)}
    <Piece d={ell(-40, 112, 14, 26, -30)} fill="#D9955F" flat marker={false} />
    <Piece d={rect(-56, 150, 56, 260)} fill="#2E6BF0" />
  </g>
);
const FollowCard: React.FC<{t: number; t0: number; tap: number; step: number}> = ({t, t0, tap, step}) => {
  const k = ip(t, t0 + 0.1, t0 + 0.55, 0, 1, Easing.out(Easing.back(2)));
  const pressed = t >= tap && t < tap + 0.16;
  const done = t >= tap + 0.08;
  const hx = ip(t, tap - 0.6, tap - 0.05, 1560, 1010) + ip(t, tap + 0.5, tap + 0.9, 0, 560);
  const hy = ip(t, tap - 0.6, tap - 0.05, 1250, 760) + (pressed ? 14 : 0) + ip(t, tap + 0.5, tap + 0.9, 0, 480);
  return (
    <g>
      <rect width={W} height={H} fill="#10202E" opacity={ip(t, t0, t0 + 0.4, 0, 0.35)} />
      {k > 0.01 && (
        <g transform={`translate(960,740) scale(${(k * (pressed ? 0.9 : 1)).toFixed(3)}) rotate(${(Math.sin(step * 0.7) * 0.6).toFixed(2)})`}>
          <Piece d="M-330,-80 L330,-80 Q360,-80 360,-50 L360,50 Q360,80 330,80 L-330,80 Q-360,80 -360,50 L-360,-50 Q-360,-80 -330,-80 Z" fill={done ? '#22B84F' : '#FF2D3F'}>
            <path d="M-330,-66 L330,-66 Q346,-66 346,-50 L346,-30 L-346,-30 L-346,-50 Q-346,-66 -330,-66 Z" fill="#FFFFFF" opacity={0.18} />
          </Piece>
          <text x={0} y={30} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={92} fill="#FFFFFF" filter="url(#flat)">{done ? 'FOLLOWING ✓' : 'FOLLOW NOW'}</text>
        </g>
      )}
      {done && t < tap + 0.7 && Array.from({length: 10}).map((_, i) => {
        const a = (i / 10) * Math.PI * 2, d = ip(t, tap, tap + 0.6, 60, 420);
        return <Piece key={i} d={ell(960 + Math.cos(a) * d * 1.3, 740 + Math.sin(a) * d * 0.6, 12, 12)} fill={['#FFD21F', '#FF4F6D', '#2FB4FF'][i % 3]} flat marker={false} opacity={ip(t, tap + 0.3, tap + 0.7, 1, 0)} />;
      })}
      {t >= tap - 0.6 && <g transform={`translate(${hx.toFixed(1)},${hy.toFixed(1)})`}><Hand /></g>}
    </g>
  );
};
// ---------------------------------------------------------------- Amma (from LieBalloon): feet at (0,0), head top near y=-546
const ASKIN = '#C98252', SAREE = '#12B76A', BORDER = '#FF8A1F';
export const ammaHand = (side: -1 | 1, raise: number) => {
  const r = (raise * Math.PI) / 180;
  return [side * (72 + 140 * Math.sin(r)), -350 + 140 * Math.cos(r)];
};
const Amma: React.FC<{raiseL?: number; raiseR?: number; mouth?: Mouth; look?: [number, number]; happyEyes?: boolean; tilt?: number; kick?: number}> = ({raiseL = 10, raiseR = 10, mouth = 'smile', look = [0, 0], happyEyes, tilt = 0, kick = 0}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 72} -350)`}>
      <Piece d={rect(side * 72 - 15, -350, side * 72 + 15, -220)} fill={ASKIN} />
      <Piece d={ell(side * 72, -210, 22, 24)} fill={ASKIN} flat marker={false} />
      {[-226, -240].map((y) => <path key={y} d={rect(side * 72 - 17, y, side * 72 + 17, y + 6)} fill="#E8B83A" />)}
      <Piece d={rect(side * 72 - 22, -358, side * 72 + 22, -306)} fill={BORDER} flat />
    </g>
  );
  return (
    <g>
      <Piece d={ell(-40 - kick, -4, 28, 11)} fill={ASKIN} flat marker={false} />
      <Piece d={ell(40 + kick, -4, 28, 11)} fill={ASKIN} flat marker={false} />
      <Piece d="M-82,-256 L82,-256 L124,-8 L-124,-8 Z" fill={SAREE}>
        <path d="M-124,-8 L124,-8 L119,-38 L-119,-38 Z" fill={BORDER} />
        <path d="M-10,-250 L-30,-14 M20,-250 L30,-14" stroke="#246E45" strokeWidth={5} fill="none" />
      </Piece>
      {arm(-1, raiseL)}
      {arm(1, raiseR)}
      <Piece d="M-68,-366 Q0,-382 68,-366 L74,-250 L-74,-250 Z" fill={BORDER} />
      <Piece d="M-72,-368 L-24,-372 L84,-262 L84,-226 L40,-240 Z" fill={SAREE}>
        <path d="M-24,-372 L-8,-372 L84,-276 L84,-262 Z" fill={BORDER} />
      </Piece>
      <Piece d={rect(-17, -390, 17, -362)} fill={ASKIN} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -380)`}>
        <Piece d={ell(72, -506, 42, 38)} fill="#1E1A1A" flat />
        {[[44, -532], [70, -546], [98, -530], [108, -504]].map(([x, y], i) => <Piece key={i} d={ell(x, y, 9, 9)} fill="#FFFDF4" flat marker={false} />)}
        <Piece d={ell(0, -446, 76, 84)} fill={ASKIN} />
        <Piece d="M-82,-436 C-92,-548 92,-548 82,-436 C74,-488 40,-500 2,-500 L-2,-500 C-40,-500 -74,-488 -82,-436 Z" fill="#1E1A1A" />
        <Piece d={ell(-76, -418, 7, 7)} fill="#E8B83A" flat marker={false} />
        <Piece d={ell(76, -418, 7, 7)} fill="#E8B83A" flat marker={false} />
        <path d={ell(0, -482, 7, 7)} fill="#D62A2A" />
        {[-28, 28].map((ex) =>
          happyEyes ? (
            <Line key={ex} d={`M${ex - 16},${-440} Q${ex},${-458} ${ex + 16},${-440}`} w={6} />
          ) : (
            <Piece key={ex} d={ell(ex, -446, 16, 19)} fill="#FFFDF4" flat marker={false}>
              <path d={ell(ex + look[0] * 6, -444 + look[1] * 7, 9, 11)} fill="#1E1A1A" />
              <path d={ell(ex + look[0] * 6 - 3, -448 + look[1] * 7, 3, 3)} fill="#FFF" />
              <path d={`M${ex - 17},${-452} L${ex + 17},${-456}`} stroke="#1E1A1A" strokeWidth={4} />
            </Piece>
          ),
        )}
        {browsEl('normal', 28, -476)}
        <path d={ell(-48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        <path d={ell(48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        {mouthEl(mouth, -404, 0.85)}
      </g>
    </g>
  );
};

const CHINNI: KidStyle = {skin: '#C98252', shirt: '#FFC21F', frock: '#FFC21F', girl: true};
// hand position of a kid puppet (feet at 0,0, unscaled)
const kidHand = (side: -1 | 1, raise: number, L = 125) => {
  const r = (raise * Math.PI) / 180;
  return [side * (70 + L * Math.sin(r)), -285 + L * Math.cos(r)];
};

// ---------------------------------------------------------------- props: seed, pot, mud pile, sprout, steel tumbler
const Seed: React.FC<{x: number; y: number; dry?: boolean; k?: number}> = ({x, y, dry, k = 1}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k})`}>
    <Piece d={dry ? 'M-16,-4 Q-6,-16 8,-10 Q18,-2 10,8 Q-2,14 -14,6 Q-20,2 -16,-4 Z' : ell(0, 0, 17, 12, -25)} fill={dry ? '#6B5236' : '#A8642A'} flat marker={false}>
      {!dry && <path d="M-8,-2 Q0,-8 8,-4" stroke="#7A4A22" strokeWidth={3} fill="none" />}
    </Piece>
    {dry && <Line d="M6,-10 Q12,-26 4,-30" w={4} c="#8A8A6A" />}
  </g>
);
const POT_TOP = 820;
const Pot: React.FC<{x: number; wet?: number}> = ({x, wet = 0}) => (
  <g>
    <Piece d={`M${x - 92},${POT_TOP + 14} L${x + 92},${POT_TOP + 14} L${x + 70},932 L${x - 70},932 Z`} fill="#D2602E">
      <path d={`M${x - 82},${POT_TOP + 58} L${x + 82},${POT_TOP + 58}`} stroke="#A9441C" strokeWidth={6} />
      <path d={`M${x - 60},${POT_TOP + 30} L${x - 48},${POT_TOP + 100}`} stroke="#F08A4E" strokeWidth={8} opacity={0.6} />
    </Piece>
    <Piece d={rect(x - 102, POT_TOP - 8, x + 102, POT_TOP + 18)} fill="#E06C34" flat />
    <path d={ell(x, POT_TOP - 6, 88, 10)} fill={wet > 0.5 ? '#4A2C16' : '#6B4226'} />
  </g>
);
const Pile: React.FC<{x: number; h: number}> = ({x, h}) =>
  h < 2 ? null : (
    <Piece d={`M${x - 50 - h * 0.7},931 C${x - 40 - h * 0.5},${931 - h * 0.7} ${x - 30},${931 - h} ${x},${931 - h} C${x + 30},${931 - h} ${x + 40 + h * 0.5},${931 - h * 0.7} ${x + 50 + h * 0.7},931 Z`} fill="#7A4A22">
      {h > 40 && <path d={ell(x - 14, 931 - h * 0.55, 12 + h * 0.08, 7)} fill="#5E3818" />}
      {h > 80 && <path d={ell(x + 26, 931 - h * 0.3, 14, 8)} fill="#9A6234" />}
      {h > 120 && <path d={ell(x - 30, 931 - h * 0.2, 12, 7)} fill="#5E3818" />}
    </Piece>
  );
const Sprout: React.FC<{x: number; k: number; sway: number; dry?: boolean}> = ({x, k, sway, dry}) =>
  k < 0.02 ? null : (
    <g transform={`translate(${x},${POT_TOP - 8}) rotate(${sway.toFixed(2)}) scale(${k.toFixed(3)})`}>
      <Line d="M0,0 Q-6,-60 4,-120" w={11} c={dry ? '#8A8A6A' : '#2E9E44'} />
      <Piece d="M2,-96 Q-56,-140 -86,-100 Q-44,-74 2,-96 Z" fill={dry ? '#9A9A72' : '#45CC5C'} flat marker={false}>
        <path d="M0,-96 L-70,-104" stroke="#2E9E44" strokeWidth={3} />
      </Piece>
      <Piece d="M4,-118 Q62,-168 94,-124 Q50,-96 4,-118 Z" fill={dry ? '#9A9A72' : '#5FDB6E'} flat marker={false}>
        <path d="M6,-118 L80,-128" stroke="#2E9E44" strokeWidth={3} />
      </Piece>
    </g>
  );
const Tumbler: React.FC<{x: number; y: number; tilt: number}> = ({x, y, tilt}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${tilt.toFixed(1)})`}>
    <Piece d="M-26,-34 L26,-34 L20,30 L-20,30 Z" fill="#C9D3DC" flat>
      <path d="M-14,-28 L-10,24" stroke="#FFFFFF" strokeWidth={6} opacity={0.7} />
      <path d={ell(0, -34, 26, 6)} fill="#9AA8B4" />
    </Piece>
  </g>
);
const Water: React.FC<{t: number; x0: number; y0: number; x1: number; y1: number}> = ({t, x0, y0, x1, y1}) => (
  <g>
    {Array.from({length: 7}).map((_, i) => {
      const p = (t * 2.2 + i / 7) % 1;
      return <Piece key={i} d={ell(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p * p, 7, 10)} fill="#8FD8FF" flat marker={false} />;
    })}
  </g>
);

// ---------------------------------------------------------------- the backyard
const C_POT = 830, N_POT = 1230, PILE_X = 640;
const PERCH = [230, 640];
const SIT_X = 430;
const Yard: React.FC<{t: number; dusk: number; night: number; sunP: number}> = ({t, dusk, night, sunP}) => {
  const sunY = 170 + 760 * Math.sin(Math.PI * sunP) + dusk * 360;
  return (
    <g>
      <rect x={-200} y={-200} width={2400} height={1500} fill="url(#sky)" />
      <rect x={-200} y={-200} width={2400} height={1500} fill="url(#dusk)" opacity={dusk * 0.85} />
      <rect x={-200} y={-200} width={2400} height={1500} fill="#1B2350" opacity={night * 0.85} />
      <rect x={-200} y={-200} width={2400} height={1500} fill="url(#mkbg)" />
      {night > 0.3 && <Piece d="M1450,140 a70,70 0 1,0 60,110 a56,56 0 1,1 -60,-110 Z" fill="#FFF3B0" opacity={Math.min(1, (night - 0.3) * 2)} flat />}
      {night > 0.3 && [[300, 120], [700, 220], [1100, 90], [1750, 260], [1900, 120]].map(([x, y], i) => <Piece key={i} d={ell(x, y, 7, 7)} fill="#FFF3B0" opacity={night} flat marker={false} />)}
      <Piece d={ell(1660, sunY, 82, 82)} fill={dusk > 0.3 ? '#FF9A2A' : '#FFD21F'} />
      {[[100, 180, 0.7], [900, 140, 0.6], [1500, 300, 0.5]].map(([x, y, k], i) => (
        <Cloud key={i} x={x + ((t * (10 + i * 4)) % 200)} y={y} k={k} c={dusk > 0.4 ? '#FFD9C0' : '#FFFFFF'} />
      ))}
      {/* back wall of the yard, house corner on the right */}
      <Piece d={rect(-200, 610, 2200, 870)} fill="#F2C9A0" flat>
        <path d={rect(-200, 610, 2200, 870)} fill="url(#mkbg)" />
        <path d={rect(-200, 600, 2200, 628)} fill="#E0A878" />
      </Piece>
      <Piece d={rect(1520, 380, 2200, 880)} fill="#FFE47A">
        <path d={rect(1520, 380, 2200, 880)} fill="url(#mkbg)" />
      </Piece>
      <Piece d="M1470,410 L1860,250 L2250,410 Z" fill="#FF5A2E">
        {[300, 350].map((y) => <path key={y} d={`M${1860 - ((y - 250) / 160) * 390 + 20},${y} L${1860 + ((y - 250) / 160) * 390 - 20},${y}`} stroke="#D8401E" strokeWidth={6} />)}
      </Piece>
      <Piece d={rect(1640, 560, 1800, 880)} fill="#8A5A36" flat><path d={ell(1780, 720, 7, 7)} fill="#FFD21F" /></Piece>
      {/* banana plant behind the wall, left */}
      <Line d="M90,610 Q80,450 100,330" w={26} c="#6FA83A" />
      {[[-1, 360], [1, 380], [-1, 450], [1, 470]].map(([s, y], i) => <Piece key={i} d={`M100,${y} Q${100 + s * 120},${y - 90} ${100 + s * 230},${y - 20} Q${100 + s * 110},${y - 20} 100,${y} Z`} fill={i % 2 ? '#3CB04A' : '#4CC45A'} flat />)}
      {/* fence post for Kaaki */}
      <Piece d={rect(PERCH[0] - 24, PERCH[1] + 50, PERCH[0] + 24, 900)} fill="#A86E30" flat />
      <Piece d={rect(PERCH[0] - 160, PERCH[1] + 90, PERCH[0] + 160, PERCH[1] + 110)} fill="#C98A3E" flat />
      {/* grass + soil strip */}
      <Piece d={`M-200,880 ${zig(-200, 2200, 880, 16, 60)} L2200,1300 L-200,1300 Z`} fill="#45CC5C" />
      <Piece d="M-200,925 Q960,905 2200,925 L2200,1010 Q960,1030 -200,1010 Z" fill="#C98A50" flat />
      {[[200, 1050], [1480, 1060], [1850, 1040], [1000, 1070]].map(([x, y], i) => (
        <Piece key={i} d={ell(x, y, 14, 14)} fill={['#FF4F6D', '#FFD21F', '#FFFFFF', '#FF8A2A'][i]} flat marker={false} />
      ))}
    </g>
  );
};

const Burst: React.FC<{t: number; t0: number; x: number; y: number; c: string[]; n?: number; up?: boolean; size?: number}> = ({t, t0, x, y, c, n = 8, up, size = 1}) => {
  if (t < t0 || t >= t0 + 0.55) return null;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const a = up ? Math.PI + (i / (n - 1)) * Math.PI : (i / n) * Math.PI * 2;
        const d = ip(t, t0, t0 + 0.55, 30, 170 * size);
        const g = up ? ip(t, t0, t0 + 0.55, 0, 90) : 0;
        return <Piece key={i} d={ell(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 0.8 + g, 11 * size, 11 * size)} fill={c[i % c.length]} flat marker={false} opacity={ip(t, t0 + 0.3, t0 + 0.55, 1, 0)} />;
      })}
    </g>
  );
};
// dirt flung from the pot onto the pile
const Dirt: React.FC<{t: number; t0: number; dur: number}> = ({t, t0, dur}) => {
  if (t < t0 || t >= t0 + dur) return null;
  return (
    <g>
      {Array.from({length: 6}).map((_, i) => {
        const p = ((t - t0) * 2.4 + i / 6) % 1;
        const [x, y] = quad(p, [C_POT - 30, POT_TOP - 10], [(C_POT + PILE_X) / 2 - 20, POT_TOP - 200], [PILE_X + (i - 3) * 12, 860]);
        return <Piece key={i} d={ell(x, y, 12, 9)} fill={i % 2 ? '#7A4A22' : '#5E3818'} flat marker={false} />;
      })}
    </g>
  );
};

const kf = (t: number, k: [number, number][]) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return ip(t, k[i - 1][0], k[i][0], k[i - 1][1], k[i][1]);
  return k[k.length - 1][1];
};

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const CUT = L[2].a + (L[2].cutAt ?? 0.8);               // hook -> past, inside the narrator's pause after "ఎందుకు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const GIVE = L[3].a + 1.0;                              // Amma: one seed each
  const PLANT = L[3].e + 0.1;                             // both kids drop the seed in the pot
  const AMMA_OUT0 = L[3].e + 0.3, AMMA_OUT1 = L[4].e + 0.6;
  const DIG1 = L[4].e - 0.4;                              // mistake 1: digs it up to peek
  const DAY2 = L[5].a - 0.6;                              // sun sets and rises
  const DIG2 = L[5].a + L[5].dur * 0.3;                   // mistake 2
  const DAY3 = L[6].a - 0.5;
  const DIG3 = L[6].e - 0.1;                              // mistake 3: pile taller than the pot, the seed comes out dry
  const CHINNI_OUT0 = L[6].e - 0.1, CHINNI_OUT1 = L[6].e + 0.8;
  const SADW0 = L[6].e + 0.7, SADW1 = SADW0 + 1.6;      // walks off sadly and sits down, alone
  const DUSK = L[6].e + 0.5;
  const CROW_IN = L[8].a - 0.8;
  const DROP = L[9].a + 0.2;                              // Kaaki drops a new seed into his hand
  const WALKP0 = DROP + 0.7, WALKP1 = L[9].a + L[9].dur * 0.62;
  const PLANT2 = WALKP1 + 0.1;
  const FIX1 = L[9].a + L[9].dur * 0.84;                  // fix 1: pushes the pile back over the seed
  const DAYF2 = L[10].a - 0.45;
  const POUR0 = L[10].a + 0.3, POUR1 = L[10].a + 1.5;
  const FIX2 = L[10].a + 1.2;                             // fix 2: only water
  const DAYF3 = L[11].a - 0.4;
  const FIX3 = L[11].a + 0.15;                            // fix 3: pats the last of the pile in, sits and waits
  const SIT0 = L[11].a + 0.5, SIT1 = L[11].a + 1.0;
  const DAYF4 = L[12].a - 0.4;
  const SPROUT = L[12].a + L[12].dur * 0.5;               // the sprout peeks out
  const CHINNI_IN0 = L[12].e - 0.4, CHINNI_IN1 = L[13].a + 0.3;
  const TITLE = L[14].a + 0.3;
  const CARD = L[15].a - 0.3, TAP = L[15].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, GIVE, PLANT, AMMA_OUT0, AMMA_OUT1, DIG1, DAY2, DIG2, DAY3, DIG3, CHINNI_OUT0, CHINNI_OUT1, SADW0, SADW1, DUSK, CROW_IN, DROP,
    WALKP0, WALKP1, PLANT2, FIX1, DAYF2, POUR0, POUR1, FIX2, DAYF3, FIX3, SIT0, SIT1, DAYF4, SPROUT, CHINNI_IN0, CHINNI_IN1, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const PatienceSeed: React.FC<SeedProps> = ({lines, audio, title = 'ఓపిక విత్తనం'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const F = actionTimes(timeLines(lines)).CUT; // clouds closed: the story stops here for the channel name
  const t = storyTime(tReal, F);
  const L = timeLines(lines);
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };
  const talking = (who: Who) => L.some((s) => s.who === who && t >= s.a && t < s.e - 0.05);
  const flap = Math.floor(step / 2) % 2 === 0;
  const say = (who: Who, rest: Mouth, loud: Mouth = 'open'): Mouth => (talking(who) ? (flap ? loud : 'o') : rest);
  const kick = (amp: number) => (step % 2 ? amp : -amp);

  const T = actionTimes(L);
  const {CUT, HOLD0, HOLD1, TR0, TR1, GIVE, PLANT, AMMA_OUT0, AMMA_OUT1, DIG1, DAY2, DIG2, DAY3, DIG3, CHINNI_OUT0, CHINNI_OUT1, SADW0, SADW1, DUSK, CROW_IN, DROP,
    WALKP0, WALKP1, PLANT2, FIX1, DAYF2, POUR0, POUR1, FIX2, DAYF3, FIX3, SIT0, SIT1, DAYF4, SPROUT, CHINNI_IN0, CHINNI_IN1, TITLE, CARD, TAP, END} = T;
  const hook = t < CUT;
  const ending = t >= L[13].a - 0.6;

  // ---- sky: quick sun set/rise for each new day, dusk for the lonely evening
  const cyc = (t0: number) => (t >= t0 && t < t0 + 0.9 ? (t - t0) / 0.9 : 0);
  const sunP = Math.max(cyc(DAY2), cyc(DAY3), cyc(DAYF2), cyc(DAYF3), cyc(DAYF4));
  const night = Math.sin(Math.PI * sunP) ** 1.5;
  const dusk = hook ? 0 : kf(t, [[DUSK, 0], [DUSK + 0.9, 1], [DAYF2 + 0.45, 1], [DAYF2 + 0.46, 0]]);
  const lonelyK = hook ? 0 : kf(t, [[SADW1 - 0.4, 0], [SADW1 + 0.4, 1], [CROW_IN + 1.2, 1], [CROW_IN + 2.4, 0]]);

  // ---- the mud pile and the sprouts
  const PH = [0, 55, 105, 165];
  const lvl = hook ? 3 : kf(t, [[DIG1, 0], [DIG1 + 0.6, 1], [DIG2, 1], [DIG2 + 0.8, 2], [DIG3, 2], [DIG3 + 0.7, 3], [FIX1, 3], [FIX1 + 0.35, 2], [FIX2, 2], [FIX2 + 0.35, 1], [FIX3, 1], [FIX3 + 0.35, 0]]);
  const pileH = PH[Math.floor(lvl)] + (PH[Math.min(3, Math.floor(lvl) + 1)] - PH[Math.floor(lvl)]) * (lvl % 1);
  const sway = Math.sin(t * 2.6) * 4;
  const chinniSprout = hook ? 0.8 : kf(t, [[DAY3 + 0.5, 0], [DAY3 + 1.2, 0.55], [DAYF4 + 0.5, 0.55], [DAYF4 + 1.2, 0.95], [L[14].a, 0.95], [L[14].a + 1, 1.15]]);
  const chintuSprout = hook ? 0 : t < SPROUT ? 0 : ip(t, SPROUT, SPROUT + 0.45, 0, 0.75, pop) + ip(t, L[14].a, L[14].a + 1, 0, 0.3);
  const potWet = (t >= PLANT + 0.4 && t < DIG1) || (t >= POUR0 + 0.4 && t < DAYF3 + 0.5) ? 1 : 0;

  // ---- Chintu
  const KS = 0.8;
  let cx = C_POT, sit = false, cRaiseL = 8, cRaiseR = 8, cMouth: Mouth = 'smile', cLook: [number, number] = [0, 0], cBrows: Brows = 'normal', cTilt = 0, cHappy = false, tears = 0, walk = false;
  let held: 'none' | 'seed' | 'dry' = 'none', heldSide: -1 | 1 = 1, pour = false;
  if (hook) {
    cMouth = say('chintu', 'frown', 'open'); cBrows = 'worried'; cLook = [0, 0.8]; cTilt = -6; tears = (step % 8) / 8; held = 'dry'; heldSide = -1; cRaiseL = 38;
  } else if (t < PLANT + 0.2) {
    cLook = [1, -0.4]; cMouth = 'grin';
    if (t >= GIVE - 0.3) { cRaiseR = t < PLANT ? 50 : 20; }
    if (t >= GIVE + 0.35 && t < PLANT) held = 'seed';
  } else if (t < DIG1) {
    cLook = [0, 1]; cMouth = say('chintu', 'smile', 'grin'); cBrows = 'up'; cTilt = talking('chintu') ? (flap ? 4 : -4) : 0;
  } else if (t < SADW0) {
    const digging = (t >= DIG1 && t < DIG1 + 0.6) || (t >= DIG2 && t < DIG2 + 0.8) || (t >= DIG3 && t < DIG3 + 0.7);
    cLook = [0, 1]; cMouth = digging ? 'grin' : say('chintu', 'smile', 'grin'); cBrows = t >= L[6].a ? 'cross' : 'normal';
    if (digging) { cRaiseR = step % 2 ? 25 : 55; cRaiseL = 20; cTilt = 8; }
    if (t >= DIG3 + 0.7) { held = 'dry'; heldSide = -1; cRaiseL = 60; cMouth = 'o'; cBrows = 'up'; cLook = [-1, -0.2]; }
  } else if (t < WALKP0) {
    held = 'dry'; heldSide = -1;
    cx = ip(t, SADW0, SADW1 - 0.3, C_POT, SIT_X); walk = t < SADW1 - 0.3; sit = t >= SADW1 - 0.25;
    cMouth = 'frown'; cBrows = 'worried'; cLook = [0, 1]; cTilt = -7; cRaiseL = 40;
    if (t >= CROW_IN + 0.8) { cLook = [-1, -1]; cTilt = 0; }
    if (t >= DROP) { held = 'seed'; cRaiseL = 120; cMouth = 'o'; cBrows = 'up'; }
  } else if (t < DAYF2) {
    held = t < PLANT2 ? 'seed' : 'none'; heldSide = -1; cRaiseL = t < PLANT2 ? 40 : 8;
    cx = ip(t, WALKP0, WALKP1, SIT_X, C_POT); walk = t < WALKP1; cMouth = 'smile'; cLook = [1, 0.4];
    if (t >= FIX1 - 0.2 && t < FIX1 + 0.4) { cRaiseL = step % 2 ? 20 : 45; cLook = [-1, 1]; }
  } else if (t < DAYF3) {
    cLook = [0, 0.6]; cMouth = say('chintu', 'smile', 'open'); cBrows = 'normal';
    if (t >= POUR0 && t < POUR1) { pour = true; cRaiseR = 70; }
    else if (t >= POUR1) { cRaiseL = -30; cRaiseR = -30; cTilt = flap ? 5 : -5; cBrows = 'cross'; }
  } else if (t < DAYF4) {
    cx = t < SIT0 ? C_POT : ip(t, SIT0, SIT1 - 0.2, C_POT, PILE_X + 10); walk = t >= SIT0 && t < SIT1 - 0.2; sit = t >= SIT1 - 0.2;
    if (t >= FIX3 - 0.15 && t < FIX3 + 0.35) { cRaiseL = step % 2 ? 20 : 45; cLook = [-1, 1]; }
    else { cLook = [1, 0.2]; cMouth = say('chintu', 'smile', 'open'); cHappy = !talking('chintu') && sit; }
    cRaiseL = sit ? 30 : cRaiseL; cRaiseR = sit ? 30 : cRaiseR;
  } else {
    cx = PILE_X + 10; sit = t < SPROUT + 0.15;
    cLook = [1, 0]; cMouth = t >= SPROUT ? 'grin' : 'smile';
    if (t >= SPROUT + 0.15) { cRaiseL = 150; cRaiseR = 150; cBrows = 'up'; }
    if (ending) { cRaiseL = 20; cRaiseR = 20; cBrows = 'normal'; cMouth = say('chintu', 'grin', 'grin'); cHappy = !talking('chintu'); cLook = [1, -0.2]; }
  }
  const jumpUp = !hook && t >= SPROUT + 0.15 && t < SPROUT + 0.75 ? -70 * Math.sin(Math.PI * (t - SPROUT - 0.15) / 0.6) : 0;
  const kidY = 930 + (sit ? 95 * KS : 0) + jumpUp - (walk ? Math.abs(Math.sin(t * 7)) * 8 : 0);
  const handOf = (side: -1 | 1, raise: number, x: number, y: number) => {
    const [hx, hy] = kidHand(side, raise);
    return [x + hx * KS, y + hy * KS];
  };
  const cHeld = handOf(heldSide, heldSide < 0 ? cRaiseL : cRaiseR, cx, kidY);
  const cPour = handOf(1, cRaiseR, cx, kidY);

  // ---- Chinni (behind her pot; waters it every day)
  let nx = N_POT, nVis = !hook && t < CHINNI_OUT1, nRaiseL = 8, nRaiseR = 8, nLook: [number, number] = [-1, -0.3], nMouth: Mouth = 'smile', nWalk = false, nPour = false, nHeld = false, nHappy = false;
  const nPours: [number, number][] = [[PLANT + 0.3, PLANT + 1.5], [L[5].a + 0.4, L[5].a + 1.7], [L[6].a + 0.1, L[6].a + 1.2]];
  if (!hook) {
    if (t < PLANT + 0.2) { if (t >= GIVE - 0.3) nRaiseL = t < PLANT ? 50 : 20; nHeld = t >= GIVE + 0.35 && t < PLANT; }
    if (nPours.some(([a, b]) => t >= a && t < b)) { nPour = true; nRaiseL = 70; nLook = [-1, 1]; }
    if (t >= L[4].a && t < CHINNI_OUT0 && !nPour) { nLook = [-1, 0.6]; nMouth = 'o'; }
    if (t >= CHINNI_OUT0) { nx = ip(t, CHINNI_OUT0, CHINNI_OUT1, N_POT, 2150); nWalk = true; nLook = [1, 0]; }
    if (t >= CHINNI_IN0) { nVis = true; nx = ip(t, CHINNI_IN0, CHINNI_IN1, 2150, N_POT + 175); nWalk = t < CHINNI_IN1; nLook = [-1, 0]; nMouth = say('chinni', 'grin', 'open'); nRaiseL = t >= L[13].a ? (flap ? 120 : 110) : 30; nRaiseR = 30; nHappy = t >= L[14].a; }
  }
  const nY = 930 - (nWalk ? Math.abs(Math.sin(t * 9)) * 10 : 0);
  const nHand = handOf(-1, nRaiseL, nx, nY);

  // ---- Amma (gives the seeds, then goes inside)
  const aVis = !hook && t < AMMA_OUT1;
  const ax = t < AMMA_OUT0 ? 1030 : ip(t, AMMA_OUT0, AMMA_OUT1, 1030, 1720);
  const aRaise = t >= GIVE - 0.6 && t < GIVE + 0.4 ? 62 : 12;
  const aWalk = t >= AMMA_OUT0 && t < AMMA_OUT1;

  // ---- Kaaki (flips to face the kids, on the fence post)
  let crow: number[] | null = null, flying = false;
  if (!hook && t >= CROW_IN && t < CROW_IN + 0.8) { crow = quad(ease((t - CROW_IN) / 0.8), [-250, 150], [100, 300], PERCH); flying = true; }
  else if (!hook && t >= CROW_IN + 0.8) crow = PERCH;
  const nod = !hook && t >= L[11].a && t < L[11].e ? (flap ? 10 : -2) : 0;
  const beak = crow ? [crow[0] + 124 * 0.9, crow[1] - 30 * 0.9] : [0, 0];

  // ---- camera
  let cam = hook ? {x: 900, y: 680, z: ip(t, 0, CUT, 1.3, 1.38, Easing.linear)} : {x: 960, y: 560, z: 1.0};
  if (!hook) {
    cam = {
      x: kf(t, [[CUT, 1000], [SADW0, 1000], [SADW1, 720], [WALKP0, 720], [WALKP1, 900], [DAYF4, 900], [L[13].a, 1000]]),
      y: kf(t, [[CUT, 600], [SADW0, 600], [SADW1, 640], [WALKP0, 640], [WALKP1, 620], [DAYF4, 620], [L[13].a, 580], [TITLE, 600]]),
      z: kf(t, [[CUT, 1.06], [GIVE, 1.06], [DIG1 - 0.3, 1.06], [DIG1 + 0.3, 1.16], [CHINNI_OUT0, 1.16], [SADW1, 1.3], [CROW_IN, 1.3], [CROW_IN + 0.8, 1.22], [WALKP0, 1.22], [WALKP1, 1.12], [DAYF4, 1.12], [SPROUT, 1.2], [L[13].a, 1.08], [TITLE, 1.02]]),
    };
  }
  const camT = `translate(960,540) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const scene = (
    <g transform={camT}>
      <Yard t={t} dusk={dusk} night={night} sunP={sunP} />
      {aVis && (
        <g transform={`translate(${ax.toFixed(1)},930) scale(1) ${jit('amma', 1.2)}`}>
          <Amma raiseL={aRaise} raiseR={aRaise} mouth={say('amma', 'smile')} look={aWalk ? [1, 0] : [0, 0.5]} tilt={talking('amma') ? (flap ? -2 : 2) : 0} kick={aWalk ? kick(10) : 0} />
        </g>
      )}
      {/* seeds fly from Amma's hands to the kids */}
      {!hook && t >= GIVE - 0.1 && t < GIVE + 0.35 && ([[-1, C_POT, 50], [1, N_POT, 50]] as [-1 | 1, number, number][]).map(([sd, kx, r]) => {
        const [ahx, ahy] = ammaHand(sd, 62);
        const [khx, khy] = handOf(sd < 0 ? 1 : -1, r, kx, 930);
        const p = ip(t, GIVE - 0.1, GIVE + 0.35, 0, 1);
        const [x, y] = quad(p, [1030 + ahx, 930 + ahy], [(1030 + ahx + khx) / 2, 930 + ahy - 120], [khx, khy]);
        return <Seed key={sd} x={x} y={y} />;
      })}
      {nVis && (
        <g transform={`translate(${nx.toFixed(1)},${nY.toFixed(1)}) scale(${KS}) ${jit('chinni', 1.2)}`}>
          <Kid s={CHINNI} raiseL={nRaiseL} raiseR={nRaiseR} mouth={nMouth} look={nLook} kick={nWalk ? kick(14) : 0} happyEyes={nHappy && !talking('chinni')}
            tilt={talking('chinni') ? (flap ? 3 : -3) : 0} />
        </g>
      )}
      {nHeld && <Seed x={nHand[0]} y={nHand[1] + 10} />}
      {nPour && <Tumbler x={nHand[0]} y={nHand[1] - 10} tilt={-70} />}
      {nPour && <Water t={t} x0={nHand[0] - 30} y0={nHand[1] - 10} x1={N_POT} y1={POT_TOP - 6} />}
      <g transform={`translate(${cx.toFixed(1)},${kidY.toFixed(1)}) scale(${KS}) ${jit('kid', 1.2)}`}>
        <Kid s={CHINTU} raiseL={cRaiseL} raiseR={cRaiseR} mouth={cMouth} look={cLook} brows={cBrows} happyEyes={cHappy} sit={sit} tears={tears}
          kick={walk ? kick(9) : 0} tilt={cTilt + (talking('chintu') && !hook ? (flap ? 3 : -3) : 0)} />
      </g>
      {held !== 'none' && <Seed x={cHeld[0]} y={cHeld[1] + 10} dry={held === 'dry'} k={held === 'dry' ? 1.2 : 1} />}
      {pour && <Tumbler x={cPour[0]} y={cPour[1] - 10} tilt={70} />}
      {pour && <Water t={t} x0={cPour[0] + 30} y0={cPour[1] - 10} x1={C_POT} y1={POT_TOP - 6} />}
      {/* planting: the seeds fall into the pots */}
      {!hook && t >= PLANT && t < PLANT + 0.35 && <><Seed x={ip(t, PLANT, PLANT + 0.35, C_POT + 133, C_POT)} y={ip(t, PLANT, PLANT + 0.35, 760, POT_TOP - 6)} /><Seed x={ip(t, PLANT, PLANT + 0.35, N_POT - 133, N_POT)} y={ip(t, PLANT, PLANT + 0.35, 760, POT_TOP - 6)} /></>}
      {!hook && t >= PLANT2 - 0.3 && t < PLANT2 && <Seed x={ip(t, PLANT2 - 0.3, PLANT2, C_POT - 120, C_POT)} y={ip(t, PLANT2 - 0.3, PLANT2, 780, POT_TOP - 6)} />}
      {/* the seed Kaaki drops */}
      {!hook && t >= DROP && t < DROP + 0.35 && crow && <Seed x={ip(t, DROP, DROP + 0.35, beak[0], handOf(-1, 120, SIT_X, 930 + 95 * KS)[0])} y={ip(t, DROP, DROP + 0.35, beak[1], handOf(-1, 120, SIT_X, 930 + 95 * KS)[1] + 10, Easing.in(Easing.quad))} />}
      <Pile x={PILE_X} h={pileH} />
      <Pot x={C_POT} wet={potWet} />
      <Pot x={N_POT} wet={1} />
      <Sprout x={N_POT} k={chinniSprout} sway={sway} />
      <Sprout x={C_POT} k={chintuSprout} sway={-sway} />
      <Dirt t={t} t0={DIG1} dur={0.6} />
      <Dirt t={t} t0={DIG2} dur={0.8} />
      <Dirt t={t} t0={DIG3} dur={0.7} />
      {crow && (
        <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(-0.9,0.9) rotate(${-nod} 0 0) ${jit('crow', 2)}`}>
          <Crow wing={flying ? (step % 2 ? -40 : 30) : talking('kaaki') ? 6 : 0} beakOpen={talking('kaaki') && flap} look={0} />
        </g>
      )}
      {/* problem grows: dust puff on the pile; each right step: bright sparkle */}
      {[DIG1 + 0.5, DIG2 + 0.7, DIG3 + 0.6].map((d, j) => <Burst key={`d${j}`} t={t} t0={d} x={PILE_X} y={900 - PH[j + 1]} c={['#7A4A22', '#A9743F']} n={8} up size={0.6 + j * 0.2} />)}
      {[FIX1, FIX2, FIX3].map((f, j) => <Burst key={`f${j}`} t={t} t0={f} x={C_POT} y={POT_TOP - 60} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={8} size={0.8 + j * 0.15} />)}
      <Burst t={t} t0={SPROUT} x={C_POT} y={POT_TOP - 90} c={['#FFD21F', '#45CC5C', '#FFFFFF', '#FF4F6D']} n={12} size={1.3} />
    </g>
  );

  // ---- 'going back in time': paper clouds gather, cover the frame for 0.5 s, drift away onto the past
  const trOn = t >= TR0 && t < TR1;
  const k = t < HOLD0 ? ip(t, TR0, HOLD0, 0, 1) : t < HOLD1 ? 1 : ip(t, HOLD1, TR1, 1, 0);
  const ripple = 60 * k;
  const memoryTint = t >= CUT ? ip(t, HOLD1, HOLD1 + 2.0, 0.22, 0) : 0;
  const drift = (t - TR0) * 14;
  const CLOUDS: [number, number, number][] = [
    [-0.9, -0.75, 1.5], [0, -0.95, 1.7], [0.9, -0.75, 1.5], [-1, 0, 1.6], [1, 0, 1.6], [-0.9, 0.75, 1.5], [0, 0.95, 1.7], [0.9, 0.75, 1.5],
    [-0.45, -0.4, 1.9], [0.45, -0.4, 1.9], [-0.45, 0.4, 1.9], [0.45, 0.4, 1.9], [0, 0, 2.1],
  ];
  const transition = trOn ? (
    <g>
      <rect width={W} height={H} fill="#FFF6DC" opacity={ip(k, 0.55, 1, 0, 1)} />
      {CLOUDS.map(([dx, dy, sc], i) => {
        const out = 1 - k, dir = Math.hypot(dx, dy) || 1;
        const ccx = 960 + dx * 700 + (dx / dir || (i % 2 ? 1 : -1)) * out * 1500 + Math.sin(drift * 0.1 + i) * 10;
        const ccy = 540 + dy * 430 + (dy / dir) * out * 1000;
        return <Cloud key={i} x={ccx - 150 * (sc + 0.3)} y={ccy + 10 * sc} k={sc + 0.3} c={i % 3 === 0 ? '#EAF6FF' : '#FFFFFF'} />;
      })}
      {Array.from({length: 14}).map((_, i) => {
        const a = random(`sp${i}`) * Math.PI * 2 + drift * 0.02, d = 160 + random(`sd${i}`) * 420;
        return <Piece key={`s${i}`} d={ell(960 + Math.cos(a) * d * 1.4, 540 + Math.sin(a) * d * 0.8, 8, 8)} fill={['#FFD21F', '#FF7FB0', '#8FD8FF'][i % 3]} flat marker={false} opacity={ip(k, 0.6, 1, 0, 0.9)} />;
      })}
    </g>
  ) : null;

  return (
    <AbsoluteFill style={{backgroundColor: '#6EC1E8'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>
          {scene}
        </g>
        {lonelyK > 0 && <rect width={W} height={H} fill="#1E3A5F" opacity={0.24 * lonelyK} />}
        {memoryTint > 0 && <rect width={W} height={H} fill="#FFD9A0" opacity={memoryTint} />}
        {transition}
        <ChannelName tt={tReal} F={F} step={step} />
        {t >= TITLE && (
          <g transform={`translate(0,${ip(t, TITLE, TITLE + 0.5, -260, 0, Easing.out(Easing.back(1.6))).toFixed(1)}) ${jit('title', 1.5)}`}>
            <Piece d="M600,50 L1320,50 L1344,82 L1320,114 L1344,146 L1320,178 L600,178 L576,146 L600,114 L576,82 Z" fill="#FFF6DC" />
            <text x={960} y={150} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={84} fill="#E8262F" filter="url(#flat)">{title}</text>
          </g>
        )}
        {t >= CARD && t < END + 1 && <FollowCard t={t} t0={CARD} tap={TAP} step={step} />}
        <rect width={W} height={H} filter="url(#paper)" />
        <rect width={W} height={H} fill="url(#vig)" />
      </svg>
      <PausedAudio audio={audio} F={F} lines={timeLines(lines)} />
    </AbsoluteFill>
  );
};
