// "తాతయ్య మాట" (Listen to Tatayya) - daily story 2026-12-12, paper cut-out style of Chintu.tsx / LieBalloon.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-12/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'tatayya' | 'kaaki';
export type TatayyaLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type TatayyaProps = {
  lines: TatayyaLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: TatayyaLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const tatayyaDuration = (p: TatayyaProps) => {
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

// ---------------------------------------------------------------- Tatayya (grandfather): feet at (0,0), head top near y=-745, faces left
const GSKIN = '#B8784A';
const GARM = 190, GSH = 545, GSX = 92;
export const gHand = (side: -1 | 1, raise: number) => {
  const r = (raise * Math.PI) / 180;
  return [side * (GSX + GARM * Math.sin(r)), -GSH + GARM * Math.cos(r)];
};
type GrandLook = {raiseL?: number; raiseR?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number; kick?: number; stick?: boolean};
const Grandpa: React.FC<GrandLook> = ({raiseL = 8, raiseR = 8, mouth = 'smile', look = [-1, 0], brows = 'normal', tilt = 0, kick = 0, stick = true}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * GSX} ${-GSH})`}>
      <Piece d={rect(side * GSX - 15, -GSH, side * GSX + 15, -GSH + GARM - 10)} fill={GSKIN} />
      <Piece d={ell(side * GSX, -GSH + GARM, 22, 22)} fill={GSKIN} flat marker={false} />
      <Piece d={`M${side * GSX - 25},${-GSH - 14} L${side * GSX + 25},${-GSH - 14} L${side * GSX + 22},${-GSH + 112} L${side * GSX - 22},${-GSH + 112} Z`} fill="#FFFFFF" flat />
    </g>
  );
  const [sx, sy] = gHand(1, raiseR);
  const up = brows === 'up' ? -10 : 0, bt = brows === 'worried' ? 8 : 0;
  return (
    <g>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${(kick * sd * 1.6).toFixed(1)},0)`}>
          <Piece d={rect(sd * 34 - 12, -72, sd * 34 + 12, -16)} fill={GSKIN} flat marker={false} />
          <Piece d={ell(sd * 38 - 8, -10, 36, 13)} fill="#7A4A22" flat marker={false} />
        </g>
      ))}
      <Piece d="M-88,-330 L88,-330 L104,-60 L-104,-60 Z" fill="#F7F1E1">
        <path d="M-102,-92 L102,-92 L104,-60 L-104,-60 Z" fill="#FF8A1F" />
        <path d="M0,-320 L-8,-94" stroke="#D9CFB8" strokeWidth={5} />
      </Piece>
      {arm(1, raiseR)}
      <Piece d="M-96,-560 Q0,-578 96,-560 L112,-300 Q0,-288 -112,-300 Z" fill="#FFFFFF">
        {[-528, -496, -464].map((y) => <path key={y} d={ell(10, y, 5, 5)} fill="#C9B98F" />)}
      </Piece>
      <Piece d="M-98,-562 L-58,-570 L84,-326 L44,-314 Z" fill="#FF8A1F" flat />
      <Piece d={rect(-20, -592, 20, -556)} fill={GSKIN} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -592)`}>
        <Piece d={ell(-84, -652, 15, 22)} fill={GSKIN} flat marker={false} />
        <Piece d={ell(84, -652, 15, 22)} fill={GSKIN} flat marker={false} />
        <Piece d={ell(0, -657, 84, 90)} fill={GSKIN} />
        {[-1, 1].map((sd) => <Piece key={sd} d={ell(sd * 74, -688, 24, 36, sd * 12)} fill="#E8E8E8" flat />)}
        <Piece d="M-30,-742 Q-10,-770 0,-746 Q14,-772 30,-742 Z" fill="#E8E8E8" flat marker={false} />
        {[-30, 30].map((ex) => (
          <g key={ex}>
            <Piece d={ell(ex, -656, 13, 15)} fill="#FFFDF4" flat marker={false}>
              <path d={ell(ex + look[0] * 5, -655 + look[1] * 6, 7, 8)} fill="#1E1A1A" />
              <path d={ell(ex + look[0] * 5 - 2, -658 + look[1] * 6, 2.5, 2.5)} fill="#FFF" />
            </Piece>
            <path d={ell(ex, -656, 27, 25)} fill="#FFFFFF" fillOpacity={0.12} stroke="#1E1A1A" strokeWidth={5} />
          </g>
        ))}
        <Line d="M-3,-660 L3,-660" w={5} />
        <Line d="M-57,-660 L-80,-664 M57,-660 L80,-664" w={4} />
        <Line d={`M-52,${-694 + up} L-12,${-698 + up - bt}`} w={9} c="#EDEDED" />
        <Line d={`M52,${-694 + up} L12,${-698 + up - bt}`} w={9} c="#EDEDED" />
        <path d={ell(0, -622, 13, 17)} fill="#A5683D" />
        <path d={ell(-54, -616, 13, 8)} fill="#E8737A" opacity={0.45} />
        <path d={ell(54, -616, 13, 8)} fill="#E8737A" opacity={0.45} />
        {mouthEl(mouth, -582, 0.75)}
        <Piece d="M-62,-600 Q-32,-624 0,-606 Q32,-624 62,-600 Q40,-588 0,-598 Q-40,-588 -62,-600 Z" fill="#EDEDED" flat />
      </g>
      {arm(-1, raiseL)}
      {stick && raiseR < 40 && (
        <>
          <Line d={`M${sx.toFixed(0)},${(sy - 30).toFixed(0)} L${(sx + 12).toFixed(0)},-4`} w={12} c="#7A4A22" />
          <Line d={`M${sx.toFixed(0)},${(sy - 30).toFixed(0)} Q${(sx - 4).toFixed(0)},${(sy - 62).toFixed(0)} ${(sx - 30).toFixed(0)},${(sy - 52).toFixed(0)}`} w={12} c="#7A4A22" />
          <Piece d={ell(sx, sy, 22, 22)} fill={GSKIN} flat marker={false} />
        </>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- umbrellas (grip at 0,0)
const UmbrellaOpen: React.FC<{shaft?: number; tilt?: number}> = ({shaft = 260, tilt = 0}) => {
  const b = -shaft, top = b - 180;
  const pts = [-250, -167, -83, 0, 83, 167, 250];
  let d = `M-250,${b} Q-240,${b - 150} 0,${top} Q240,${b - 150} 250,${b}`;
  for (let i = pts.length - 1; i > 0; i--) d += ` Q${(pts[i] + pts[i - 1]) / 2},${b - 30} ${pts[i - 1]},${b}`;
  return (
    <g transform={`rotate(${tilt})`}>
      <Line d={`M0,0 L0,${b}`} w={9} c="#3A3A40" />
      <Line d="M0,0 Q0,30 -26,26" w={12} c="#7A4A22" />
      <Piece d={d + ' Z'} fill="#23232B">
        {pts.slice(1, -1).map((x) => <path key={x} d={`M0,${top + 6} Q${x * 0.55},${b - 100} ${x},${b}`} stroke="#4A4A55" strokeWidth={4} fill="none" />)}
      </Piece>
      <Line d={`M0,${top} L0,${top - 24}`} w={8} c="#3A3A40" />
    </g>
  );
};
const UmbrellaClosed: React.FC = () => (
  <g>
    <Line d="M0,0 Q0,30 -26,26" w={12} c="#7A4A22" />
    <Piece d="M-8,-10 L8,-10 L26,-120 L4,-330 L-4,-330 L-26,-120 Z" fill="#23232B">
      <path d={rect(-20, -150, 20, -134)} fill="#FF8A1F" />
    </Piece>
    <Line d="M0,-330 L0,-352" w={7} c="#3A3A40" />
  </g>
);

// ---------------------------------------------------------------- the village lane: tree (x 900), mud (1250), puddle (1650), gate (2490), house (2720-3560)
const TREE_X = 900, MUD_X = 1250, PUD_X = 1650, GATE_X = 2490, DOOR_X = 3030;
const PERCH = [690, 486], ROOF_PERCH = [3330, 318];
const World: React.FC<{t: number; gloom: number; rain: number; bow: number}> = ({t, gloom, rain, bow}) => (
  <g>
    <rect x={-600} y={-300} width={5000} height={1700} fill="url(#sky)" />
    <rect x={-600} y={-300} width={5000} height={1700} fill="url(#rainsky)" opacity={gloom} />
    <rect x={-600} y={-300} width={5000} height={1700} fill="url(#mkbg)" />
    {gloom < 0.8 && <Piece d={ell(3380, 150, 80, 80)} fill="#FFD21F" opacity={1 - gloom * 1.25} />}
    {bow > 0 && ['#FF3B30', '#FF8A1F', '#FFD21F', '#45CC5C', '#2FB4FF', '#7A4FD6'].map((c, i) => (
      <path key={c} d={`M${2600 - 860 + i * 26},900 A${860 - i * 26},${860 - i * 26} 0 0 1 ${2600 + 860 - i * 26},900`} stroke={c} strokeWidth={27} fill="none" opacity={bow * 0.85} filter="url(#flat)" />
    ))}
    {[[300, 170, 0.8], [1300, 230, 0.6], [2300, 150, 0.75], [3500, 260, 0.55]].map(([x, y, k], i) => (
      <Cloud key={i} x={x + ((t * (12 + i * 4)) % 300)} y={y} k={k} c={gloom > 0.4 ? '#DCE6F0' : '#FFFFFF'} />
    ))}
    {gloom > 0.02 && [[-100, 120, 1.0], [700, 80, 1.1], [1600, 120, 1.0], [2500, 70, 1.15], [3300, 110, 1.0]].map(([x, y, k], i) => (
      <g key={i} opacity={Math.min(1, gloom * 1.3)} transform={`translate(${((1 - Math.min(1, gloom * 1.4)) * (i % 2 ? 500 : -500)).toFixed(0)},0)`}>
        <Cloud x={x} y={y} k={k} c={i % 2 ? '#7D8CA3' : '#8E9CB2'} />
      </g>
    ))}
    <Piece d="M-600,760 C-200,620 300,650 700,720 C1100,610 1600,620 2000,710 C2400,610 2900,620 3300,700 C3700,620 4100,640 4400,700 L4400,900 L-600,900 Z" fill="#7ED957" flat />
    {[[150, 640], [1900, 650]].map(([x, y], i) => (
      <g key={i}>
        <Piece d={rect(x, y, x + 200, y + 160)} fill="#FFC79A" flat><path d={rect(x + 70, y + 70, x + 130, y + 160)} fill="#6B4226" /></Piece>
        <Piece d={`M${x - 24},${y + 12} L${x + 100},${y - 90} L${x + 224},${y + 12} Z`} fill="#D8A13A" flat />
      </g>
    ))}
    <Piece d={`M-600,860 ${zig(-600, 4400, 860, 18, 110)} L4400,1400 L-600,1400 Z`} fill="#45CC5C" />
    <Piece d="M-600,935 Q1700,915 4400,935 L4400,1020 Q1700,1040 -600,1020 Z" fill="#E0A15C" flat />
    {/* fence + gate */}
    <Piece d={rect(2150, 800, 2700, 816)} fill="#A86E30" flat />
    <Piece d={rect(2150, 846, 2700, 862)} fill="#A86E30" flat />
    {Array.from({length: 12}).map((_, i) => {
      const x = 2160 + i * 48;
      if (x > 2420 && x < 2570) return null;
      return <Piece key={i} d={`M${x},880 L${x},780 L${x + 14},760 L${x + 28},780 L${x + 28},880 Z`} fill="#C98A3E" flat />;
    })}
    <Piece d="M2575,880 L2575,780 L2640,800 L2640,895 Z" fill="#C98A3E" flat />
    {/* house */}
    <Piece d={rect(2720, 470, 3560, 912)} fill="#FFE47A">
      <path d={rect(2720, 470, 3560, 912)} fill="url(#mkbg)" />
    </Piece>
    <Piece d="M2660,496 L3140,300 L3620,496 Z" fill="#FF5A2E">
      {[360, 410, 460].map((y) => {
        const hw = ((y - 300) / 196) * 480 - 20;
        return <path key={y} d={`M${3140 - hw},${y} L${3140 + hw},${y}`} stroke="#D8401E" strokeWidth={6} />;
      })}
    </Piece>
    <Piece d={rect(2960, 640, 3100, 912)} fill="#8A5A36" flat><path d={ell(3080, 780, 7, 7)} fill="#FFD21F" /></Piece>
    <Piece d={rect(3250, 600, 3430, 750)} fill="#2FB4FF" flat>
      <path d="M3340,600 L3340,750 M3250,675 L3430,675" stroke="#8A5A36" strokeWidth={10} />
    </Piece>
    <Piece d={rect(2700, 900, 3580, 936)} fill="#F0A458" flat />
    {/* big tree */}
    <Line d={`M${TREE_X - 20},560 Q${TREE_X - 120},520 ${PERCH[0] - 40},${PERCH[1] + 58}`} w={22} c="#8A5A36" />
    <Piece d={`M${TREE_X - 60},930 C${TREE_X - 40},720 ${TREE_X - 60},580 ${TREE_X - 100},470 L${TREE_X - 40},462 C${TREE_X - 10},560 ${TREE_X + 20},500 ${TREE_X + 50},430 L${TREE_X + 96},444 C${TREE_X + 52},540 ${TREE_X + 32},720 ${TREE_X + 52},930 Z`} fill="#8A5A36" />
    {[[TREE_X, 330, 330, 200, '#178F3A'], [TREE_X - 230, 400, 180, 120, '#1FAE45'], [TREE_X + 220, 390, 190, 130, '#1FAE45'], [TREE_X + 10, 190, 220, 130, '#2EC458']].map(([x, y, rx, ry, c], i) => (
      <Piece key={i} d={ell(x as number, y as number, rx as number, ry as number)} fill={c as string} />
    ))}
    {/* mud patch + puddle */}
    <Piece d={ell(MUD_X, 975, 200, 30)} fill="#8A5A2E" flat>
      <path d={ell(MUD_X - 60, 972, 60, 12)} fill="#6E4320" />
      <path d={ell(MUD_X + 70, 980, 50, 9)} fill="#A9743F" />
    </Piece>
    <Piece d={ell(PUD_X, 972, 175, 34)} fill="#5FA3D9" flat>
      <path d={ell(PUD_X - 20, 966, 120, 18)} fill="#9FD2F5" opacity={0.6} />
    </Piece>
    {rain > 0.05 && [0, 1, 2].map((i) => {
      const ph = ((t * 1.3 + i / 3) % 1);
      return <path key={i} d={ell(PUD_X - 90 + i * 80, 972, 10 + ph * 46, 3 + ph * 9)} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={(1 - ph) * 0.8} />;
    })}
    {[[500, 905], [2000, 1050], [3700, 1000], [1450, 1060]].map(([x, y], i) => (
      <Piece key={i} d={ell(x, y, 14, 14)} fill={['#FF4F6D', '#FFD21F', '#FFFFFF', '#FF8A2A'][i]} flat marker={false} />
    ))}
  </g>
);

const Rain: React.FC<{t: number; amt: number}> = ({t, amt}) => {
  const n = Math.round(110 * amt);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const sp = 1500 + random(`rv${i}`) * 500;
        const y = ((random(`ry${i}`) * 1300 + t * sp) % 1300) - 120;
        const x = random(`rx${i}`) * 2300 - 120 - y * 0.2;
        return <path key={i} d={`M${x.toFixed(0)},${y.toFixed(0)} L${(x - 10).toFixed(0)},${(y + 48).toFixed(0)}`} stroke="#EAF7FF" strokeWidth={5} strokeLinecap="round" opacity={0.8} />;
      })}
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

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const CUT = L[2].a + (L[2].cutAt ?? 0.7);              // hook -> past, inside the narrator's pause after "ఎందుకు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const RUN0 = L[4].e - 0.25, RUN1 = L[5].a + 0.7;       // refuses the umbrella and runs out
  const RAIN = L[5].a + 0.15;                            // rain starts (mistake 1)
  const TGATE0 = L[5].a + 0.6, TGATE1 = L[6].a - 0.1;    // Tatayya follows to the gate
  const J0 = L[7].a - 0.4, J1 = L[7].a + 0.1;            // jumps in the puddle (mistake 2)
  const WALK_P0 = L[5].e - 0.2, WALK_P1 = J0 - 0.05;     // walks to the puddle
  const RUN2 = L[8].a + 0.4;                             // runs on the slippery lane
  const SLIP = L[9].a + L[9].dur * 0.5;                  // slips into the mud (mistake 3)
  const UP = L[9].e + 0.05;
  const SAD0 = L[10].a + 0.1, SAD1 = L[10].a + 2.0;      // trudges to the tree, alone
  const CROW_IN = L[11].a - 0.8;
  const TIN0 = L[12].a - 0.2, TIN1 = L[12].a + 1.6;      // Tatayya comes with the umbrella
  const GIVE = L[14].a + 0.1;                            // fix 1: Chintu takes the umbrella
  const WALK0 = L[14].a + 0.5, WALK1 = L[14].e + 0.2;    // walks home slowly, around the puddle
  const FIX = [GIVE + 0.25, WALK0 + ((PUD_X - 1010) / (1980 - 1010)) * (WALK1 - WALK0), L[14].e - 0.2];
  const VER = L[15].a - 0.3;                             // home on the verandah, towel, rainbow
  const TITLE = L[16].a + 0.3;
  const CARD = L[17].a - 0.3, TAP = L[17].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, RUN0, RUN1, RAIN, TGATE0, TGATE1, WALK_P0, WALK_P1, J0, J1, RUN2, SLIP, UP, SAD0, SAD1, CROW_IN, TIN0, TIN1, GIVE, WALK0, WALK1, FIX, VER, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const Tatayya: React.FC<TatayyaProps> = ({lines, audio, title = 'తాతయ్య మాట'}) => {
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

  // ---- every action time, from the line times
  const T = actionTimes(L);
  const {CUT, HOLD0, HOLD1, TR0, TR1, RUN0, RUN1, RAIN, TGATE0, TGATE1, WALK_P0, WALK_P1, J0, J1, RUN2, SLIP, UP, SAD0, SAD1, CROW_IN, TIN0, TIN1, GIVE, WALK0, WALK1, FIX, VER, TITLE, CARD, TAP, END} = T;

  const hook = t < CUT;
  const ver = t >= VER;

  // ---- weather
  const gloom = hook ? 0.85 : ver ? 0 : kf(t, [[CUT, 0.15], [L[3].a, 0.2], [RAIN, 0.85], [TIN0, 0.85], [WALK1, 0.45]]);
  const rainAmt = hook ? 1 : ver ? 0 : t < RAIN ? 0 : kf(t, [[RAIN, 0], [RAIN + 0.6, 1], [TIN0, 1], [TIN1, 0.6], [WALK0, 0.6], [WALK1, 0.3]]);
  const lonelyK = hook || ver ? 0 : kf(t, [[SAD0, 0], [SAD0 + 0.8, 1], [TIN0, 1], [TIN0 + 1.2, 0]]);
  const bow = ver ? ip(t, VER + 0.3, VER + 1.5, 0, 1) : 0;

  // ---- Chintu: where, how muddy
  const KS = 0.8;
  const around = (x: number) => (x > PUD_X - 230 && x < PUD_X + 230 ? Math.sin(((x - PUD_X + 230) / 460) * Math.PI) : 0);
  let cx = 1010, cyOff = 0, fall = 0;
  if (hook) cx = 1010;
  else if (ver) cx = 2880;
  else if (t < RUN0) cx = 2650;
  else if (t < WALK_P0) cx = ip(t, RUN0, RUN1, 2650, 2250, Easing.inOut(Easing.quad));
  else if (t < J0) cx = ip(t, WALK_P0, WALK_P1, 2250, 1810);
  else if (t < RUN2) { cx = ip(t, J0, J1, 1810, PUD_X, Easing.linear); cyOff = -150 * Math.sin(Math.PI * ip(t, J0, J1, 0, 1, Easing.linear)); }
  else if (t < SAD0) {
    cx = ip(t, RUN2, SLIP, PUD_X, MUD_X, Easing.linear);
    fall = ip(t, SLIP, SLIP + 0.3, 0, 1, Easing.in(Easing.quad)) - ip(t, UP, UP + 0.4, 0, 1);
  } else if (t < WALK0) cx = ip(t, SAD0, SAD1, MUD_X, 1010);
  else cx = ip(t, WALK0, WALK1, 1010, 1980, Easing.linear);
  if (!hook && !ver && t >= WALK0) cyOff = -60 * around(cx);
  const running = !hook && !ver && ((t >= RUN0 && t < RUN1) || (t >= RUN2 && t < SLIP));
  const walking = !hook && !ver && ((t >= WALK_P0 && t < WALK_P1) || (t >= SAD0 && t < SAD1) || (t >= WALK0 && t < WALK1));
  const jumping = !hook && t >= J0 && t < J1;
  const mud = hook ? 3 : ver ? 0 : t >= SLIP + 0.28 ? 3 : t >= J1 ? 2 : 0;
  const wet = hook ? 1 : ver ? 0 : t >= RAIN + 0.6 ? 1 : 0;
  const shivering = hook || (t >= SAD1 && t < TIN1);
  const shiver = shivering ? (step % 2 ? 3 : -3) : 0;
  const sneeze = t >= L[1].a - 0.1 && t < L[1].a + 0.35;
  const lonely = !hook && t >= SAD0 && t < TIN0 + 0.5;
  const holdsUmb = !hook && !ver && t >= GIVE + 0.2;

  let cRaiseL = 8, cRaiseR = 8, cArm = 125, cMouth: Mouth = 'smile', cLook: [number, number] = [0, 0], cBrows: Brows = 'normal', cTilt = 0, cHappy = false;
  if (shivering && !holdsUmb) { cRaiseL = -28; cRaiseR = -28; cMouth = say('chintu', 'frown', 'worried'); cBrows = 'worried'; cLook = [0, 0.6]; cTilt = -5; }
  if (sneeze) { cMouth = 'open'; cTilt = 9; cBrows = 'up'; cLook = [0, -1]; }
  if (!hook) {
    if (t < RUN0) { cLook = [1, -0.7]; cMouth = say('chintu', 'smile', 'grin'); if (talking('chintu')) cTilt = flap ? 6 : -6; }
    else if (t < WALK_P0) { cLook = t < RAIN ? [-1, 0] : [0, -1]; cMouth = t < RAIN ? 'grin' : 'o'; cBrows = t < RAIN ? 'normal' : 'up'; if (t >= RAIN) { cRaiseL = 45; cRaiseR = 45; } }
    else if (t < J0) { cLook = [-1, 0.6]; cMouth = 'grin'; }
    else if (t < RUN2) { cRaiseL = 135; cRaiseR = 135; cMouth = say('chintu', 'grin', 'grin'); cLook = t > L[7].a + 0.6 ? [1, -0.3] : [-1, 0.5]; }
    else if (t < SLIP) { cLook = [-1, 0]; cMouth = 'grin'; cRaiseL = 30; cRaiseR = 30; }
    else if (t < SAD0) { cMouth = fall > 0.5 ? 'open' : 'worried'; cBrows = 'up'; cRaiseL = 110; cRaiseR = 110; }
    else if (t < CROW_IN) { cMouth = 'frown'; cBrows = 'worried'; cLook = [0, 1]; cTilt = -7; }
    else if (t < TIN0) { cLook = [-1, -1]; cBrows = 'worried'; cMouth = 'frown'; }
    else if (t < WALK0) { cLook = [1, -0.4]; cBrows = 'worried'; cMouth = say('chintu', 'worried'); cTilt = -5; if (t >= L[13].a) { cRaiseL = -36; cRaiseR = -36; } }
    else if (!ver) { cLook = [1, -0.3]; cMouth = 'smile'; cRaiseL = 0; }
    if (holdsUmb) { cRaiseL = 165; cArm = 150; cRaiseR = 40; }
  }
  if (ver) { cHappy = !talking('chintu'); cMouth = 'grin'; cLook = [1, -0.5]; cRaiseL = 10; cRaiseR = 10; }
  const kidStyle = wet ? CHINTU_WET : CHINTU;
  const kidY = 930 + cyOff - (running || walking ? Math.abs(Math.sin(t * (walking ? 7 : 13))) * (walking ? 8 : 16) : 0);
  const cHand = [-(70 + cArm * Math.sin((cRaiseL * Math.PI) / 180)), -285 + cArm * Math.cos((cRaiseL * Math.PI) / 180)];

  // ---- Tatayya
  let tx = DOOR_X, tVis = !hook, tRaiseL = 8, tRaiseR = 8, tMouth: Mouth = 'smile', tBrows: Brows = 'normal', tWalk = false, tUmb: 'none' | 'closed' | 'open' = 'none';
  let tLook: [number, number] = [-1, 0.3];
  if (!hook) {
    if (t < TGATE0) { tx = DOOR_X; if (t >= L[3].a - 0.2 && t < RUN0 + 0.3) { tRaiseL = 55; tUmb = 'closed'; } }
    else if (t < TGATE1) { tx = ip(t, TGATE0, TGATE1, DOOR_X, GATE_X); tWalk = true; }
    else if (t < TIN0) { tx = GATE_X; tVis = t < SAD0 + 1.5; }
    else if (t < WALK0) { tx = ip(t, TIN0, TIN1, 2100, 1230); tWalk = t < TIN1; tUmb = t < GIVE + 0.2 ? 'open' : 'none'; tRaiseL = t < GIVE + 0.2 ? 150 : 8; }
    else tx = ip(t, WALK0, WALK1, 1230, 2200, Easing.linear);
    if (ver) { tx = 3060; tRaiseL = 62; }
    if (talking('tatayya')) { tMouth = flap ? 'open' : 'o'; if (t < VER && (t >= L[6].a && t < L[9].a)) { tRaiseL = flap ? 130 : 118; tBrows = 'worried'; } }
    if (t >= L[8].a && t < SAD0) tBrows = 'worried';
    if (t >= GIVE - 0.4 && t < GIVE + 0.2) tRaiseL = 110;
    if (t >= L[3].a && t < RUN0 + 0.3) tLook = [-1, 0.5];
  }
  const tY = 930 - 60 * (t >= WALK0 && !ver ? around(tx) : 0) - (tWalk ? Math.abs(Math.sin(t * 6)) * 6 : 0);

  // ---- crow
  let crow: number[] | null = null, flying = false;
  if (!hook && !ver && t >= CROW_IN && t < CROW_IN + 0.8) { crow = quad(ease((t - CROW_IN) / 0.8), [TREE_X - 900, 0], [TREE_X - 300, 100], PERCH); flying = true; }
  else if (!hook && !ver && t >= CROW_IN + 0.8 && t < WALK1) crow = PERCH;
  else if (ver) crow = ROOF_PERCH;

  // ---- camera
  let cam = {x: 1000, y: 690, z: ip(t, 0, CUT, 1.3, 1.4, Easing.linear)};
  if (!hook) {
    cam = {
      x: kf(t, [[CUT, 2840], [RUN0, 2840], [RUN1 + 0.2, 2350], [L[6].a - 0.4, 2350], [L[6].a + 0.3, 2060], [RUN2, 2060], [SLIP, 1520], [SAD0, 1520], [SAD1, 1060], [CROW_IN, 1060], [CROW_IN + 0.8, 960], [TIN0 - 0.3, 960], [TIN0 + 0.6, 1110]]),
      y: kf(t, [[CUT, 600], [L[6].a - 0.4, 600], [L[6].a + 0.3, 560], [SAD0, 560], [SAD1, 600], [TIN0 - 0.3, 600], [TIN0 + 0.6, 540]]),
      z: kf(t, [[CUT, 1.12], [RUN1, 1.1], [L[6].a - 0.4, 1.1], [L[6].a + 0.3, 1.0], [RUN2, 1.0], [SLIP, 1.06], [SAD0, 1.06], [SAD1, 1.16], [CROW_IN, 1.16], [CROW_IN + 0.8, 1.12], [TIN0 - 0.3, 1.12], [TIN0 + 0.6, 1.04]]),
    };
    if (t >= WALK0 - 0.3) cam = {x: ip(t, WALK0 - 0.3, WALK0 + 0.4, 1110, (cx + tx) / 2), y: ip(t, WALK0 - 0.3, WALK0 + 0.4, 540, 590), z: ip(t, WALK0 - 0.3, WALK0 + 0.4, 1.04, 1.08)};
    if (ver) cam = {x: 2960, y: 560, z: 1.16 + ip(t, VER, CARD, 0, 0.05, Easing.linear)};
    if (t >= SLIP + 0.28 && t < SLIP + 0.6) cam.y += (step % 2 ? 6 : -6);
  }
  const camT = `translate(960,540) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const chintuEl = (
    <g transform={`translate(${(cx + shiver).toFixed(1)},${kidY.toFixed(1)}) rotate(${(fall * 82).toFixed(1)} 0 0) scale(${KS}) ${jit('kid', 1.2)}`}>
      <Kid s={kidStyle} raiseL={cRaiseL} raiseR={cRaiseR} armLen={cArm} kick={running ? kick(18) : walking ? kick(9) : jumping ? 14 : 0} mouth={cMouth} look={cLook}
        brows={cBrows} tilt={cTilt + (talking('chintu') && !shivering ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} mud={mud} drip={wet ? (step % 6) / 6 : 0} towel={ver} />
      {holdsUmb && <g transform={`translate(${cHand[0].toFixed(1)},${cHand[1].toFixed(1)}) scale(0.82)`}><UmbrellaOpen shaft={190} tilt={14} /></g>}
    </g>
  );
  const tatayyaEl = tVis && (
    <g transform={`translate(${tx.toFixed(1)},${tY.toFixed(1)}) scale(0.8) ${jit('tt', 1.2)}`}>
      <Grandpa raiseL={tRaiseL} raiseR={tRaiseR} mouth={tMouth} brows={tBrows} look={ver ? [-1, 0.6] : tLook} kick={tWalk || (t >= WALK0 && t < WALK1) ? kick(8) : 0}
        tilt={talking('tatayya') ? (flap ? -2 : 2) : ver ? -6 : 0} />
      {tUmb === 'closed' && (() => { const [hx, hy] = gHand(-1, tRaiseL); return <g transform={`translate(${hx.toFixed(1)},${hy.toFixed(1)}) rotate(180)`}><UmbrellaClosed /></g>; })()}
      {tUmb === 'open' && (() => { const [hx, hy] = gHand(-1, tRaiseL); return <g transform={`translate(${hx.toFixed(1)},${hy.toFixed(1)})`}><UmbrellaOpen shaft={150} tilt={-8} /></g>; })()}
    </g>
  );

  const scene = (
    <g transform={camT}>
      <World t={t} gloom={gloom} rain={rainAmt} bow={bow} />
      {/* when they walk home Tatayya is ahead (right); on the verandah he stands in front with his hand on Chintu's head */}
      {!ver && tatayyaEl}
      {chintuEl}
      {ver && tatayyaEl}
      {crow && (
        <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(${ver ? 0.8 : 0.9}) ${jit('crow', 2)}`}>
          <Crow wing={flying ? (step % 2 ? -40 : 30) : talking('kaaki') ? 6 : 0} beakOpen={talking('kaaki') && flap} look={ver ? 1 : 0} />
        </g>
      )}
      {/* splashes */}
      <Burst t={t} t0={RAIN + 0.4} x={2250} y={560} c={['#8FD8FF', '#FFFFFF']} n={8} />
      <Burst t={t} t0={J1} x={PUD_X} y={965} c={['#7A4A22', '#5FA3D9', '#A9743F']} n={10} up size={1.2} />
      <Burst t={t} t0={SLIP + 0.28} x={MUD_X + 120} y={965} c={['#7A4A22', '#6E4320', '#A9743F']} n={12} up size={1.5} />
      {/* each right step: bright sparkle */}
      {FIX.map((f, j) => <Burst key={j} t={t} t0={f} x={cx} y={kidY - 380} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={8} size={0.8 + j * 0.15} />)}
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
        <defs>
          <linearGradient id="rainsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6A82A6" /><stop offset="1" stopColor="#C6D7E6" />
          </linearGradient>
        </defs>
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>
          {scene}
          {rainAmt > 0.01 && <Rain t={t} amt={rainAmt} />}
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
