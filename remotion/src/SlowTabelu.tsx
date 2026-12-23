// "నెమ్మది తాబేలు" (Slow Tabelu) - daily story 2026-12-17, paper cut-out style of CoinShadow.tsx / Chintu.tsx / LieBalloon.tsx.
// Timing is driven by props.lines (cutAt / marks = seconds inside a line): actionTimes() is mirrored in projects/DailyStories/2026-12-17/work/times.py.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'kundelu' | 'tabelu' | 'kaaki';
export type TabeluLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number; marks?: number[]};
export type SlowTabeluProps = {
  lines: TabeluLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: TabeluLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const slowTabeluDuration = (p: SlowTabeluProps) => {
  const L = timeLines(p.lines);
  return L[L.length - 1].e + (p.tail ?? 0.7) + NAME_PAUSE;
};

const W = 1920, H = 1080;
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
      <stop offset="0.12" stopColor="#4F7BE8" /><stop offset="0.4" stopColor="#FF9F7A" /><stop offset="0.63" stopColor="#FFD67A" />
    </linearGradient>
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1B2260" /><stop offset="1" stopColor="#5A4FA8" />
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

// ---------------------------------------------------------------- kids (feet at (0,0), head top near y=-520)
type KidLook = {
  raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number;
  happyEyes?: boolean; armLen?: number;  back?: boolean; sweat?: number;
  crouch?: number; tear?: number;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, back, sweat = 0, crouch = 0, tear = 0}) => {
  const L = armLen;
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 70} -285)`}>
      <Piece d={rect(side * 70 - 14, -285, side * 70 + 14, -285 + L - 8)} fill={s.skin} />
      {s.girl && <path d={rect(side * 70 - 16, -285 + L - 34, side * 70 + 16, -285 + L - 26)} fill="#E8B83A" />}
      {s.girl && <path d={rect(side * 70 - 16, -285 + L - 22, side * 70 + 16, -285 + L - 14)} fill="#FF3B30" />}
      <Piece d={ell(side * 70, -285 + L, 22, 22)} fill={s.skin} flat marker={false} />
      <Piece d={rect(side * 70 - 21, -294, side * 70 + 21, -238)} fill={s.shirt} flat />
    </g>
  );
  const hair = '#1E1A1A';
  return (
    <g>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 32} ${-125 + crouch})`}>
          <Piece d={rect(sd * 32 - 16, -125 + crouch, sd * 32 + 16, -20)} fill={s.skin} />
          <Piece d={ell(sd * 40, -12, 30, 14)} fill={s.girl ? '#C2185B' : '#5B3A29'} flat marker={false} />
        </g>
      ))}
      <g transform={`translate(0,${crouch.toFixed(1)})`}>
      {!s.girl && <Piece d="M-78,-188 L78,-188 L86,-110 L10,-110 L0,-132 L-10,-110 L-86,-110 Z" fill={s.shorts!} />}
      {s.girl && back && [-1, 1].map((sd) => <Piece key={sd} d={`M${sd * 84},-420 Q${sd * 112},-340 ${sd * 96},-250 L${sd * 76},-252 Q${sd * 86},-340 ${sd * 66},-410 Z`} fill={hair} flat />)}
      {arm(-1, raiseL)}
      {arm(1, raiseR)}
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
            {tear > 0 && [-38, 38].map((ex) => <Piece key={`tr${ex}`} d={`M${ex},${(-370 + tear * 60).toFixed(1)} q-9,16 0,24 q9,-8 0,-24 Z`} fill="#8FD8FF" flat marker={false} opacity={1 - tear * 0.6} />)}
            {sweat > 0 && [[-104, -440], [112, -420]].map(([x, y], i) => (
              <Piece key={i} d={`M${x},${y + sweat * 8 * (i + 1)} q-12,22 0,30 q12,-8 0,-30 Z`} fill="#8FD8FF" flat marker={false} />
            ))}
          </>
        )}
      </g>
      </g>
    </g>
  );
};

// crow faces left, centre of body at (0,0); beak tip near (-124,-30)
const Crow: React.FC<{wing: number; beakOpen?: boolean; look?: number}> = ({wing, beakOpen, look = 0}) => (
  <g>
    <Line d="M-12,34 L-14,62 M14,34 L16,62" w={6} c="#3A3A40" />
    <Piece d="M48,-6 L112,-30 L118,4 L54,16 Z" fill="#23232B" />
    <Piece d={ell(0, 0, 62, 40)} fill="#23232B" />
    <Piece d={ell(-38, -16, 28, 24)} fill="#6E7280" flat />
    <Piece d={ell(-56, -38, 34, 32)} fill="#23232B" />
    <g transform={`rotate(${beakOpen ? 16 : 0} -84 -30)`}><Piece d="M-84,-34 L-124,-26 L-84,-20 Z" fill="#45454D" flat marker={false} /></g>
    <Piece d="M-84,-44 L-128,-32 L-84,-30 Z" fill="#55555D" flat marker={false} />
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

// ---------------------------------------------------------------- clay lamps
const Diya: React.FC<{x: number; y: number; k?: number; lit?: number; step?: number; rot?: number}> = ({x, y, k = 1, lit = 0, step = 0, rot = 0}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k})`}>
    {lit > 0 && <><path d={ell(6, -30, 74, 74)} fill="#FFD45A" opacity={0.2 * lit} /><path d={ell(6, -30, 44, 46)} fill="#FFE68A" opacity={0.35 * lit} /></>}
    <g filter="url(#flat)">
      <path d="M-40,-14 Q0,-22 34,-16 L46,-22 Q42,20 4,22 Q-34,22 -40,-14 Z" fill="#D9602B" />
      <path d="M-34,-13 Q0,-20 36,-15 Q20,-5 0,-5 Q-22,-5 -34,-13 Z" fill="#8E3514" />
      <path d="M-22,8 l8,-6 l8,6 l8,-6 l8,6 l8,-6" stroke="#FFE1A6" strokeWidth={4} fill="none" />
    </g>
    {lit > 0 && <g transform={`translate(26,-16) scale(${lit.toFixed(2)}) skewX(${(Math.sin(step * 0.9 + x) * 7).toFixed(1)})`}>
      <path d="M0,0 C-20,-14 -12,-34 0,-56 C12,-34 20,-14 0,0 Z" fill="#FF8A1F" /><path d="M0,-3 C-10,-12 -6,-22 0,-36 C6,-22 10,-12 0,-3 Z" fill="#FFF3A0" />
    </g>}
  </g>
);
// rim centre at (0,0)
const Basket: React.FC<{lamps?: number}> = ({lamps = 5}) => (
  <g>
    {[[-26, -52], [26, -52], [-54, -28], [0, -30], [54, -28]].slice(0, lamps).map(([x, y], i) => <Diya key={i} x={x} y={y} k={0.74} />)}
    <Piece d="M-90,-4 Q0,10 90,-4 L68,84 Q0,96 -68,84 Z" fill="#E0A63E"><path d="M-84,24 Q0,38 84,24 M-77,50 Q0,64 77,50 M-50,4 L-40,86 M-16,8 L-13,90 M18,8 L15,90 M52,4 L42,86" stroke="#B5782A" strokeWidth={6} fill="none" /></Piece>
    <Piece d="M-96,-12 Q0,4 96,-12 L94,10 Q0,26 -94,10 Z" fill="#C98A2E" flat marker={false} />
  </g>
);
const SHARDS: [number, number, number, number][] = [[-150, 26, 20, 0], [-96, 52, -30, 1], [-30, 34, 60, 0], [24, 62, 10, 1], [84, 40, -50, 0], [150, 66, 25, 1], [-190, 66, 80, 1], [205, 34, 0, 0], [110, 84, 130, 0], [-60, 84, -10, 0]];
const Shards: React.FC<{x: number; u: number}> = ({x, u}) => (
  <g>{SHARDS.map(([dx, dy, r, kind], i) => (
    <g key={i} filter="url(#flat)" transform={`translate(${(x + dx * u).toFixed(1)},${(900 + dy * Math.min(1, u * 1.5) - Math.sin(Math.min(1, u) * Math.PI) * (50 + (i % 3) * 40)).toFixed(1)}) rotate(${(r + (1 - u) * 260).toFixed(0)})`}>
      {kind ? <><path d="M-30,-10 L-4,-16 L4,-2 L-2,6 L6,16 Q-26,16 -30,-10 Z" fill="#D9602B" /><path d="M-26,-9 L-5,-14 L0,-4 Q-16,0 -26,-9 Z" fill="#8E3514" /></> : <path d="M-14,-10 L10,-14 L16,6 L-6,13 Z" fill="#C24F20" />}
    </g>
  ))}</g>
);

// ---------------------------------------------------------------- Tabelu: side view facing right, feet at (0,0), shell 316 wide, head at (205,-158)
const TSKIN = '#8FD14F', LAMP_SPOTS = [[-104, -160], [-54, -182], [0, -190], [54, -182], [104, -160]];
const Tabelu: React.FC<{tuck: number; walk?: number; open?: boolean; happy?: boolean; sad?: boolean; lamps?: boolean[]; blink?: boolean; look?: number; nod?: number}> = ({tuck, walk = 0, open, happy, sad, lamps = [true, true, true, true, true], blink, look = 0, nod = 0}) => {
  const leg = (x: number, ph: number, c: string) => (
    <g key={x} transform={`translate(${x},-54) rotate(${(Math.sin(walk + ph) * 15 * (walk ? 1 : 0)).toFixed(1)}) scale(1,${(1 - tuck * 0.9).toFixed(2)})`}>
      <Piece d="M-24,-14 L24,-14 L22,34 Q22,54 0,54 L-14,54 Q-28,52 -24,34 Z" fill={c} flat />
    </g>
  );
  return (
    <g>
      <g transform={`translate(0,${(36 * tuck).toFixed(1)})`}>
        {tuck < 0.8 && <>{leg(-58, 2, '#6FB23A')}{leg(116, 5, '#6FB23A')}</>}
        {tuck < 0.8 && <Piece d="M-140,-74 Q-178,-66 -190,-40 Q-160,-44 -136,-52 Z" fill={TSKIN} flat marker={false} />}
        <g opacity={tuck > 0.9 ? 0 : 1} transform={`translate(${(-132 * tuck).toFixed(1)},${(62 * tuck).toFixed(1)})`}>
          <Piece d="M90,-96 Q140,-104 164,-156 L214,-128 Q184,-70 110,-58 Z" fill={TSKIN} flat />
          <g transform={`rotate(${nod.toFixed(1)} 180 -130)`}>
            <Piece d={ell(208, -164, 54, 46)} fill={TSKIN} />
            <Piece d={ell(236, -148, 32, 26)} fill={TSKIN} flat marker={false} />
            <path d={ell(196, -142, 13, 8)} fill="#FF8F7A" opacity={0.6} />
            {happy || blink ? <Line d="M204,-174 Q218,-190 232,-174" w={6} /> : (
              <Piece d={ell(218, -176, 15, 18)} fill="#FFFDF4" flat marker={false}><path d={ell(222 + look * 4, -174, 8, 10)} fill="#1E1A1A" /><path d={ell(219 + look * 4, -178, 3, 3)} fill="#FFF" /></Piece>
            )}
            <Line d={sad ? 'M202,-198 L230,-208' : 'M202,-204 Q216,-212 230,-204'} w={5} />
            <path d={ell(258, -158, 3, 3)} fill="#3F6B1E" />
            {open ? <Piece d={ell(240, -134, 13, 10)} fill="#7A1E2A" flat marker={false} /> : <Line d={sad ? 'M222,-130 Q238,-142 254,-134' : 'M218,-140 Q236,-122 256,-140'} w={5} />}
          </g>
        </g>
        <Piece d="M-146,-66 L146,-66 Q140,-36 104,-34 L-104,-34 Q-140,-36 -146,-66 Z" fill="#F2D98A" flat />
        <Piece d="M-162,-56 C-152,-218 152,-218 162,-56 Q0,-40 -162,-56 Z" fill="#1E8E57">
          <path d="M-34,-150 L34,-150 L56,-112 L32,-74 L-32,-74 L-56,-112 Z" fill="#F2B33D" />
          <path d="M-106,-126 L-50,-148 L-70,-112 L-46,-74 L-112,-74 L-126,-98 Z M106,-126 L50,-148 L70,-112 L46,-74 L112,-74 L126,-98 Z" fill="#57C178" />
          <path d="M-18,-134 L18,-134 L30,-112 L17,-90 L-17,-90 L-30,-112 Z" fill="#FFD67A" />
          <path d="M-158,-60 Q0,-44 158,-60" stroke="#136B3F" strokeWidth={9} fill="none" />
        </Piece>
        {LAMP_SPOTS.map(([x, y], i) => lamps[i] && <Diya key={i} x={x} y={y} k={0.76} rot={x * 0.16} />)}
        <Line d="M-122,-138 Q-60,-168 0,-170 Q60,-168 122,-138" w={7} c="#FF4F6D" />
      </g>
      {tuck < 0.8 && <>{leg(-94, 0, TSKIN)}{leg(82, 3.4, TSKIN)}</>}
    </g>
  );
};

// ---------------------------------------------------------------- Kundelu: front view, feet at (0,0), head top near -345, ears to -490
const FUR = '#FBF8F2';
const Kundelu: React.FC<{raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: number; ear?: number; tilt?: number; brows?: Brows; happy?: boolean}> = ({raiseL = 10, raiseR = 10, kick = 0, mouth = 'grin', look = 0, ear = 0, tilt = 0, brows = 'normal', happy}) => {
  const arm = (sd: -1 | 1, r: number) => (
    <g transform={`rotate(${sd < 0 ? r : -r} ${sd * 56} -192)`}><Piece d={`M${sd * 56 - 16},-200 L${sd * 56 + 16},-200 L${sd * 56 + 15},-108 Q${sd * 56},-88 ${sd * 56 - 15},-108 Z`} fill={FUR} /></g>
  );
  return (
    <g>
      <g transform="translate(0,-206)"><Basket lamps={3} />{[-84, 84].map((x) => <Diya key={x} x={x} y={-12} k={0.62} />)}</g>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd * 1.4).toFixed(1)} ${sd * 34} -76)`}>
          <Piece d={rect(sd * 34 - 18, -80, sd * 34 + 18, -16)} fill={FUR} flat /><Piece d={ell(sd * 40, -13, 40, 17)} fill={FUR} flat />
        </g>
      ))}
      <Piece d="M-54,-212 Q0,-232 54,-212 Q92,-130 70,-72 Q0,-44 -70,-72 Q-92,-130 -54,-212 Z" fill={FUR}><path d={ell(0, -118, 42, 48)} fill="#FFD9DF" /></Piece>
      <Piece d="M-52,-212 L-24,-220 L-34,-88 L-62,-92 Z M52,-212 L24,-220 L34,-88 L62,-92 Z" fill="#2E6BF0" flat />
      {arm(-1, raiseL)}{arm(1, raiseR)}
      <g transform={`rotate(${tilt.toFixed(1)} 0 -220)`}>
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`rotate(${(sd * 9 + ear).toFixed(1)} ${sd * 32} -330)`}>
            <Piece d={ell(sd * 34, -398, 25, 88)} fill={FUR} /><path d={ell(sd * 34, -394, 12, 64)} fill="#FF9DB0" />
          </g>
        ))}
        <Piece d={ell(0, -276, 82, 72)} fill={FUR} />
        {[-30, 30].map((ex) => happy ? <Line key={ex} d={`M${ex - 16},-286 Q${ex},-306 ${ex + 16},-286`} w={6} /> : (
          <Piece key={ex} d={ell(ex, -290, 17, 21)} fill="#FFFFFF" flat marker={false}><path d={ell(ex + look * 6, -288, 10, 12)} fill="#1E1A1A" /><path d={ell(ex + look * 6 - 3, -293, 3.5, 3.5)} fill="#FFF" /></Piece>
        ))}
        {browsEl(brows, 30, -324)}
        <path d="M-48,-256 L-96,-264 M-48,-248 L-94,-242 M48,-256 L96,-264 M48,-248 L94,-242" stroke="#B9B2A6" strokeWidth={4} strokeLinecap="round" />
        <path d={ell(-54, -252, 13, 8)} fill="#FF8FA3" opacity={0.6} /><path d={ell(54, -252, 13, 8)} fill="#FF8FA3" opacity={0.6} />
        {mouthEl(mouth, -238, 0.72)}
        <Piece d="M-13,-268 Q0,-275 13,-268 Q9,-253 0,-251 Q-9,-253 -13,-268 Z" fill="#FF6F8F" flat marker={false} />
      </g>
    </g>
  );
};

// the laugh: a paper bubble that grows with every tease (centre at x,y)
const LaughBubble: React.FC<{x: number; y: number; s: number; rot: number; words: string}> = ({x, y, s, rot, words}) => s < 0.03 ? null : (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})`}>
    <Piece d="M-120,40 C-168,20 -160,-50 -112,-58 C-96,-108 -28,-116 4,-86 C40,-118 106,-100 114,-54 C162,-44 162,24 118,40 C92,82 30,84 8,64 C-20,88 -96,84 -120,40 Z" fill="#FFD21F" />
    <text x={0} y={26} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={words.length > 2 ? 62 : 100} fill="#E8262F">{words}</text>
  </g>
);

// ---------------------------------------------------------------- the village path: start at 1400, stony bend at SEAT, temple at TEMPLE
const SEAT = 3620, TREE = 4110, PERCHX = 3860, PERCHY = 520, TEMPLE = 5900, X0 = 300, X1 = 7300;
const HOUSES: [number, string, string][] = [[560, '#FFC79A', '#FF5A2E'], [1080, '#9FE0FF', '#F2413A'], [1700, '#FFB3C7', '#FF8A2A'], [2240, '#C9F2A8', '#F2413A'], [2760, '#FFE47A', '#FF5A2E'],
  [4560, '#FFC79A', '#FF8A2A'], [5000, '#9FE0FF', '#F2413A'], [6420, '#FFB3C7', '#FF5A2E'], [6860, '#C9F2A8', '#FF8A2A']];
const Path: React.FC<{t: number; night: number; light: number; step: number}> = ({t, night, light, step}) => {
  const lit = (x: number) => ip(t, light + Math.abs(x - TEMPLE) / 1100, light + Math.abs(x - TEMPLE) / 1100 + 0.25, 0, 1, pop);
  return (
    <g>
      <rect x={X0} y={-300} width={X1 - X0} height={1500} fill="url(#sky)" />
      <rect x={X0} y={-300} width={X1 - X0} height={1500} fill="url(#dusk)" />
      <rect x={X0} y={-300} width={X1 - X0} height={1500} fill="url(#night)" opacity={night} />
      <rect x={X0} y={-300} width={X1 - X0} height={1500} fill="url(#mkbg)" />
      {night > 0.3 && Array.from({length: 46}).map((_, i) => <path key={i} d={ell(X0 + random(`sx${i}`) * (X1 - X0), 20 + random(`sy${i}`) * 420, 5 + (i % 3) * 2, 5 + (i % 3) * 2)} fill="#FFF3B0" opacity={(night - 0.3) * (0.7 + 0.5 * Math.sin(step * 0.15 + i))} />)}
      {[1000, 2100, 3000, 4500, 5250, 6500].map((x, i) => <Cloud key={x} x={x + t * (4 + (i % 3) * 2)} y={170 + (i % 3) * 60} k={0.6 + (i % 2) * 0.15} c={night > 0.5 ? '#8D86CC' : '#FFD9C0'} />)}
      <Piece d={`M${X0},700 C1300,580 2100,670 2900,620 C3700,570 4600,660 5400,620 C6200,590 6800,650 ${X1},620 L${X1},900 L${X0},900 Z`} fill="#3FAE6A" flat />
      {HOUSES.map(([x, wall, roof], i) => (
        <g key={i}>
          <Piece d={rect(x, 580, x + 320, 885)} fill={wall} flat>
            <path d={rect(x + 125, 730, x + 195, 884)} fill="#6B4226" />
            {[34, 226].map((w) => <g key={w}><path d={rect(x + w, 645, x + w + 60, 705)} fill={night > 0.6 && lit(x) > 0 ? '#FFD45A' : '#3A5FA8'} /><path d={`M${x + w + 30},645 L${x + w + 30},705 M${x + w},675 L${x + w + 60},675`} stroke="#FFFFFF" strokeWidth={6} /></g>)}
          </Piece>
          <Piece d={`M${x - 30},594 L${x + 160},460 L${x + 350},594 Z`} fill={roof} flat />
          {[20, 90, 230, 300].map((d) => <Diya key={d} x={x + d} y={872} k={0.6} lit={lit(x + d)} step={step} />)}
        </g>
      ))}
      {/* the temple */}
      <g transform={`translate(${TEMPLE},0)`}>
        <Piece d={rect(-250, 560, 250, 860)} fill="#FFE1A6"><path d={rect(-250, 560, 250, 584)} fill="#FF8A1F" /></Piece>
        {[[230, 470, 560], [180, 385, 478], [130, 305, 393], [84, 235, 313]].map(([w, a, b], i) => (
          <Piece key={i} d={`M${-w},${b} L${-w + 22},${a} L${w - 22},${a} L${w},${b} Z`} fill={['#FF8A1F', '#FFC21F', '#FF6B4A', '#FFC21F'][i]}>
            {Array.from({length: 5 - i}).map((_, j) => { const cx = (j - (4 - i) / 2) * 74; return <path key={j} d={`M${cx - 15},${b - 10} L${cx - 15},${b - 40} Q${cx},${b - 62} ${cx + 15},${b - 40} L${cx + 15},${b - 10} Z`} fill="#B23A1E" opacity={0.75} />; })}
          </Piece>
        ))}
        <Piece d="M-20,240 Q-34,212 -10,200 L0,168 L10,200 Q34,212 20,240 Z" fill="#FFD21F" flat />
        <Piece d="M-72,860 L-72,690 Q0,610 72,690 L72,860 Z" fill="#7A2E1A" flat /><path d={ell(0, 770, 64, 84)} fill="#FFB02E" opacity={0.35 + 0.4 * (t >= light ? 1 : 0)} />
        {[-170, 170].map((x) => <Piece key={x} d={rect(x - 22, 600, x + 22, 860)} fill="#F2413A" flat />)}
        <Line d="M-240,606 Q-120,668 0,610 Q120,668 240,606" w={12} c="#FFC21F" />
        <Piece d={rect(-300, 850, 300, 884)} fill="#D8DDE5" flat /><Piece d={rect(-350, 880, 350, 912)} fill="#C3CAD6" flat />
        {[-310, -230, -150, 150, 230, 310].map((d) => <Diya key={d} x={d} y={866} k={0.8} lit={lit(TEMPLE + d)} step={step} />)}
      </g>
      {/* the tree at the stony bend, one long branch for Kaaki */}
      <g>
        <Piece d={`M${TREE - 46},905 C${TREE - 24},760 ${TREE - 34},640 ${TREE - 60},540 L${TREE + 50},470 C${TREE + 24},640 ${TREE + 26},760 ${TREE + 58},905 Z`} fill="#8A5A36" />
        <Piece d={`M${TREE - 20},640 Q${TREE - 160},560 ${PERCHX - 60},572 L${PERCHX - 58},588 Q${TREE - 160},592 ${TREE - 10},700 Z`} fill="#8A5A36" flat />
        {[[-120, 400, 170, 110], [150, 390, 180, 116], [10, 290, 230, 140]].map(([x, y, a, b], i) => <Piece key={i} d={ell(TREE + x, y, a, b)} fill={i === 2 ? '#178F3A' : '#1FAE45'} />)}
        <Piece d={ell(PERCHX - 58, 566, 34, 15, -20)} fill="#1FAE45" flat marker={false} />
      </g>
      <Piece d={`M${X0},880 ${zig(X0, X1, 880, 18, 170)} L${X1},1500 L${X0},1500 Z`} fill="#45CC5C" />
      <Piece d={`M${X0},905 Q3700,888 ${X1},905 L${X1},1022 Q3700,1042 ${X0},1022 Z`} fill="#E0A15C" flat />
      {[[900, 1050], [1500, 1060], [2050, 1052], [2700, 1066], [3300, 1058], [4300, 1062], [4900, 1050], [5400, 1064]].map(([x, y], i) => <Piece key={i} d={ell(x, y, 13, 13)} fill={['#FF4F6D', '#FFD21F', '#FFFFFF', '#FF8A2A'][i % 4]} flat marker={false} />)}
      {/* the bend: a log to sit on, and the stone he trips over */}
      <Piece d={`M${SEAT - 130},880 Q${SEAT - 146},904 ${SEAT - 130},932 L${SEAT + 120},932 Q${SEAT + 134},904 ${SEAT + 120},880 Z`} fill="#A06A3C"><path d={ell(SEAT + 120, 906, 14, 24)} fill="#E8C08A" /><path d={`M${SEAT - 100},898 L${SEAT + 60},896 M${SEAT - 70},916 L${SEAT + 80},914`} stroke="#7E4F28" strokeWidth={5} /></Piece>
      <Piece d={`M${ROCK - 58},952 Q${ROCK - 48},898 ${ROCK - 4},892 Q${ROCK + 46},896 ${ROCK + 58},952 Z`} fill="#9AA5B8"><path d={`M${ROCK - 20},908 L${ROCK - 4},930`} stroke="#6F7B90" strokeWidth={5} /></Piece>
      {[[-150, 1000, 24], [330, 1010, 28], [420, 985, 18]].map(([dx, y, r], i) => <Piece key={i} d={ell(SEAT + dx, y, r, r * 0.65)} fill="#AEB8C8" flat />)}
    </g>
  );
};
const ROCK = SEAT - 205;

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const mk = (i: number, d: number[]) => (L[i].marks ?? d.map((f) => f * L[i].dur)).map((x) => L[i].a + x);
  const CUT = L[2].a + (L[2].cutAt ?? 0.77);
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const H1 = mk(3, [0.72])[0], H2 = mk(4, [0.55])[0], H3 = mk(6, [0.6])[0];      // the laugh bubble grows
  const RUN = L[7].a - 0.1;
  const [TRIP, CRASH] = mk(7, [0.7, 0.88]);
  const GO = L[8].a + 0.1, CROW_IN = L[9].a - 0.85, PERCH = L[9].a + 0.05;
  const COME = L[9].e - 0.5, ARR = L[10].e - 0.2, SAFE = mk(10, [0.6])[0];
  const UNTUCK = L[11].a + 0.9, STAND = L[12].a - 0.1, SHARE = mk(13, [0.6])[0];
  const WALK = L[14].a - 0.25, LIGHT = mk(14, [0.58])[0];
  const TITLE = L[15].a + 0.3, CARD = L[16].a - 0.3, TAP = L[16].e - 0.5, END = L[16].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, H1, H2, H3, RUN, TRIP, CRASH, GO, CROW_IN, PERCH, COME, ARR, SAFE, UNTUCK, STAND, SHARE, WALK, LIGHT, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const SlowTabelu: React.FC<SlowTabeluProps> = ({lines, audio, title = 'నెమ్మది తాబేలు'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const {CUT, HOLD0, HOLD1, TR0, TR1, H1, H2, H3, RUN, TRIP, CRASH, GO, CROW_IN, PERCH, COME, ARR, UNTUCK, STAND, SHARE, WALK, LIGHT, TITLE, CARD, TAP, END} = actionTimes(L);
  const F = CUT;
  const t = storyTime(tReal, F);
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };
  const jitO = (id: string, a = 1.2) => `translate(${((random(`${id}x${step}`) - 0.5) * a).toFixed(2)},${((random(`${id}y${step}`) - 0.5) * a).toFixed(2)}) rotate(${((random(`${id}r${step}`) - 0.5) * a).toFixed(2)})`;
  const talking = (who: Who) => L.some((s) => s.who === who && t >= s.a && t < s.e - 0.05);
  const flap = Math.floor(step / 2) % 2 === 0;
  const say = (who: Who, rest: Mouth, loud: Mouth = 'open'): Mouth => (talking(who) ? (flap ? loud : 'o') : rest);
  const kick = (amp: number) => (step % 2 ? amp : -amp);
  const blink = step % 40 < 2;
  const sw = Math.sin(step * 0.55);
  const KS = 0.8;
  const hook = t < CUT, end = t >= WALK, bend = hook || (t >= CRASH && !end);

  // ---- Chintu
  const C0 = 1770, K0 = 2090, T0 = 1240;
  let cx = C0, kidY = 935, rL = 40, rR = 40, cM: Mouth = 'smile', cLook: [number, number] = [0, 0], cB: Brows = 'normal', cTilt = 0, cRot = 0, cHappy = false, crouch = 0, tear = 0, walking = false, basket = true, held = 0;
  if (hook) {
    cx = SEAT; basket = false; crouch = 70; rL = 132 + sw * 6; rR = 132 - sw * 6; cM = say('chintu', 'worried'); cB = 'worried'; cLook = [sw > 0 ? 0.6 : -0.2, 0.7]; cTilt = sw * 4; tear = (t * 0.7) % 1 + 0.01;
    if (t < L[1].a) { rL = 28; rR = 28; cLook = [1, 0.9]; }
  } else if (t < RUN) {
    cx = ip(t, CUT, L[3].a, C0 - 170, C0, Easing.linear); walking = t < L[3].a - 0.05;
    if (t >= L[3].a - 0.1) { cLook = [-1, 0.2]; cM = say('chintu', 'grin', 'grin'); cB = 'up'; cTilt = -5; }
    if (t >= H1 && t < L[4].a) { cHappy = true; cTilt = flap ? -8 : -2; }
    if (t >= L[5].a && t < L[6].a) { cM = 'smile'; cB = 'cross'; }
    if (t >= H3) { cHappy = true; cTilt = flap ? -9 : -1; }
  } else if (t < CRASH) {
    cx = t < TRIP ? ip(t, RUN, TRIP, C0, ROCK - 40, Easing.in(Easing.quad)) : ip(t, TRIP, CRASH, ROCK - 40, SEAT, Easing.linear);
    walking = true; cM = t < TRIP ? 'grin' : 'open'; cB = 'up'; cLook = [1, 0]; cTilt = 4; cRot = t < TRIP ? 7 : 7 + Math.sin(((t - TRIP) / (CRASH - TRIP)) * Math.PI) * 26;
    if (t >= TRIP) { basket = false; rL = 120 + sw * 20; rR = 120 - sw * 20; kidY -= Math.sin(((t - TRIP) / (CRASH - TRIP)) * Math.PI) * 60; }
  } else if (!end) {
    cx = SEAT; basket = false; crouch = kf(t, [[CRASH, 0], [CRASH + 0.2, 80], [CRASH + 0.4, 70], [STAND, 70], [STAND + 0.35, 0]]);
    cM = 'worried'; cB = 'worried'; cLook = [0.8, 0.9]; rL = 22; rR = 22;
    if (t < GO + 0.4) { cM = 'o'; cB = 'up'; cLook = [1, 0]; }
    if (t >= L[8].a + L[8].dur * 0.45) { tear = (t * 0.55) % 1 + 0.01; cTilt = 7; cLook = [0.2, 1]; }
    if (t >= CROW_IN + 0.4) { cLook = [1, -0.5]; cTilt = 0; tear = 0; cB = 'up'; cM = 'o'; }
    if (t >= L[9].a + L[9].dur * 0.6) { cB = 'worried'; cM = 'frown'; cLook = [0.3, 0.6]; }
    if (t >= COME + 0.6) { cLook = [-1, 0.2]; cB = 'up'; cM = 'o'; }
    if (t >= L[11].a - 0.1) { cM = say('chintu', 'worried'); cB = 'worried'; cLook = [-1, 0.6]; cTilt = -6; rL = 46; rR = 30; }
    if (t >= STAND) { cM = say('chintu', 'smile', 'grin'); cB = 'up'; cLook = [-1, 0.6]; rL = 74 + sw * 5; rR = 20; }
    if (t >= SHARE - 0.4) { rL = 74; rR = 20; }
    if (t >= SHARE + 0.4) { held = 1; cHappy = true; cM = 'grin'; }
  } else {
    basket = false; held = t < LIGHT ? 1 : 0;
    cx = ip(t, WALK, LIGHT, 5060, 5420, Easing.linear); walking = t < LIGHT; cHappy = !blink; cM = 'grin'; rL = 20; rR = held ? 74 : 145 + sw * 18; rL = held ? 20 + sw * 6 : 145 - sw * 18;
  }
  if (walking) kidY -= Math.abs(Math.sin(t * (t >= RUN && t < CRASH ? 15 : end ? 5 : 9))) * (t >= RUN && t < CRASH ? 22 : 8);
  const hand = (side: -1 | 1, raise: number) => [side * (70 + 125 * Math.sin((raise * Math.PI) / 180)), -285 + crouch + 125 * Math.cos((raise * Math.PI) / 180)];
  const handEnd = hand(end ? 1 : -1, 74);
  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${kidY.toFixed(1)}) rotate(${cRot.toFixed(1)}) scale(${KS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} raiseL={rL} raiseR={rR} kick={walking ? kick(t >= RUN && t < CRASH ? 24 : 8) : 0} mouth={cM} look={cLook} brows={cB} crouch={crouch} tear={tear} tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
      {basket && <><g transform="translate(0,-196)"><Basket /></g>{[-1, 1].map((sd) => <Piece key={sd} d={ell(sd * 84, -158, 22, 20)} fill="#D9955F" flat marker={false} />)}</>}
      {held > 0 && <Diya x={handEnd[0]} y={handEnd[1] - 34} k={0.9} />}
    </g>
  );

  // ---- the basket that flies out of his hands, then lies tipped over
  const u = hook ? 1 : (t - TRIP) / (CRASH - TRIP);
  const BX = SEAT + 250;
  const bask = bend || (t >= TRIP && !end) ? (() => {
    const v = Math.min(1, Math.max(0, u)), p = quad(v, [ROCK + 110, 760], [SEAT + 330, 330], [BX, 938]);
    return <g transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(v * 104).toFixed(1)}) scale(0.86)`}><Basket lamps={v < 1 ? 5 : 0} /></g>;
  })() : null;
  const shards = bend ? <Shards x={BX + 60} u={hook ? 1 : ip(t, CRASH, CRASH + 0.5, 0, 1, Easing.out(Easing.quad))} /> : null;

  // ---- Kundelu: stands ahead, runs, then hops off home
  let kx = K0, ky = 940, kM: Mouth = say('kundelu', 'grin', 'grin'), kL = 26, kR = 26, kLook = -1, kHop = 0, kB: Brows = 'up', kTilt = talking('kundelu') ? (flap ? 5 : -5) : 0, kEar = 0;
  if (t < L[3].a) { kx = ip(t, CUT, L[3].a, K0 - 170, K0, Easing.linear); kHop = 1; kLook = 0; }
  if (t >= L[4].a - 0.1 && t < L[5].a) { kL = 120 + sw * 14; kR = 60 - sw * 14; }
  if (t >= RUN) { kx = ip(t, RUN, CRASH, K0, SEAT + 620, Easing.inOut(Easing.quad)); kHop = t < CRASH ? 2 : 0; kLook = 1; kL = 70 + sw * 30; kR = 70 - sw * 30; kEar = kHop ? -16 : 0; }
  if (t >= CRASH) { kLook = -1; kM = 'o'; kB = 'worried'; kL = kR = 24; }
  if (t >= GO) { kx = ip(t, GO, GO + 1.5, SEAT + 620, SEAT + 1700, Easing.in(Easing.quad)); kHop = 2; kLook = 1; kM = 'frown'; }
  if (kHop) ky -= Math.abs(Math.sin(t * (kHop === 2 ? 12 : 8))) * (kHop === 2 ? 60 : 22);
  const rabbitOn = !hook && t < GO + 1.55;
  const rabbitEl = rabbitOn && (
    <g transform={`translate(${kx.toFixed(1)},${ky.toFixed(1)}) scale(0.88) ${jitO('rab')}`}>
      <Kundelu mouth={kM} look={kLook} raiseL={kL} raiseR={kR} kick={kHop ? kick(kHop * 8) : 0} ear={kEar + (talking('kundelu') ? sw * 5 : 0)} tilt={kTilt} brows={kB} happy={(t >= H1 && t < L[4].a) || (t >= H3 && t < RUN)} />
    </g>
  );

  // ---- Tabelu: tucks in a little more with each laugh, comes out again with the apology
  const tuck = t < RUN + 1.3 ? kf(t, [[H1, 0], [H1 + 0.3, 0.22], [H2, 0.22], [H2 + 0.3, 0.55], [L[5].a - 0.1, 0.55], [L[5].a + 0.3, 0.12], [H3, 0.12], [H3 + 0.35, 1]]) : kf(t, [[UNTUCK, 0.15], [UNTUCK + 0.6, 0]]);
  let tx = T0, tWalk = 0, tHappy = false, tSad = false;
  if (t < L[3].a) { tx = ip(t, CUT, L[3].a, T0 - 70, T0, Easing.linear); tWalk = t * 5 + 0.01; }
  else if (t < RUN + 1) tSad = t < L[5].a || t >= L[6].a;
  else if (!end) { tx = ip(t, COME, ARR, 2780, 3180, Easing.linear); tWalk = t > COME && t < ARR ? t * 5 : 0; tHappy = t >= STAND + 0.5 && !talking('tabelu'); }
  else { tx = cx - 400; tWalk = walking ? t * 5 : 0; tHappy = !blink; }
  const tabOn = !hook && (t < RUN + 1.2 || t >= COME - 0.1);
  const tabLamps = [true, true, true, true, t < SHARE].map((v) => v && !(end && t >= LIGHT));
  const tabEl = tabOn && (
    <g transform={`translate(${tx.toFixed(1)},${(945 - (tWalk ? Math.abs(Math.sin(t * 5)) * 5 : 0)).toFixed(1)}) scale(1.12) ${jitO('tab', tuck > 0.9 ? 2.4 : 1.2)}`}>
      <Tabelu tuck={tuck} walk={tWalk} open={talking('tabelu') && flap} happy={tHappy} sad={tSad} lamps={tabLamps} blink={blink} look={0.4} nod={talking('tabelu') ? (flap ? 3 : -2) : 0} />
    </g>
  );
  // the shared lamp hops from the shell to Chintu's hand
  const share = t >= SHARE && t < SHARE + 0.4 && !end ? (() => {
    const p = quad((t - SHARE) / 0.4, [tx + 103, 760], [3440, 560], [SEAT + KS * handEnd[0], 935 + KS * (handEnd[1] - 34)]);
    return <Diya x={p[0]} y={p[1]} k={0.72} />;
  })() : null;

  // ---- the laugh bubble
  const bs = t < CUT ? 0 : kf(t, [[H1, 0], [H1 + 0.3, 0.62], [H2, 0.62], [H2 + 0.35, 1.08], [H3, 1.08], [H3 + 0.45, 1.65]]);
  const puff = [H1, H2, H3].reduce((s, x) => s + (t >= x && t < x + 0.5 ? Math.sin(((t - x) / 0.5) * Math.PI) * 0.14 : 0), 0);
  const runB = t < RUN ? 0 : ip(t, RUN, RUN + 0.5, 0, 1);
  const bx = 1470 * (1 - runB) + (cx - 60) * runB, by = (640 - 78 * bs * 1.35) * (1 - runB) + 330 * runB;
  const bubble = !hook && t < CRASH && <LaughBubble x={bx} y={by} s={bs * (1 + puff) * (1 - 0.15 * runB)} rot={Math.sin(step * 0.2) * 3} words={bs > 0.7 ? 'హహహ' : 'హహ'} />;

  // ---- Kaaki
  let crow: number[] | null = null, wingFast = false;
  if (!hook && t >= CROW_IN && !end) { crow = t < PERCH ? quad(ease((t - CROW_IN) / (PERCH - CROW_IN)), [4600, 40], [4100, 300], [PERCHX, PERCHY]) : [PERCHX, PERCHY]; wingFast = t < PERCH; }
  else if (end) { crow = [cx + 190 + Math.sin(t * 2) * 20, 400 + Math.sin(t * 3.2) * 24]; wingFast = true; }
  const crowEl = crow && (
    <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(${end ? 0.7 : 0.9}) ${jitO('crow', 2)}`}>
      <Crow wing={wingFast ? (step % 2 ? -40 : 30) : talking('kaaki') ? (flap ? -14 : 4) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} />
    </g>
  );

  // ---- light and camera
  const night = hook ? 0.55 : kf(t, [[CUT, 0], [RUN, 0.1], [CRASH, 0.4], [L[9].a, 0.7], [WALK - 0.1, 0.8], [WALK, 1]]);
  const gloom = hook ? 0.6 : kf(t, [[CRASH, 0], [CRASH + 0.5, 0.7], [L[9].a, 0.7], [L[10].a, 0.4], [STAND, 0]]);
  let cam: {x: number; y: number; z: number};
  if (hook) cam = {x: kf(t, [[0, SEAT + 60], [L[1].a, SEAT + 130]]), y: kf(t, [[0, 730], [L[1].a, 700]]), z: kf(t, [[0, 1.85], [L[0].a + 0.4, 1.8], [L[1].a, 1.4], [CUT, 1.45]])};
  else if (t < RUN) cam = {
    x: kf(t, [[CUT, 1640], [L[4].a - 0.2, 1580], [L[4].a + 0.3, 1720], [L[5].a - 0.1, 1720], [L[5].a + 0.4, 1390], [L[6].a - 0.1, 1390], [L[6].a + 0.35, 1600]]),
    y: kf(t, [[CUT, 590], [L[5].a - 0.1, 610], [L[5].a + 0.4, 740], [L[6].a - 0.1, 740], [L[6].a + 0.35, 590]]),
    z: kf(t, [[CUT, 1.1], [L[3].a, 1.25], [L[5].a - 0.1, 1.28], [L[5].a + 0.4, 1.75], [L[6].a - 0.1, 1.8], [L[6].a + 0.35, 1.2]])};
  else if (t < CRASH) { const f = ip(t, RUN, RUN + 0.6, 0, 1); cam = {x: 1600 + (Math.min(cx, SEAT) + 180 - 1600) * f, y: 590, z: ip(t, RUN, RUN + 0.6, 1.2, 1.06)}; }
  else if (!end) cam = {
    x: kf(t, [[CRASH, SEAT + 180], [GO + 1.2, SEAT + 180], [L[8].e - 0.3, SEAT + 90], [CROW_IN, SEAT + 90], [PERCH, SEAT + 120], [COME, SEAT + 120], [COME + 1.0, 3440], [L[11].a, 3410]]),
    y: kf(t, [[CRASH, 590], [GO + 1.2, 640], [L[8].e - 0.3, 710], [CROW_IN, 710], [PERCH, 650], [COME, 650], [COME + 1.0, 680], [L[11].a, 720], [STAND, 720], [STAND + 0.4, 690]]),
    z: kf(t, [[CRASH, 1.06], [GO + 1.2, 1.2], [L[8].e - 0.3, 1.55], [CROW_IN, 1.55], [PERCH, 1.35], [COME, 1.35], [COME + 1.0, 1.3], [L[11].a, 1.55], [STAND, 1.6], [STAND + 0.4, 1.5]])};
  else cam = {x: kf(t, [[WALK, 5150], [LIGHT, 5480], [LIGHT + 1.2, 5640], [CARD, 5640], [CARD + 0.6, 5930]]), y: kf(t, [[WALK, 660], [LIGHT, 640], [LIGHT + 1.2, 545]]), z: kf(t, [[WALK, 1.4], [LIGHT, 1.3], [LIGHT + 1.2, 1.0]])};
  const shake = t >= CRASH && t < CRASH + 0.35 ? (step % 2 ? 10 : -10) * (1 - (t - CRASH) / 0.35) : 0;
  const camT = `translate(960,${(540 + shake).toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const scene = (
    <g transform={camT}>
      <Path t={t} night={night} light={LIGHT} step={step} />
      {end && t >= LIGHT + 0.6 && Array.from({length: 9}).map((_, i) => <Burst key={`f${i}`} t={t} t0={LIGHT + 0.7 + i * 0.85} x={[5150, 6300, 5560, 6480, 5000, 6250, 5420, 6500, 5100][i]} y={[330, 300, 250, 420, 260, 220, 380, 300, 340][i]} c={[['#FFD21F', '#FFFFFF'], ['#FF4F6D', '#FFD21F'], ['#8FD8FF', '#FFFFFF']][i % 3]} n={14} size={1.1} />)}
      {bubble}
      {rabbitEl}
      {bask}
      {chintuEl}
      {shards}
      {tabEl}
      {share}
      {crowEl}
      {!hook && [H1, H2, H3].map((x, i) => <Burst key={`h${i}`} t={t} t0={x} x={1470} y={620} c={['#FF8A1F', '#FFD21F']} n={9} up size={0.7 + i * 0.35} />)}
      <Burst t={t} t0={TRIP} x={ROCK} y={900} c={['#E8D3B0', '#C9A877']} n={8} up size={0.8} />
      <Burst t={t} t0={CRASH} x={BX + 40} y={910} c={['#D9602B', '#FFE1A6', '#8E3514']} n={14} up size={1.6} />
      {!hook && <Burst t={t} t0={CRASH} x={SEAT - 60} y={330} c={['#FFD21F', '#E8262F']} n={12} size={1.3} />}
      {[UNTUCK, STAND + 0.2, SHARE + 0.4].map((x, i) => <Burst key={`k${i}`} t={t} t0={x} x={i === 2 ? SEAT - 130 : 3410} y={i === 2 ? 700 : 740} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} up size={0.7 + i * 0.15} />)}
      {t >= SHARE + 0.4 && t < WALK && [0, 1, 2].map((i) => {
        const ph = ((t - SHARE) * 0.6 + i / 3) % 1;
        return <g key={i} transform={`translate(${3420 + (i - 1) * 60},${(690 - ph * 150).toFixed(1)})`}><Piece d="M0,0 C-20,-24 -44,0 0,30 C44,0 20,-24 0,0 Z" fill="#FF4F6D" flat marker={false} opacity={ph < 0.8 ? 1 : (1 - ph) * 5} /></g>;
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
    <AbsoluteFill style={{backgroundColor: '#BDEEFF'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>{scene}</g>
        {gloom > 0 && <rect width={W} height={H} fill="#2E2A5A" opacity={0.2 * gloom} />}
        {memoryTint > 0 && <rect width={W} height={H} fill="#FFD9A0" opacity={memoryTint} />}
        
        {transition}
        <ChannelName tt={tReal} F={F} step={step} />
        {t >= TITLE && (
          <g transform={`translate(0,${ip(t, TITLE, TITLE + 0.5, -260, 0, Easing.out(Easing.back(1.6))).toFixed(1)}) ${jit('title', 1.5)}`}>
            <Piece d="M510,50 L1410,50 L1434,82 L1410,114 L1434,146 L1410,178 L510,178 L486,146 L510,114 L486,82 Z" fill="#FFF6DC" />
            <text x={960} y={150} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={84} fill="#E8262F" filter="url(#flat)">{title}</text>
          </g>
        )}
        {t >= CARD && t < END + 1 && <FollowCard t={t} t0={CARD} tap={TAP} step={step} />}
        <rect width={W} height={H} filter="url(#paper)" />
        <rect width={W} height={H} fill="url(#vig)" />
      </svg>
      <PausedAudio audio={audio} F={F} lines={L} />
    </AbsoluteFill>
  );
};
