// "బుజ్జి చేసిన సాయం" (Bujji's Help) - daily story 2026-12-13, paper cut-out style of Tatayya.tsx / Chintu.tsx / LieBalloon.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-13/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'bujji' | 'kaaki';
export type BujjiLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type BujjiProps = {
  lines: BujjiLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: BujjiLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const bujjiDuration = (p: BujjiProps) => {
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
  mud?: number; drip?: number; towel?: boolean;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};
const CHINTU_WET: KidStyle = {...CHINTU, shirt: '#D92A22', shorts: '#2357C4'};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, holdL, holdR, bite, back, sweat = 0, mud = 0, drip = 0, towel}) => {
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
      {[-1, 1].map((sd) => (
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

// keyframes: [[time, value], …] eased between, held outside
const kf = (t: number, k: [number, number][]) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return ip(t, k[i - 1][0], k[i][0], k[i - 1][1], k[i][1]);
  return k[k.length - 1][1];
};

// ---------------------------------------------------------------- Bujji the puppy: feet at (0,0), faces LEFT, head near (-100,-150)
const PBROWN = '#B8743A', PEAR = '#7A4A22', PSNOUT = '#F0C890';
type PupLook = {wag?: number; ears?: 'up' | 'down'; mouth?: 'smile' | 'open' | 'sad' | 'chew'; happyEyes?: boolean; look?: [number, number]; legs?: number; tilt?: number};
const Puppy: React.FC<PupLook> = ({wag = 0, ears = 'up', mouth = 'smile', happyEyes, look = [-1, 0], legs = 0, tilt = 0}) => {
  const earRot = ears === 'down' ? 38 : 0;
  return (
    <g>
      <g transform={`rotate(${wag.toFixed(1)} 84 -108)`}>
        <Piece d="M78,-112 Q118,-150 126,-198 Q138,-196 136,-186 Q128,-140 92,-98 Z" fill={PBROWN} flat />
        <Piece d={ell(130, -196, 10, 12)} fill="#FFFFFF" flat marker={false} />
      </g>
      {[[-62, 1], [-26, -1], [40, -1], [72, 1]].map(([x, sd], i) => (
        <g key={i} transform={`rotate(${(legs * sd).toFixed(1)} ${x} -60)`}>
          <Piece d={rect(x - 13, -70, x + 13, -12)} fill={i % 2 ? '#A5652F' : PBROWN} flat marker={false} />
          <Piece d={ell(x - 4, -10, 20, 11)} fill={PSNOUT} flat marker={false} />
        </g>
      ))}
      <Piece d={ell(4, -88, 98, 50)} fill={PBROWN}>
        <path d={ell(40, -104, 34, 20)} fill="#8C5426" opacity={0.6} />
      </Piece>
      <Piece d={ell(-58, -82, 30, 36)} fill="#FFF6E6" flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} -70 -110)`}>
        {/* far ear: just its tip shows behind the top of the head */}
        <g transform={`rotate(${-earRot * 0.6} -96 -198)`}><Piece d="M-110,-204 Q-96,-222 -80,-204 Q-88,-176 -104,-178 Z" fill={PEAR} flat marker={false} /></g>
        {/* neck joins the head to the body */}
        <Piece d={ell(-62, -118, 36, 42)} fill={PBROWN} flat marker={false} />
        {/* skull + long muzzle (side view, facing left) */}
        <Piece d={ell(-98, -160, 58, 50)} fill={PBROWN} />
        <Piece d="M-120,-150 Q-152,-158 -184,-146 Q-198,-126 -180,-112 Q-150,-102 -118,-116 Z" fill={PSNOUT} flat marker={false} />
        <Piece d={ell(-188, -138, 12, 10)} fill="#1E1A1A" flat marker={false}>
          <path d={ell(-191, -141, 3.5, 2.5)} fill="#FFF" />
        </Piece>
        {happyEyes ? (
          <Line d="M-136,-170 Q-122,-186 -106,-170" w={7} />
        ) : (
          <Piece d={ell(-122, -172, 13, 15)} fill="#FFFDF4" flat marker={false}>
            <path d={ell(-123 + look[0] * 4, -171 + look[1] * 5, 8, 10)} fill="#1E1A1A" />
            <path d={ell(-125 + look[0] * 4, -175 + look[1] * 5, 3, 3)} fill="#FFF" />
          </Piece>
        )}
        <Line d={ears === 'down' ? 'M-138,-194 L-110,-188' : 'M-138,-192 Q-124,-200 -108,-194'} w={5} c="#5B3A1E" />
        {mouth === 'open' ? (
          <Piece d={ell(-160, -110, 16, 13)} fill="#7A1E2A" flat marker={false}><path d={ell(-158, -102, 10, 7)} fill="#FF7A8A" /></Piece>
        ) : mouth === 'chew' ? (
          <Piece d={ell(-164, -112, 14, 8)} fill="#E8A84A" flat marker={false} />
        ) : mouth === 'sad' ? (
          <Line d="M-176,-108 Q-160,-120 -144,-108" w={5} />
        ) : (
          <>
            <Line d="M-180,-118 Q-162,-104 -146,-116" w={5} />
            <Piece d={ell(-160, -104, 8, 9)} fill="#FF7A8A" flat marker={false} />
          </>
        )}
        {/* near ear: hangs from the back of the head, behind the eye; flattens back when scared */}
        <g transform={`rotate(${-earRot} -72 -200)`}>
          <Piece d="M-86,-206 Q-66,-214 -52,-200 Q-38,-150 -50,-116 Q-62,-102 -74,-118 Q-90,-156 -86,-206 Z" fill={PEAR} flat />
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- props
const STONE_C = ['#9AA0A8', '#7D848E', '#B4B9BF'];
const PILE: [number, number][] = [[-27, 0], [27, 0], [0, 1], [-81, 0], [81, 0], [-54, 1], [54, 1], [0, 2], [-135, 0], [135, 0], [-108, 1], [108, 1], [-54, 2], [54, 2], [0, 3]];
const Stone: React.FC<{x: number; y: number; k?: number; i?: number}> = ({x, y, k = 1, i = 0}) => (
  <Piece d={ell(x, y, 30 * k, 23 * k, (i * 37) % 50 - 25)} fill={STONE_C[i % 3]} flat>
    <path d={ell(x - 9 * k, y - 8 * k, 9 * k, 5 * k, -20)} fill="#FFFFFF" opacity={0.35} />
  </Piece>
);
const Pile: React.FC<{x: number; n: number; swell: number}> = ({x, n, swell}) => (
  <g transform={`translate(${x},0) scale(${(1 + swell * 0.08).toFixed(3)}) translate(${-x},0)`}>
    {PILE.map(([dx, row], i) => {
      const s = Math.max(0, Math.min(1, n - i));
      if (s <= 0.01) return null;
      const k = pop(s);
      return <g key={i} transform={`translate(${x + dx},${928 - 22 - row * 40}) scale(${k.toFixed(3)})`}><Stone x={0} y={0} i={i} /></g>;
    })}
  </g>
);
const Biscuit: React.FC<{bite?: boolean}> = ({bite}) => (
  <Piece d={ell(0, 0, 30, 24)} fill="#E8A84A" flat marker={false}>
    {[[-12, -6], [8, -10], [10, 8], [-8, 9]].map(([x, y], i) => <path key={i} d={ell(x, y, 3.5, 3.5)} fill="#A5652F" />)}
    {bite && <path d={ell(26, -8, 14, 14)} fill="#2B3A7A" />}
  </Piece>
);
const Kite: React.FC<{rot: number}> = ({rot}) => (
  <g transform={`rotate(${rot.toFixed(1)})`}>
    <Line d="M0,90 Q-30,140 10,180 Q40,220 0,260" w={4} c="#FFFFFF" />
    {[150, 200, 245].map((y, i) => <Piece key={y} d={`M${(i % 2 ? 6 : -4)},${y} l-18,-10 l0,20 Z M${(i % 2 ? 6 : -4)},${y} l18,-10 l0,20 Z`} fill={['#FF3B30', '#2FB4FF', '#45CC5C'][i]} flat marker={false} />)}
    <Piece d="M0,-80 L58,0 L0,90 L-58,0 Z" fill="#FFD21F">
      <path d="M0,-80 L58,0 L0,0 Z" fill="#FF3B30" />
      <path d="M0,0 L-58,0 L0,90 Z" fill="#2FB4FF" />
      <path d="M0,-80 L0,90 M-58,0 L58,0" stroke="#7A4A22" strokeWidth={4} />
    </Piece>
  </g>
);
const Cart: React.FC<{x: number; night?: boolean}> = ({x, night}) => (
  <g>
    <Line d={`M${x + 170},760 L${x + 300},700`} w={12} c="#7A4A22" />
    <Piece d={rect(x - 180, 700, x + 180, 780)} fill="#C98A3E">
      <path d={`M${x - 180},728 L${x + 180},728 M${x - 180},756 L${x + 180},756`} stroke="#A86E30" strokeWidth={5} />
    </Piece>
    {[[-110, '#FF3B30'], [-30, '#45CC5C'], [50, '#FF8A1F'], [125, '#7A4FD6']].map(([dx, c], i) => (
      <Piece key={i} d={`M${x + (dx as number) - 48},702 Q${x + (dx as number)},${night ? 650 : 630} ${x + (dx as number) + 48},702 Z`} fill={c as string} flat />
    ))}
    {[-120, 120].map((dx) => (
      <Piece key={dx} d={ell(x + dx, 850, 62, 62)} fill="#8A5A36">
        <path d={ell(x + dx, 850, 40, 40)} fill="#C98A3E" />
        <path d={`M${x + dx - 40},850 L${x + dx + 40},850 M${x + dx},810 L${x + dx},890`} stroke="#8A5A36" strokeWidth={6} />
      </Piece>
    ))}
  </g>
);

// ---------------------------------------------------------------- the street: home (150-850, gate 980) ... morning street (stones, cart 2720) ... night lane (lamp 3700, cart 4330)
const HOME_X = 500, GATE_X = 980, CH_M = 1650, PILE_M = 2010, BUJ_M = 2290, CART_X = 2720;
const LAMP_X = 3700, CH_N = 3640, PILE_N = 3930, CART2_X = 4330, PEEK_X = 4200, MEET_X = 3830;
const PERCH = [LAMP_X, 418];
const HOUSES: [number, string, string][] = [[1250, '#FFC79A', '#D8A13A'], [2050, '#9FE0FF', '#FF5A2E'], [2450, '#FFB3C7', '#F2413A'], [3150, '#C9F2A8', '#FF8A2A'], [3500, '#FFE47A', '#D8401E'], [4000, '#FFC79A', '#F2413A'], [4600, '#B9C8FF', '#FF5A2E']];
const World: React.FC<{t: number; dusk: number; night: number; lamp: number}> = ({t, dusk, night, lamp}) => (
  <g>
    <rect x={-600} y={-300} width={6000} height={1700} fill="url(#sky)" />
    <rect x={-600} y={-300} width={6000} height={1700} fill="url(#dusk)" opacity={dusk * (1 - night)} />
    <rect x={-600} y={-300} width={6000} height={1700} fill="url(#nightsky)" opacity={night} />
    <rect x={-600} y={-300} width={6000} height={1700} fill="url(#mkbg)" />
    {dusk < 0.9 && night < 0.5 && <Piece d={ell(2900, 150, 80, 80)} fill="#FFD21F" opacity={1 - dusk} />}
    {night > 0.05 && (
      <g opacity={night}>
        <Piece d={ell(4500, 150, 62, 62)} fill="#FFF3C4" flat />
        <path d={ell(4528, 136, 54, 54)} fill="#22306A" />
        {Array.from({length: 26}).map((_, i) => (
          <path key={i} d={ell(-200 + random(`stx${i}`) * 5200, 40 + random(`sty${i}`) * 380, 4, 4)} fill="#FFF8D0" opacity={0.5 + 0.5 * ((Math.floor(t * 3) + i) % 3 === 0 ? 1 : 0.4)} />
        ))}
      </g>
    )}
    {night < 0.95 && [[200, 170, 0.8], [1300, 230, 0.6], [2300, 150, 0.75], [3500, 260, 0.55], [4300, 200, 0.7]].map(([x, y, k], i) => (
      <Cloud key={i} x={x + ((t * (12 + i * 4)) % 300)} y={y} k={k} c={dusk > 0.5 ? '#FFD9B8' : '#FFFFFF'} />
    ))}
    <Piece d="M-600,760 C-200,620 300,650 700,720 C1100,610 1600,620 2000,710 C2400,610 2900,620 3300,700 C3700,620 4100,640 4400,700 C4800,630 5100,650 5400,700 L5400,900 L-600,900 Z" fill="#7ED957" flat />
    {HOUSES.map(([x, wall, roof], i) => (
      <g key={i}>
        <Piece d={rect(x, 600, x + 260, 880)} fill={wall} flat>
          <path d={rect(x + 100, 740, x + 160, 880)} fill="#6B4226" />
          <path d={rect(x + 30, 660, x + 80, 710)} fill="#2FB4FF" />
          <path d={rect(x + 180, 660, x + 230, 710)} fill="#2FB4FF" />
        </Piece>
        <Piece d={`M${x - 26},${612} L${x + 130},${500} L${x + 286},${612} Z`} fill={roof} flat />
      </g>
    ))}
    <Piece d={`M-600,860 ${zig(-600, 5400, 860, 18, 130)} L5400,1400 L-600,1400 Z`} fill="#45CC5C" />
    <Piece d="M-600,935 Q2400,915 5400,935 L5400,1020 Q2400,1040 -600,1020 Z" fill="#E0A15C" flat />
    {/* home: Chintu's house + fence + gate */}
    <Piece d={rect(HOME_X - 350, 470, HOME_X + 350, 912)} fill="#FFE47A"><path d={rect(HOME_X - 350, 470, HOME_X + 350, 912)} fill="url(#mkbg)" /></Piece>
    <Piece d={`M${HOME_X - 410},496 L${HOME_X},300 L${HOME_X + 410},496 Z`} fill="#FF5A2E">
      {[360, 410, 460].map((y) => {
        const hw = ((y - 300) / 196) * 410 - 20;
        return <path key={y} d={`M${HOME_X - hw},${y} L${HOME_X + hw},${y}`} stroke="#D8401E" strokeWidth={6} />;
      })}
    </Piece>
    <Piece d={rect(HOME_X - 70, 640, HOME_X + 70, 912)} fill="#8A5A36" flat><path d={ell(HOME_X + 50, 780, 7, 7)} fill="#FFD21F" /></Piece>
    <Piece d={rect(870, 800, 1330, 816)} fill="#A86E30" flat />
    <Piece d={rect(870, 846, 1330, 862)} fill="#A86E30" flat />
    {Array.from({length: 10}).map((_, i) => {
      const x = 880 + i * 48;
      if (x > 930 && x < 1060) return null;
      return <Piece key={i} d={`M${x},880 L${x},780 L${x + 14},760 L${x + 28},780 L${x + 28},880 Z`} fill="#C98A3E" flat />;
    })}
    <Piece d={`M${GATE_X + 85},880 L${GATE_X + 85},780 L${GATE_X + 150},800 L${GATE_X + 150},895 Z`} fill="#C98A3E" flat />
    {/* a tree by the street */}
    <Piece d="M1500,930 C1510,760 1500,640 1470,560 L1530,552 C1550,640 1560,760 1580,930 Z" fill="#8A5A36" />
    {[[1525, 460, 200, 130, '#178F3A'], [1400, 520, 110, 80, '#1FAE45'], [1650, 510, 120, 85, '#1FAE45']].map(([x, y, rx, ry, c], i) => (
      <Piece key={i} d={ell(x as number, y as number, rx as number, ry as number)} fill={c as string} />
    ))}
    {/* lamp post */}
    <Piece d={rect(LAMP_X - 12, 430, LAMP_X + 12, 930)} fill="#3A3A48" />
    <Piece d={rect(LAMP_X - 30, 900, LAMP_X + 30, 932)} fill="#3A3A48" flat />
    <Line d={`M${LAMP_X},450 Q${LAMP_X + 60},420 ${LAMP_X + 100},452`} w={12} c="#3A3A48" />
    <Piece d={`M${LAMP_X + 72},452 L${LAMP_X + 128},452 L${LAMP_X + 116},490 L${LAMP_X + 84},490 Z`} fill="#3A3A48" flat />
    <Piece d={ell(LAMP_X + 100, 496, 18, 10)} fill={lamp > 0.1 ? '#FFF3A0' : '#D8DDE5'} flat marker={false} />
  </g>
);

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const CUT = L[2].a + (L[2].cutAt ?? 1.27);             // hook -> morning, inside the narrator's pause after "ఎందుకిలా జరిగింది?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const THROW = [L[3].a + 0.45, L[5].a + 1.3, L[6].a + 0.95];   // three stones (mistakes)
  const LAND = THROW.map((x) => x + 0.45);
  const HIDE0 = L[7].a + 0.1, HIDE1 = L[7].a + 1.3;      // Bujji runs under the cart
  const EVE = L[7].a + 1.8;                              // "సాయంత్రం" - evening, kite
  const SNAP = L[7].a + 2.75;                            // kite string snaps
  const RUN0 = L[7].a + 3.0, RUN1 = L[7].e + 0.1;        // chases the kite into the dark lanes
  const SAD0 = L[8].a;                                   // alone
  const CROW_IN = L[9].a - 0.8;
  const PEEK = L[9].a + 2.2;                             // Bujji peeks out from behind the cart
  const DROP = L[10].a + 0.45;                           // fix 1: drops the stones
  const OUT0 = L[11].a + 0.2, OUT1 = L[11].a + 1.4;      // Bujji comes to the biscuit
  const FIX = [DROP + 0.2, L[11].a + 0.55, L[12].a + 0.1];
  const WALK0 = L[13].a + 0.1, HOMECUT = L[13].a + 1.5, WALK1 = L[13].e + 0.3;   // Bujji leads him home
  const HUG = L[14].a + 0.1;
  const TITLE = L[15].a + 0.3;
  const CARD = L[16].a - 0.3, TAP = L[16].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, THROW, LAND, HIDE0, HIDE1, EVE, SNAP, RUN0, RUN1, SAD0, CROW_IN, PEEK, DROP, OUT0, OUT1, FIX, WALK0, HOMECUT, WALK1, HUG, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const Bujji: React.FC<BujjiProps> = ({lines, audio, title = 'బుజ్జి చేసిన సాయం'}) => {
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
  const {CUT, HOLD0, HOLD1, TR0, TR1, THROW, LAND, HIDE0, HIDE1, EVE, SNAP, RUN0, RUN1, SAD0, CROW_IN, PEEK, DROP, OUT0, OUT1, FIX, WALK0, HOMECUT, WALK1, HUG, TITLE, CARD, TAP, END} = T;

  const hook = t < CUT;
  const morning = !hook && t < EVE;
  const evening = t >= EVE && t < RUN1;
  const lane = !hook && t >= RUN1 && t < HOMECUT;
  const home = t >= HOMECUT;

  // ---- sky
  const dusk = hook ? 1 : morning ? 0 : 1;
  const night = hook ? 1 : morning ? 0 : t < RUN0 ? 0 : ip(t, RUN0, RUN1, 0, 1);
  const lampOn = night > 0.5 ? (hook && step % 7 === 0 ? 0.35 : 1) : 0;
  const lonelyK = kf(t, [[SAD0, 0], [SAD0 + 0.8, 1], [CROW_IN + 1.0, 1], [PEEK, 0]]) * (lane ? 1 : 0);

  // ---- Chintu
  const KS = 0.8;
  let cx = CH_N;
  if (morning) cx = CH_M;
  else if (evening) cx = t < RUN0 ? 1900 : ip(t, RUN0, RUN1, 1900, CH_N, Easing.inOut(Easing.quad));
  else if (lane) cx = t < WALK0 ? CH_N : ip(t, WALK0, HOMECUT, CH_N, 3000, Easing.linear);
  else if (home) cx = ip(t, HOMECUT, WALK1, 1750, 1190, Easing.out(Easing.quad));
  const running = evening && t >= RUN0 && t < RUN1;
  const walking = (lane && t >= WALK0) || (home && t < WALK1);
  const throwR = (i: number) => kf(t, [[THROW[i] - 0.4, 20], [THROW[i] - 0.12, 168], [THROW[i], 72], [THROW[i] + 0.45, 20]]);
  let cRaiseL = 8, cRaiseR = 8, cMouth: Mouth = 'smile', cLook: [number, number] = [0, 0], cBrows: Brows = 'normal', cTilt = 0, cHappy = false;
  let holdStone = false, holdBiscuit = false;
  const shivering = hook || (lane && t >= RUN1 && t < CROW_IN + 0.8);
  if (hook) {
    cRaiseL = -24; cRaiseR = -24; cBrows = 'worried'; cMouth = say('chintu', 'frown', 'worried');
    cLook = [Math.sin(t * 2.2) > 0 ? -1 : 1, -0.3]; cTilt = Math.sin(t * 2.2) > 0 ? -5 : 5; holdStone = true;
    if (talking('chintu')) { cMouth = flap ? 'open' : 'o'; cBrows = 'up'; }
  } else if (morning) {
    cLook = [1, 0]; cMouth = say('chintu', 'grin', 'open');
    if (t >= THROW[0] - 0.4 && t < THROW[2] + 0.45) cRaiseR = Math.max(throwR(0), throwR(1), throwR(2));
    holdStone = THROW.some((x) => t >= x - 0.6 && t < x);
    if (t >= L[6].a && t < L[6].a + 0.7) { cHappy = true; cTilt = flap ? 4 : -4; }
    if (t >= HIDE0) { cMouth = 'grin'; cLook = [1, 0.2]; }
  } else if (evening) {
    if (t < SNAP) { cRaiseR = 150; cLook = [0.7, -1]; cMouth = 'grin'; }
    else if (t < RUN0) { cRaiseR = 165; cRaiseL = 150; cLook = [1, -1]; cMouth = 'open'; cBrows = 'up'; }
    else { cRaiseR = 150; cRaiseL = 40; cLook = [1, -1]; cMouth = 'o'; cBrows = 'up'; }
  } else if (lane) {
    holdStone = t < DROP;
    if (t < SAD0) { cRaiseL = -24; cRaiseR = -24; cBrows = 'worried'; cMouth = 'worried'; cLook = [Math.sin(t * 3) > 0 ? -1 : 1, 0]; }
    else if (t < CROW_IN + 0.4) { cRaiseL = -30; cRaiseR = -30; cBrows = 'worried'; cMouth = say('chintu', 'frown', 'worried'); cLook = [0, 1]; cTilt = -7; }
    else if (t < PEEK) { cLook = [0.6, -1]; cBrows = 'worried'; cMouth = 'o'; }
    else if (t < L[10].a) { cLook = [1, 0.3]; cBrows = 'up'; cMouth = 'o'; }
    else if (t < L[11].a) { cLook = [1, 0.3]; cBrows = 'worried'; cMouth = say('chintu', 'worried'); cRaiseR = t < DROP ? 60 : 12; }
    else if (t < FIX[2] + 0.2) { cLook = [1, 0.4]; cMouth = say('chintu', 'smile', 'open'); cRaiseR = 70; holdBiscuit = t < FIX[2]; }
    else { cHappy = true; cMouth = 'grin'; cLook = [1, 0.4]; }
    if (t >= WALK0) { cHappy = false; cMouth = 'smile'; cLook = [-1, 0.4]; }
  } else if (home) {
    cMouth = say('chintu', 'grin', 'open'); cLook = [-1, 0.5]; cHappy = !talking('chintu') && t >= HUG;
    if (t >= HUG) { cRaiseL = 46; cTilt = -6; }
  }
  const kidY = 930 - (running ? Math.abs(Math.sin(t * 13)) * 16 : walking ? Math.abs(Math.sin(t * 7)) * 8 : 0);
  const shiver = shivering ? (step % 2 ? 3 : -3) : 0;
  const handR = (raise: number) => [70 + 125 * Math.sin((raise * Math.PI) / 180), -285 + 125 * Math.cos((raise * Math.PI) / 180)];
  const hR = handR(cRaiseR);
  const handW = [cx + KS * hR[0], kidY + KS * hR[1]];

  // ---- Bujji
  const BS = 0.85;
  let bx = BUJ_M, bVis = false, bFlip = false, bEars: 'up' | 'down' = 'up', bMouth: 'smile' | 'open' | 'sad' | 'chew' = 'smile', bHappy = false, bLegs = 0, bWag = 0, bLook: [number, number] = [-1, 0], bY = 930;
  const wagFast = step % 2 ? 22 : -18, wagSlow = (Math.floor(step / 2) % 2 ? 8 : -6);
  const bTalk = talking('bujji');
  if (morning) {
    bVis = true;
    const hits = LAND.filter((x) => t >= x).length;
    bx = BUJ_M + hits * 34;
    bWag = hits ? 0 : wagFast;
    bEars = hits ? 'down' : 'up';
    bMouth = hits ? (bTalk ? 'open' : 'sad') : 'smile';
    if (LAND.some((x) => t >= x && t < x + 0.25)) bY = 930 - 26;
    if (t >= HIDE0) {
      bx = ip(t, HIDE0, HIDE1, BUJ_M + 3 * 34, CART_X, Easing.inOut(Easing.quad));
      bFlip = t < HIDE1; bLegs = t < HIDE1 ? kick(24) : 0; bLook = [-1, 0.3];
      if (t < HIDE1) bY -= Math.abs(Math.sin(t * 14)) * 12;
    }
  } else if (lane) {
    if (t >= PEEK) {
      bVis = true; bx = PEEK_X; bEars = 'down'; bMouth = 'sad'; bLook = [-1, 0];
      if (t >= L[10].a + 0.8) { bEars = 'up'; bMouth = 'smile'; bWag = wagSlow; }
      if (t >= OUT0) { bx = ip(t, OUT0, OUT1, PEEK_X, MEET_X, Easing.inOut(Easing.quad)); bLegs = t < OUT1 ? kick(16) : 0; bWag = wagFast; }
      if (t >= FIX[1] + 0.6 && t < FIX[2]) { bMouth = 'chew'; bLook = [-1, -0.6]; }
      if (bTalk) { bMouth = flap ? 'open' : 'smile'; bHappy = true; bWag = wagFast; bY = 930 - (flap ? 14 : 0); }
      else if (t >= FIX[2]) { bHappy = true; bWag = wagFast; }
      if (t >= WALK0) { bx = ip(t, WALK0, HOMECUT, MEET_X, 3160, Easing.linear); bLegs = kick(18); bWag = wagFast; bHappy = false; bMouth = 'open'; bLook = [-1, 0]; }
    }
  } else if (home) {
    bVis = true; bx = ip(t, HOMECUT, WALK1 - 0.3, 1560, 1010, Easing.out(Easing.quad)); bLegs = t < WALK1 - 0.3 ? kick(18) : 0; bWag = wagFast; bMouth = 'open'; bLook = [1, -1];
    if (t >= HUG) { bHappy = true; bMouth = 'smile'; }
  }

  // ---- stone piles (the problem grows / shrinks)
  const nM = kf(t, [[LAND[0], 0], [LAND[0] + 0.3, 3], [LAND[1], 3], [LAND[1] + 0.3, 8], [LAND[2], 8], [LAND[2] + 0.35, 15]]);
  const swellM = LAND.reduce((s, x) => s + (t >= x && t < x + 0.4 ? Math.sin(((t - x) / 0.4) * Math.PI) : 0), 0);
  const nN = hook ? 15 : kf(t, [[FIX[0], 15], [FIX[0] + 0.4, 8], [FIX[1], 8], [FIX[1] + 0.4, 3], [FIX[2], 3], [FIX[2] + 0.4, 0]]);

  // ---- flying stones
  const flying = THROW.map((x, i) => {
    if (t < x || t >= LAND[i]) return null;
    const u = (t - x) / 0.45;
    const [px, py] = quad(u, [CH_M + KS * handR(72)[0], 930 + KS * handR(72)[1]], [(CH_M + PILE_M) / 2 + 60, 520], [PILE_M, 900 - [0, 40, 80][i]]);
    return <Stone key={i} x={px} y={py} i={i + 4} />;
  });

  // ---- kite
  let kite: number[] | null = null;
  if (evening) {
    kite = t < SNAP ? [2120 + Math.sin(t * 2.4) * 30, 290 + Math.sin(t * 3.1) * 16, Math.sin(t * 2.4) * 8] : [ip(t, SNAP, RUN1, 2120, 3900), ip(t, SNAP, RUN1, 290, 140), ip(t, SNAP, RUN1, 0, 60)];
  }

  // ---- crow
  let crow: number[] | null = null, cFlying = false;
  if (lane && t >= CROW_IN && t < CROW_IN + 0.8) { crow = quad(ease((t - CROW_IN) / 0.8), [LAMP_X + 900, 0], [LAMP_X + 400, 100], PERCH); cFlying = true; }
  else if (lane && t >= CROW_IN + 0.8) crow = PERCH;
  const pointing = lane && t >= PEEK - 0.3 && t < L[10].a + 0.4;

  // ---- camera
  let cam = {x: 3740, y: 690, z: ip(t, 0, CUT, 1.3, 1.4, Easing.linear)};
  if (morning) cam = {x: kf(t, [[CUT, 1980], [HIDE0, 1980], [HIDE1, 2200]]), y: 610, z: kf(t, [[CUT, 1.1], [L[5].a, 1.1], [L[5].a + 1.0, 1.16], [HIDE0, 1.16], [HIDE1, 1.08]])};
  else if (evening) cam = {x: t < RUN0 ? 1950 : ip(t, RUN0, RUN1, 1950, 3720), y: 540, z: t < RUN0 ? 1.06 : ip(t, RUN0, RUN1, 1.06, 1.14)};
  else if (lane) {
    cam = {
      x: kf(t, [[RUN1, 3720], [SAD0, 3720], [SAD0 + 1.2, 3660], [CROW_IN, 3660], [CROW_IN + 0.8, 3900], [WALK0, 3900], [HOMECUT, 3300]]),
      y: kf(t, [[RUN1, 640], [SAD0, 640], [SAD0 + 1.2, 690], [CROW_IN, 690], [CROW_IN + 0.8, 600]]),
      z: kf(t, [[RUN1, 1.14], [SAD0, 1.14], [SAD0 + 1.2, 1.32], [CROW_IN, 1.32], [CROW_IN + 0.8, 1.02], [OUT1, 1.02], [FIX[2], 1.14], [WALK0, 1.14], [HOMECUT, 1.1]]),
    };
  } else if (home) cam = {x: ip(t, HOMECUT, WALK1, 1350, 1100), y: 600, z: 1.1 + ip(t, HUG, CARD, 0, 0.08, Easing.linear)};
  const camT = `translate(960,540) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const chintuEl = (
    <g transform={`translate(${(cx + shiver).toFixed(1)},${kidY.toFixed(1)}) scale(${KS}) ${jit('kid', 1.2)}`}>
      <Kid s={CHINTU} raiseL={cRaiseL} raiseR={cRaiseR} kick={running ? kick(18) : walking ? kick(9) : 0} mouth={cMouth} look={cLook}
        brows={cBrows} tilt={cTilt + (talking('chintu') && !shivering ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
      {holdStone && <Stone x={hR[0]} y={hR[1] + 8} k={0.8} i={1} />}
      {holdStone && (hook || lane) && <Stone x={hR[0] + 22} y={hR[1] - 6} k={0.7} i={2} />}
      {holdBiscuit && <g transform={`translate(${hR[0] + 10},${hR[1] - 4})`}><Biscuit bite={t >= FIX[1] + 0.6} /></g>}
    </g>
  );
  const bujjiEl = bVis && (
    <g transform={`translate(${bx.toFixed(1)},${bY.toFixed(1)}) scale(${bFlip ? -BS : BS},${BS}) ${jit('bj', 1.2)}`}>
      <Puppy wag={bWag} ears={bEars} mouth={bMouth} happyEyes={bHappy} look={bLook} legs={bLegs} tilt={bTalk ? (flap ? -6 : 4) : home && t >= HUG ? -10 : 0} />
    </g>
  );
  // dropped stones fall from his hand
  const dropEl = lane && t >= DROP && t < DROP + 0.5 && [0, 1].map((i) => {
    const u = (t - DROP) / 0.35;
    return <Stone key={i} x={handW[0] + i * 20} y={Math.min(905, handW[1] + 380 * u * u)} k={0.8} i={i + 1} />;
  });

  const scene = (
    <g transform={camT}>
      <World t={t} dusk={dusk} night={night} lamp={lampOn} />
      {/* behind the carts: hidden Bujji */}
      {morning && t >= HIDE1 && bujjiEl}
      {lane && t < OUT0 + 0.3 && bujjiEl}
      <Cart x={CART_X} />
      <Cart x={CART2_X} night />
      {/* night: darken the set, then the warm light of the lamp and the lit windows at home */}
      {night > 0.01 && <rect x={-600} y={-300} width={6000} height={1700} fill="#0A1238" opacity={0.42 * night} />}
      {dusk > 0.01 && night < 0.99 && <rect x={-600} y={-300} width={6000} height={1700} fill="#FF8A3A" opacity={0.1 * dusk * (1 - night)} />}
      {lampOn > 0 && (
        <g opacity={lampOn * night}>
          <path d={`M${LAMP_X + 80},498 L${LAMP_X + 120},498 L${LAMP_X + 360},935 L${LAMP_X - 160},935 Z`} fill="#FFE58A" opacity={0.22} />
          <path d={ell(LAMP_X + 100, 935, 280, 40)} fill="#FFE58A" opacity={0.3} />
          <path d={ell(LAMP_X + 100, 496, 40, 26)} fill="#FFF3A0" opacity={0.7} />
        </g>
      )}
      {night > 0.5 && [[HOME_X - 260, 600], [HOME_X + 140, 600]].map(([x, y], i) => (
        <Piece key={i} d={rect(x, y, x + 120, y + 110)} fill="#FFD25A" flat>
          <path d={`M${x + 60},${y} L${x + 60},${y + 110} M${x},${y + 55} L${x + 120},${y + 55}`} stroke="#8A5A36" strokeWidth={8} />
        </Piece>
      ))}
      {morning && <Pile x={PILE_M} n={nM} swell={swellM} />}
      {(hook || lane) && <Pile x={PILE_N} n={nN} swell={0} />}
      {kite && (
        <g>
          {t < SNAP && <Line d={`M${handW[0].toFixed(0)},${handW[1].toFixed(0)} Q${(handW[0] + 120).toFixed(0)},${(handW[1] - 120).toFixed(0)} ${kite[0].toFixed(0)},${(kite[1] + 90).toFixed(0)}`} w={3} c="#FFFFFF" />}
          {t >= SNAP && <Line d={`M${kite[0].toFixed(0)},${(kite[1] + 90).toFixed(0)} q-40,80 -10,160`} w={3} c="#FFFFFF" />}
          <g transform={`translate(${kite[0].toFixed(1)},${kite[1].toFixed(1)}) scale(0.9) ${jit('kite', 2)}`}><Kite rot={kite[2]} /></g>
        </g>
      )}
      {!(morning && t >= HIDE1) && !(lane && t < OUT0 + 0.3) && bujjiEl}
      {chintuEl}
      {flying}
      {dropEl}
      {crow && (
        <g transform={`translate(${crow[0].toFixed(1)},${(crow[1] - 50).toFixed(1)}) scale(${cFlying ? 0.8 : -0.8},0.8) ${jit('crow', 2)}`}>
          <Crow wing={cFlying ? (step % 2 ? -40 : 30) : pointing ? -70 : talking('kaaki') ? 6 : 0} beakOpen={talking('kaaki') && flap} look={pointing ? -1 : 0} />
        </g>
      )}
      {/* stone hits and the bright sparkles of each fix */}
      {LAND.map((x, i) => <Burst key={`l${i}`} t={t} t0={x} x={PILE_M} y={900} c={['#9AA0A8', '#E0A15C']} n={8} up size={0.7 + i * 0.2} />)}
      <Burst t={t} t0={SNAP} x={2120} y={380} c={['#FFFFFF', '#FFD21F']} n={6} size={0.6} />
      {FIX.map((f, j) => <Burst key={j} t={t} t0={f} x={PILE_N} y={820} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={8} size={0.8 + j * 0.2} />)}
      {home && t >= HUG && t < HUG + 3 && [0, 1, 2].map((i) => {
        const ph = ((t - HUG) * 0.6 + i / 3) % 1;
        return (
          <g key={i} transform={`translate(${1100 + (i - 1) * 70},${(640 - ph * 160).toFixed(1)})`}>
            <Piece d="M0,0 C-20,-24 -44,0 0,30 C44,0 20,-24 0,0 Z" fill="#FF4F6D" flat marker={false} opacity={ph < 0.8 ? 1 : (1 - ph) * 5} />
          </g>
        );
      })}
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
    <AbsoluteFill style={{backgroundColor: '#22306A'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <defs>
          <linearGradient id="nightsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141E4E" /><stop offset="1" stopColor="#3A4A8A" />
          </linearGradient>
        </defs>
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
            <Piece d="M560,50 L1360,50 L1384,82 L1360,114 L1384,146 L1360,178 L560,178 L536,146 L560,114 L536,82 Z" fill="#FFF6DC" />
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
