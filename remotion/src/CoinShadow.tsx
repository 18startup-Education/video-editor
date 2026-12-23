// "నీడ చెప్పిన నిజం" (The Shadow of the Extra Coins) - daily story 2026-12-16, paper cut-out style of TrashMountain.tsx / Chintu.tsx / LieBalloon.tsx.
// Timing is driven by props.lines (cutAt / marks = seconds inside a line): actionTimes() is mirrored in projects/DailyStories/2026-12-16/work/times.py.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'ramayya' | 'kaaki';
export type CoinLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number; marks?: number[]};
export type CoinShadowProps = {
  lines: CoinLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: CoinLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const coinShadowDuration = (p: CoinShadowProps) => {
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

// ---------------------------------------------------------------- Ramayya the shopkeeper: feet at (0,0), head top near y=-760
const RSKIN = '#B97A4C', RARM = 190, RSH = 545, RSX = 100;
const rHand = (side: -1 | 1, raise: number) => {
  const r = (raise * Math.PI) / 180;
  return [side * (RSX + RARM * Math.sin(r)), -RSH + RARM * Math.cos(r)];
};
type RamLook = {raiseL?: number; raiseR?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number; kick?: number; happyEyes?: boolean};
const Ramayya: React.FC<RamLook> = ({raiseL = 8, raiseR = 8, mouth = 'smile', look = [-1, 0], brows = 'normal', tilt = 0, kick = 0, happyEyes}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * RSX} ${-RSH})`}>
      <Piece d={`M${side * RSX - 24},${-RSH - 10} Q${side * RSX},${-RSH - 28} ${side * RSX + 24},${-RSH - 10} L${side * RSX + 16},${-RSH + RARM - 10} L${side * RSX - 16},${-RSH + RARM - 10} Z`} fill={RSKIN} />
      <Piece d={ell(side * RSX, -RSH + RARM, 24, 24)} fill={RSKIN} flat marker={false} />
    </g>
  );
  const up = brows === 'up' ? -10 : 0, bt = brows === 'worried' ? 8 : 0;
  return (
    <g>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${(kick * sd * 1.6).toFixed(1)},0)`}>
          <Piece d={rect(sd * 38 - 14, -90, sd * 38 + 14, -16)} fill={RSKIN} flat marker={false} />
          <Piece d={ell(sd * 42 - 8, -10, 36, 13)} fill="#7A4A22" flat marker={false} />
        </g>
      ))}
      {/* checked lungi */}
      <Piece d="M-122,-330 L122,-330 L112,-66 L-112,-66 Z" fill="#3E7BD6">
        <path d="M-118,-270 L118,-270 M-116,-210 L116,-210 M-114,-150 L114,-150 M-70,-326 L-64,-70 M0,-326 L0,-70 M70,-326 L64,-70" stroke="#BFE0FF" strokeWidth={6} opacity={0.75} />
        <path d="M-113,-92 L113,-92 L112,-66 L-112,-66 Z" fill="#FFFFFF" opacity={0.9} />
      </Piece>
      {arm(1, raiseR)}
      <Piece d={ell(0, -562, 82, 30)} fill={RSKIN} flat marker={false} />
      {/* white vest over a round tummy */}
      <Piece d="M-84,-566 L-46,-572 Q0,-500 46,-572 L84,-566 Q92,-500 128,-420 Q142,-330 118,-308 Q0,-284 -118,-308 Q-142,-330 -128,-420 Q-92,-500 -84,-566 Z" fill="#FFFFFF">
        <path d="M-96,-400 Q0,-372 96,-400" stroke="#DAD5C8" strokeWidth={5} fill="none" />
      </Piece>
      <Piece d={rect(-22, -596, 22, -556)} fill={RSKIN} flat marker={false} />
      {/* towel on the shoulder */}
      <Piece d="M50,-586 L104,-576 L112,-392 L62,-398 Z" fill="#FF8A1F" flat>
        <path d="M58,-420 L112,-414 M57,-436 L111,-430 M54,-550 L108,-542" stroke="#FFF3C4" strokeWidth={6} />
      </Piece>
      <g transform={`rotate(${tilt.toFixed(1)} 0 -592)`}>
        <Piece d={ell(-92, -650, 15, 22)} fill={RSKIN} flat marker={false} />
        <Piece d={ell(92, -650, 15, 22)} fill={RSKIN} flat marker={false} />
        <Piece d={ell(0, -654, 94, 90)} fill={RSKIN} />
        <Piece d="M-94,-664 Q-96,-742 -28,-748 Q0,-752 30,-748 Q96,-742 94,-664 Q80,-700 46,-712 Q0,-724 -46,-712 Q-80,-700 -94,-664 Z" fill="#2A2424" flat />
        {[-32, 32].map((ex) => happyEyes ? (
          <Line key={ex} d={`M${ex - 16},-654 Q${ex},-674 ${ex + 16},-654`} w={7} />
        ) : (
          <Piece key={ex} d={ell(ex, -658, 15, 18)} fill="#FFFDF4" flat marker={false}>
            <path d={ell(ex + look[0] * 6, -657 + look[1] * 7, 8, 10)} fill="#1E1A1A" />
            <path d={ell(ex + look[0] * 6 - 2, -661 + look[1] * 7, 3, 3)} fill="#FFF" />
          </Piece>
        ))}
        <Line d={`M-54,${-692 + up} L-14,${-696 + up - bt}`} w={10} />
        <Line d={`M54,${-692 + up} L14,${-696 + up - bt}`} w={10} />
        <path d="M-10,-704 L10,-704 M-10,-712 L10,-712" stroke="#FFFFFF" strokeWidth={4} opacity={0.8} />
        <path d={ell(0, -632, 15, 17)} fill="#A5683D" />
        <path d={ell(-58, -622, 15, 9)} fill="#E8737A" opacity={0.5} />
        <path d={ell(58, -622, 15, 9)} fill="#E8737A" opacity={0.5} />
        {mouthEl(mouth, -586, 0.75)}
        <Piece d="M-70,-592 Q-66,-616 -36,-618 Q-12,-618 0,-608 Q12,-618 36,-618 Q66,-616 70,-592 Q40,-598 0,-598 Q-40,-598 -70,-592 Z" fill="#2A2424" flat />
      </g>
      {arm(-1, raiseL)}
    </g>
  );
};

// ---------------------------------------------------------------- small things
const Coin: React.FC<{x: number; y: number; k?: number; glow?: number}> = ({x, y, k = 1, glow = 0}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k})`}>
    {glow > 0 && <path d={ell(0, 0, 34, 34)} fill="#FFF3A0" opacity={0.6 * glow} />}
    <g filter="url(#flat)"><path d={ell(0, 0, 19, 19)} fill="#FFC21F" /><path d={ell(0, 0, 12, 12)} fill="none" stroke="#C98A12" strokeWidth={3.5} /></g>
  </g>
);
type Item = 'milk' | 'choc' | 'bitten' | 'biscuit' | 'marbles';
const Thing: React.FC<{kind: Item}> = ({kind}) => {
  switch (kind) {
    case 'milk': return (
      <g filter="url(#flat)">
        <path d="M-32,-40 L-22,-34 L-10,-41 L0,-34 L10,-41 L22,-34 L32,-40 L34,44 L22,38 L10,45 L0,38 L-10,45 L-22,38 L-34,44 Z" fill="#FFFFFF" />
        <path d={rect(-32, -12, 33, 20)} fill="#2E9BFF" /><path d={ell(0, 4, 11, 11)} fill="#FFFFFF" />
      </g>);
    case 'choc': case 'bitten': return (
      <g filter="url(#flat)">
        <path d={kind === 'choc' ? 'M-22,-52 L22,-52 L22,0 L-22,0 Z' : 'M-22,-30 Q-14,-18 -8,-30 Q0,-16 8,-30 Q14,-18 22,-30 L22,0 L-22,0 Z'} fill="#6B3A1E" />
        <path d="M0,-28 L0,0 M-22,-14 L22,-14" stroke="#4A2612" strokeWidth={4} />
        <path d="M-26,-10 L-13,-4 L0,-12 L13,-4 L26,-10 L26,42 L-26,42 Z" fill="#7A4FD6" /><path d={rect(-26, 10, 26, 24)} fill="#FFD21F" />
      </g>);
    case 'biscuit': return (
      <g filter="url(#flat)">
        <path d="M-50,-24 L50,-24 L56,-14 L50,24 L-50,24 L-56,14 Z" fill="#FF4F6D" /><path d={ell(-20, 0, 19, 19)} fill="#E8B060" /><path d={ell(18, 0, 19, 19)} fill="#E8B060" />
        {[[-26, -5], [-14, 4], [-22, 8], [12, -5], [24, 4], [15, 8]].map(([x, y], i) => <path key={i} d={ell(x, y, 2.6, 2.6)} fill="#A86E30" />)}
      </g>);
    default: return (
      <g filter="url(#flat)">{[[-20, 6, '#22B84F'], [4, 8, '#FF3B30'], [26, 4, '#2FB4FF'], [-8, -14, '#FFD21F'], [16, -14, '#FF7FB0']].map(([x, y, c], i) => (
        <g key={i}><path d={ell(x as number, y as number, 14, 14)} fill={c as string} /><path d={ell((x as number) - 4, (y as number) - 5, 4, 3)} fill="#FFF" opacity={0.85} /></g>))}
      </g>);
  }
};
const Jar: React.FC<{x: number; y: number; c: string; k?: number}> = ({x, y, c, k = 1}) => (
  <g transform={`translate(${x},${y}) scale(${k})`} filter="url(#flat)">
    <path d="M-34,-84 Q-40,-76 -40,-64 L-38,0 L38,0 L40,-64 Q40,-76 34,-84 Z" fill="#DDF4FF" />
    {[[-20, -12], [2, -12], [22, -12], [-12, -30], [12, -30], [-22, -46], [2, -48], [22, -44]].map(([a, b], i) => <path key={i} d={ell(a, b, 11, 10)} fill={c} />)}
    <path d={rect(-36, -100, 36, -82)} fill="#E8262F" /><path d={rect(-30, -74, -23, -12)} fill="#FFFFFF" opacity={0.7} />
  </g>
);

// the guilty shadow: Chintu's own outline in dark paper, feet at (0,0), 530 tall at scale 1
const SHADOW_D = [ell(0, -398, 92, 94), 'M-46,-470 L-36,-526 L-12,-484 L2,-536 L24,-486 L48,-522 L56,-460 Z', 'M-74,-306 Q0,-322 74,-306 L90,-108 L52,-108 L46,0 L14,0 L4,-108 L-4,-108 L-14,0 L-46,0 L-52,-108 L-90,-108 Z',
  'M-64,-306 L-96,-290 L-136,-170 L-104,-158 L-60,-250 Z', 'M64,-306 L96,-290 L136,-170 L104,-158 L60,-250 Z'];
const Shadow: React.FC<{x: number; y: number; s: number; step: number; o?: number}> = ({x, y, s, step, o = 1}) => {
  if (s < 0.03) return null;
  const sway = Math.sin(step * 0.16) * 3;
  return (
    <g transform={`translate(${x.toFixed(1)},${y}) skewX(${sway.toFixed(2)}) scale(${s.toFixed(3)})`} opacity={0.86 * o}>
      <g filter="url(#flat)">
        {SHADOW_D.map((d, i) => <path key={i} d={d} fill="#2B2350" />)}
        {[-34, 34].map((ex) => <g key={ex}><path d={ell(ex, -398, 15, 18)} fill="#CFC6FF" /><path d={ell(ex, -391, 7, 8)} fill="#2B2350" /><path d={`M${ex - 20},${ex < 0 ? -424 : -438} L${ex + 20},${ex < 0 ? -438 : -424}`} stroke="#CFC6FF" strokeWidth={6} strokeLinecap="round" /></g>)}
        <path d="M-26,-340 Q0,-364 26,-340" stroke="#CFC6FF" strokeWidth={8} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

const SkyBack: React.FC<{t: number; dusk: number; x0: number; x1: number; sun: [number, number]}> = ({t, dusk, x0, x1, sun}) => (
  <g>
    <rect x={x0} y={-500} width={x1 - x0} height={1900} fill="url(#sky)" />
    <rect x={x0} y={-500} width={x1 - x0} height={1900} fill="url(#dusk)" opacity={dusk * 0.85} />
    <rect x={x0} y={-500} width={x1 - x0} height={1900} fill="url(#mkbg)" />
    <g transform={`translate(${sun[0]},${sun[1] + dusk * 260}) rotate(${(t * 10).toFixed(1)})`}>
      {Array.from({length: 10}).map((_, i) => <g key={i} transform={`rotate(${i * 36})`}><Piece d="M-13,-94 L0,-136 L13,-94 Z" fill={dusk > 0.3 ? '#FF7A2A' : '#FFB81C'} flat marker={false} /></g>)}
      <Piece d={ell(0, 0, 78, 78)} fill={dusk > 0.3 ? '#FF9A2A' : '#FFD21F'} />
    </g>
    {Array.from({length: Math.ceil((x1 - x0) / 620)}).map((_, i) => <Cloud key={i} x={x0 + 120 + i * 620 + t * (5 + (i % 3) * 2)} y={120 + (i % 3) * 60} k={0.6 + (i % 2) * 0.15} c={dusk > 0.4 ? '#FFD9C0' : '#FFFFFF'} />)}
  </g>
);

// ---------------------------------------------------------------- set 1: Chintu's front yard (steps at SEAT, crow on the wall)
const SEAT = 830, WALL_PERCH = [1225, 566];
const Yard: React.FC<{t: number; dusk: number}> = ({t, dusk}) => (
  <g>
    <SkyBack t={t} dusk={dusk} x0={-500} x1={2500} sun={[1560, 210]} />
    <Piece d="M-500,700 C200,560 900,640 1300,600 C1700,560 2100,640 2500,600 L2500,900 L-500,900 Z" fill="#7ED957" flat />
    <Piece d={rect(1000, 618, 2500, 880)} fill="#F2C9A0" flat><path d={rect(1000, 606, 2500, 636)} fill="#E0A878" />
      <path d="M1100,700 L1190,700 M1300,770 L1390,770 M1540,690 L1630,690 M1720,790 L1810,790" stroke="#DDAA7C" strokeWidth={7} /></Piece>
    <g transform="translate(1640,900)">
      <Piece d="M-34,20 C-20,-160 -26,-320 -48,-420 L44,-420 C26,-320 24,-160 38,20 Z" fill="#8A5A36" />
      {[[-150, -470, 150, 96], [140, -480, 160, 100], [0, -580, 210, 124]].map(([x, y, a, b], i) => <Piece key={i} d={ell(x, y, a, b)} fill={i === 2 ? '#178F3A' : '#1FAE45'} />)}
      {[[-210, -440], [-120, -510], [-40, -620], [70, -560], [170, -470], [220, -520], [30, -660]].map(([x, y], i) => <path key={i} d={`M${x},${y} q26,-22 54,-4 q-28,18 -54,4 Z M${x + 8},${y + 22} q26,-18 50,0 q-26,14 -50,0 Z`} fill="#7ED957" opacity={0.75} />)}
    </g>
    <Piece d={rect(180, 330, 1060, 885)} fill="#FFE47A"><path d={rect(180, 330, 1060, 885)} fill="url(#mkbg)" /><path d={rect(182, 800, 1058, 884)} fill="#F2413A" opacity={0.75} /></Piece>
    <Piece d="M110,350 L620,130 L1130,350 Z" fill="#FF5A2E"><path d="M430,232 L810,232 M280,292 L960,292" stroke="#D8401E" strokeWidth={7} /></Piece>
    <Piece d={rect(730, 480, 930, 790)} fill="#8A5A36" flat><path d="M830,484 L830,786" stroke="#5B3A29" strokeWidth={6} /><path d={ell(812, 640, 7, 7)} fill="#FFD21F" /></Piece>
    <Piece d={rect(310, 500, 520, 680)} fill="#2FB4FF" flat><path d="M415,500 L415,680 M310,590 L520,590" stroke="#FFFFFF" strokeWidth={12} /></Piece>
    <Piece d={`M-500,880 ${zig(-500, 2500, 880, 16, 75)} L2500,1500 L-500,1500 Z`} fill="#45CC5C" />
    <Piece d="M640,925 L1020,925 L1120,1300 L540,1300 Z" fill="#E0A15C" flat />
    <Piece d={rect(690, 780, 970, 850)} fill="#D8DDE5" /><Piece d={rect(640, 842, 1020, 925)} fill="#C3CAD6" />
    {[[260, 1000], [430, 940], [1240, 980], [1420, 1030], [1800, 960]].map(([x, y], i) => <Piece key={i} d={ell(x, y, 13, 13)} fill={['#FF4F6D', '#FFD21F', '#FFFFFF', '#FF8A2A', '#FF7FB0'][i]} flat marker={false} />)}
  </g>
);

// ---------------------------------------------------------------- set 2: the village lane and Ramayya's shop
const SHOP_X = 3440, RAM = 3880, COUNTER = 700, ROOF_PERCH = [3560, 66];
const LANE_HOUSES: [number, string, string][] = [[1330, '#FFC79A', '#FF5A2E'], [1800, '#9FE0FF', '#F2413A'], [2330, '#FFB3C7', '#FF8A2A'], [2800, '#C9F2A8', '#F2413A'], [4560, '#FFC79A', '#FF5A2E'], [5040, '#9FE0FF', '#F2413A']];
const Lane: React.FC<{t: number; dusk: number}> = ({t, dusk}) => (
  <g>
    <SkyBack t={t} dusk={dusk} x0={900} x1={5500} sun={[2960, 220]} />
    <Piece d="M900,720 C1700,600 2500,680 3200,640 C4000,600 4800,660 5500,640 L5500,900 L900,900 Z" fill="#7ED957" flat />
    {LANE_HOUSES.map(([x, wall, roof], i) => (
      <g key={i}>
        <Piece d={rect(x, 560, x + 320, 880)} fill={wall} flat>
          <path d={rect(x + 125, 720, x + 195, 880)} fill="#6B4226" /><path d={rect(x + 34, 630, x + 94, 690)} fill="#2FB4FF" /><path d={rect(x + 226, 630, x + 286, 690)} fill="#2FB4FF" />
          <path d={`M${x + 64},630 L${x + 64},690 M${x + 34},660 L${x + 94},660 M${x + 256},630 L${x + 256},690 M${x + 226},660 L${x + 286},660`} stroke="#FFFFFF" strokeWidth={6} />
        </Piece>
        <Piece d={`M${x - 30},574 L${x + 160},440 L${x + 350},574 Z`} fill={roof} flat />
      </g>
    ))}
    {[2230, 3190].map((x) => (
      <g key={x} transform={`translate(${x},890) scale(0.95)`}>
        <Piece d="M-24,20 C-16,-120 -20,-220 -34,-300 L34,-300 C20,-220 20,-120 28,20 Z" fill="#8A5A36" />
        <Piece d={ell(-70, -330, 96, 76)} fill="#1FAE45" /><Piece d={ell(74, -336, 98, 78)} fill="#1FAE45" /><Piece d={ell(0, -400, 130, 96)} fill="#178F3A" />
      </g>
    ))}
    {/* the shop */}
    <Piece d={rect(3320, 190, 4330, 890)} fill="#FFB84D"><path d={rect(3320, 190, 4330, 890)} fill="url(#mkbg)" /></Piece>
    <Piece d={rect(3345, 400, 3535, 888)} fill="#2E8B57" flat><path d="M3440,404 L3440,884 M3365,520 L3420,520 M3460,520 L3515,520 M3365,700 L3420,700 M3460,700 L3515,700" stroke="#1E6B41" strokeWidth={6} /></Piece>
    <Piece d={rect(3600, 262, 4290, 880)} fill="#7A4A2C" flat />
    {[430, 580].map((y, r) => (
      <g key={y}>
        <Piece d={rect(3610, y, 4280, y + 16)} fill="#C98A3E" flat marker={false} />
        {[3665, 3765, 4010, 4110, 4215].map((x, i) => <Jar key={x} x={x} y={y} k={0.85} c={['#FF4F6D', '#FFD21F', '#22B84F', '#FF8A1F', '#7A4FD6'][(i + r * 2) % 5]} />)}
      </g>
    ))}
    <Piece d={`M900,870 ${zig(900, 5500, 870, 18, 115)} L5500,1500 L900,1500 Z`} fill="#45CC5C" />
    <Piece d="M900,893 Q3200,877 5500,893 L5500,1012 Q3200,1032 900,1012 Z" fill="#E0A15C" flat />
  </g>
);
const ShopFront: React.FC = () => (
  <g>
    <Piece d={rect(3650, COUNTER, 4300, 948)} fill="#C9762E"><path d="M3780,730 L3780,940 M3910,730 L3910,940 M4040,730 L4040,940 M4170,730 L4170,940" stroke="#A35A1C" strokeWidth={6} /></Piece>
    <Piece d={rect(3630, COUNTER - 18, 4320, COUNTER + 14)} fill="#E89A4A" flat />
    <Jar x={4080} y={COUNTER - 18} c="#FF4F6D" /><Jar x={4170} y={COUNTER - 18} c="#FFD21F" /><Jar x={4260} y={COUNTER - 18} c="#22B84F" />
  </g>
);
const ShopTop: React.FC = () => (
  <g>
    <Piece d={rect(3290, 182, 4360, 226)} fill="#F2413A" />
    <g filter="url(#cut)">{Array.from({length: 12}).map((_, i) => <path key={i} d={`M${3290 + i * 89.2},222 L${3290 + (i + 1) * 89.2},222 L${3290 + (i + 1) * 89.2},262 Q${3290 + (i + 0.5) * 89.2},304 ${3290 + i * 89.2},262 Z`} fill={i % 2 ? '#FFFFFF' : '#F2413A'} />)}</g>
    <Piece d={rect(3620, 88, 4240, 192)} fill="#FFF6DC"><path d={rect(3634, 100, 4226, 180)} fill="none" stroke="#12B76A" strokeWidth={6} /></Piece>
    <text x={3930} y={164} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={64} fill="#1E6B41">రామయ్య అంగడి</text>
  </g>
);

// ---------------------------------------------------------------- set 3: Chintu's room
const Room: React.FC<{lid: number}> = ({lid}) => (
  <g>
    <rect x={-100} y={-100} width={2120} height={1280} fill="#9FE0FF" /><rect x={-100} y={-100} width={2120} height={1280} fill="url(#mkbg)" />
    <Piece d={rect(-100, 880, 2020, 1200)} fill="#F0A458" />
    <Piece d={rect(150, 190, 530, 530)} fill="#FFD9A0"><path d="M340,190 L340,530 M150,360 L530,360" stroke="#FFFFFF" strokeWidth={16} /></Piece>
    <Piece d="M110,170 L250,170 Q240,400 130,560 Z M570,170 L430,170 Q440,400 550,560 Z" fill="#FF7FB0" flat />
    <Piece d={rect(60, 700, 620, 900)} fill="#C98A3E" /><Piece d="M50,640 Q340,610 630,640 L630,780 L50,780 Z" fill="#7A4FD6" flat /><Piece d={ell(140, 636, 90, 40)} fill="#FFFFFF" flat />
    <Piece d={rect(1480, 220, 1760, 480)} fill="#FFFFFF" flat><path d="M1500,460 L1580,340 L1640,410 L1690,350 L1742,460 Z" fill="#22B84F" /><path d={ell(1690, 280, 26, 26)} fill="#FFD21F" /></Piece>
    <Piece d={rect(1060, 700, 1480, 734)} fill="#A86E30" /><Piece d={rect(1090, 730, 1124, 930)} fill="#8A5A36" flat /><Piece d={rect(1416, 730, 1450, 930)} fill="#8A5A36" flat />
    {/* the money tin: the lid tips back */}
    <g transform={`rotate(${(lid * 105).toFixed(1)} 1370 560)`}><Piece d={rect(1160, 530, 1380, 566)} fill="#FF8A1F" flat /></g>
    {lid > 0.4 && [[1200, 556], [1236, 546], [1272, 552], [1308, 544], [1342, 556]].map(([x, y], i) => <Coin key={i} x={x} y={y} />)}
    <Piece d={rect(1170, 562, 1370, 700)} fill="#2E6BF0"><path d={rect(1170, 610, 1370, 650)} fill="#FFD21F" /><path d={ell(1270, 630, 16, 16)} fill="#FFFFFF" /></Piece>
  </g>
);

// night slides across the frame: the next day at the shop
const NightSweep: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  if (t < t0 || t >= t0 + 0.9) return null;
  const x = 2000 - ((t - t0) / 0.9) * 4600;
  return (
    <g transform={`translate(${x.toFixed(1)},0)`}>
      <Piece d={`M0,-60 L2500,-60 ${Array.from({length: 8}).map((_, i) => `Q2590,${10 + i * 150} 2500,${90 + i * 150}`).join(' ')} L0,1180 ${Array.from({length: 8}).map((_, i) => `Q-90,${1100 - i * 150} 0,${1030 - i * 150}`).join(' ')} Z`} fill="#26306E" />
      <Piece d="M1240,320 a150,150 0 1,0 130,240 a120,120 0 1,1 -130,-240 Z" fill="#FFF3B0" />
      {[[300, 240], [620, 700], [860, 260], [1700, 300], [1900, 720], [2200, 260], [480, 480], [2100, 520]].map(([a, b], i) => <Piece key={i} d={ell(a, b, 13, 13)} fill="#FFF3B0" flat marker={false} />)}
    </g>
  );
};

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const mk = (i: number, d: number[]) => (L[i].marks ?? d.map((f) => f * L[i].dur)).map((x) => L[i].a + x);
  const CUT = L[1].a + (L[1].cutAt ?? 0.77);
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const MILK = L[2].a + 0.35, GIVE1 = L[2].e - 0.75;
  const EXTRA = L[3].a + 0.7;                              // the extra coin glints
  const BUY1 = L[4].e - 0.75;
  const OUT0 = L[5].a - 0.35, OUT1 = L[5].a + 0.75, BITE = L[5].a + 0.25;
  const SH1 = mk(5, [0.62])[0];
  const D2 = L[6].a - 0.35;
  const [GIVE2, BUY2, SH2] = mk(6, [0.36, 0.56, 0.76]);
  const D3 = L[7].a - 0.35;
  const [BUY3, SH3] = mk(7, [0.38, 0.62]);
  const HOME = L[8].a - 1.0, SITT = L[8].a - 0.3, DROP = L[8].a - 0.45;
  const CROW_IN = L[9].a - 0.85, PERCH = L[9].a + 0.05;
  const ROOM = L[10].a - 0.15, LID = L[10].a + 0.35, TAKE = L[10].a + 1.05, LANE = mk(10, [0.55])[0], ARR = L[10].e + 0.15;
  const PAY = mk(11, [0.6, 0.76, 0.92]);
  const VANISH = mk(12, [0.62])[0];
  const RW0 = L[12].e - 0.7, RW1 = L[13].a + 0.35, PAT = L[13].a + 0.75;
  const WALK = L[14].a - 0.25, TITLE = L[14].a + 0.35;
  const CARD = L[15].a - 0.3, TAP = L[15].e - 0.5, END = L[15].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, MILK, GIVE1, EXTRA, BUY1, OUT0, OUT1, BITE, SH1, D2, GIVE2, BUY2, SH2, D3, BUY3, SH3, HOME, SITT, DROP, CROW_IN, PERCH, ROOM, LID, TAKE, LANE, ARR, PAY, VANISH, RW0, RW1, PAT, WALK, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const CoinShadow: React.FC<CoinShadowProps> = ({lines, audio, title = 'నీడ చెప్పిన నిజం'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const {CUT, HOLD0, HOLD1, TR0, TR1, MILK, GIVE1, EXTRA, BUY1, OUT0, OUT1, BITE, SH1, D2, GIVE2, BUY2, SH2, D3, BUY3, SH3, HOME, SITT, DROP, CROW_IN, PERCH, ROOM, LID, TAKE, LANE, ARR, PAY, VANISH, RW0, RW1, PAT, WALK, TITLE, CARD, TAP, END} = actionTimes(L);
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
  const KS = 0.8, RS = 0.9;

  const hook = t < CUT;
  const D2M = D2 + 0.45, D3M = D3 + 0.45;                  // the night panel covers the whole frame here
  const set: 'yard' | 'lane' | 'room' = hook || (t >= HOME && t < ROOM) ? 'yard' : t >= ROOM && t < LANE ? 'room' : 'lane';
  const day = t < D2M ? 1 : t < D3M ? 2 : 3;

  // ---- the shadow: grows with each kept coin, shrinks with each returned one
  const S1 = 0.62, S2 = 1.2, S3 = 1.72;
  const sh = hook ? S3 : kf(t, [[SH1, 0], [SH1 + 0.35, S1], [SH2, S1], [SH2 + 0.4, S2], [SH3, S2], [SH3 + 0.5, S3], [PAY[0] + 0.1, S3], [PAY[0] + 0.5, S2], [PAY[1] + 0.1, S2], [PAY[1] + 0.5, S1], [PAY[2] + 0.1, S1], [PAY[2] + 0.5, 0.42], [VANISH, 0.42], [VANISH + 0.4, 0]]);
  const shPuff = [SH1, SH2, SH3].reduce((s, x) => s + (t >= x && t < x + 0.7 ? Math.sin(((t - x) / 0.7) * Math.PI) * 0.1 : 0), 0);

  // ---- Chintu
  let cx = SHOP_X, rL = 8, rR = 8, cM: Mouth = 'smile', cLook: [number, number] = [1, -0.3], cB: Brows = 'normal', cTilt = 0, cHappy = false, tear = 0, crouch = 0, walking = false, kidY = 930;
  let left: Item | null = null, right: Item | null = null, coins = 0;
  if (set === 'yard') {
    if (hook) {
      cx = SEAT; crouch = 70; rL = 60 + sw * 10; rR = 60 - sw * 10; cM = say('chintu', 'worried'); cB = 'worried'; cLook = [t < L[0].a + 0.5 ? 0 : sw > 0 ? 1 : -1, -0.8]; cTilt = sw * 5;
    } else {
      cx = ip(t, HOME, SITT, SEAT + 330, SEAT, Easing.out(Easing.quad)); walking = t < SITT - 0.08; crouch = kf(t, [[SITT - 0.1, 0], [SITT + 0.25, 70]]);
      cM = say('chintu', 'frown', 'worried'); cB = 'worried'; cLook = [0.3, 0.9]; cTilt = 7; rL = 20; rR = 20;
      if (t < DROP) { right = 'marbles'; rR = 45; }
      if (t >= L[8].a) tear = ((t - L[8].a) * 0.55) % 1 + 0.01;
      if (t >= CROW_IN + 0.4) { cLook = [1, -0.4]; cTilt = 0; tear = 0; cB = 'up'; cM = 'o'; }
      if (t >= L[9].a + 1.6) { cB = 'normal'; cM = 'smile'; }
    }
  } else if (set === 'room') {
    cx = 960; rR = t < LID ? 60 : t < TAKE ? 96 + sw * 6 : kf(t, [[TAKE, 96], [TAKE + 0.4, 128]]); cM = t < TAKE ? 'smile' : 'grin'; cLook = t < TAKE + 0.2 ? [1, 0.4] : [1, -0.4]; cB = 'up'; coins = t >= TAKE ? 3 : 0;
  } else if (t < WALK) {
    if (day === 1 && t < D2M) {
      cx = t < OUT0 ? ip(t, CUT, L[2].a + 0.05, SHOP_X - 420, SHOP_X, Easing.out(Easing.quad)) : ip(t, OUT0, OUT1, SHOP_X, SHOP_X - 330);
      walking = (t > HOLD1 && t < L[2].a) || (t >= OUT0 && t < OUT1);
      if (t >= MILK - 0.3 && t < MILK + 0.35) rR = 100;
      if (t >= MILK + 0.35) left = 'milk';
      if (left) rL = 42;
      if (t >= GIVE1 - 0.3 && t < BUY1 - 0.2) { rR = 84; coins = t >= GIVE1 + 0.3 ? 4 : 0; cLook = [1, 0.3]; }
      if (t >= EXTRA && t < L[4].a) { cM = 'o'; cB = 'up'; cLook = [1, 0.8]; }
      if (t >= L[4].a) { cM = say('chintu', 'grin'); cB = 'cross'; cLook = [flap && t < L[4].a + 1 ? 1 : 0.6, 0]; cTilt = -5; }
      if (t >= BUY1 - 0.2) { coins = 0; rR = 100; if (t >= BUY1 + 0.15) right = 'choc'; }
      if (t >= OUT0) { rR = t < BITE + 0.35 ? 146 : 60; right = t >= BITE ? 'bitten' : 'choc'; cB = 'normal'; cM = t < BITE ? 'open' : t < BITE + 0.4 ? (flap ? 'o' : 'smile') : 'frown'; cLook = [0.4, 0.4]; }
      if (t >= SH1) { cM = 'worried'; cB = 'worried'; cLook = [-1, -0.1]; }
    } else if (day === 2 && t < D3M) {
      left = 'milk'; rL = 42; cM = 'smile'; rR = 84; coins = t >= GIVE2 + 0.3 && t < BUY2 - 0.1 ? 4 : 0;
      if (coins) cM = 'grin';
      if (t >= BUY2) { right = 'biscuit'; rR = 70; cM = 'grin'; }
      if (t >= SH2) { cM = 'worried'; cB = 'worried'; cLook = [-1, -0.4]; cTilt = 4; }
    } else if (t < HOME) {
      left = 'milk'; rL = 42; rR = 84; coins = t < BUY3 - 0.1 ? 4 : 0; cM = 'smile';
      if (t >= BUY3) { right = 'marbles'; rR = 70; cM = 'grin'; }
      if (t >= SH3) { cM = 'worried'; cB = 'worried'; cLook = [-0.7, -1]; cTilt = 7; }
    } else if (t < ARR) {
      cx = ip(t, LANE, ARR, 2280, SHOP_X, Easing.out(Easing.quad)); walking = true; rL = 60 + sw * 30; rR = 95; coins = 3; cM = flap ? 'open' : 'smile'; cB = 'up'; cLook = [1, 0];
    } else {
      const sorry = t < PAY[0] - 0.4;
      coins = PAY.filter((p) => t < p).length; rR = coins ? 88 : 14; rL = sorry ? 40 : 14; cM = say('chintu', 'smile', sorry ? 'worried' : 'open'); cB = sorry ? 'worried' : 'normal'; cLook = [1, sorry ? -0.1 : -0.5];
      PAY.forEach((p) => { if (t >= p - 0.18 && t < p + 0.18) rR = 74; });
      if (t >= PAY[2] + 0.3 && t < VANISH) cLook = [-1, 0];
      if (t >= VANISH) { cHappy = true; cM = 'grin'; }
      cx = ip(t, RW0, RW1 - 0.2, SHOP_X, SHOP_X - 110); if (t >= RW0 && t < RW1 - 0.2) walking = true;
      if (t >= VANISH + 0.1 && t < RW0) { rL = 130 + sw * 14; rR = 130 - sw * 14; }
      if (t >= RW0) { cHappy = t >= PAT; cLook = [1, -0.8]; cM = t >= PAT ? 'grin' : 'smile'; }
    }
  } else {                                                // home again, light and free
    cx = 2620 - ip(t, WALK, CARD + 0.8, 0, 560, Easing.linear); walking = t < CARD + 0.8; cHappy = !blink; cM = 'grin'; rL = 60 + sw * 30; rR = walking ? 60 - sw * 30 : 145 + sw * 22; cLook = [0, 0];
  }
  if (walking) kidY -= Math.abs(Math.sin(t * 11)) * 12;
  const hand = (side: -1 | 1, raise: number) => [side * (70 + 125 * Math.sin((raise * Math.PI) / 180)), -285 + crouch + 125 * Math.cos((raise * Math.PI) / 180)];
  const hR = hand(1, rR), hL = hand(-1, rL);
  const kidS = set === 'room' ? 1 : KS;
  const palm = [SHOP_X + KS * hand(1, 84)[0], 930 + KS * hand(1, 84)[1] - 12];

  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${(set === 'room' ? 980 : kidY).toFixed(1)}) scale(${kidS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} raiseL={rL} raiseR={rR} kick={walking ? kick(12) : 0} mouth={cM} look={cLook} brows={cB} crouch={crouch} tear={tear}
        tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
      {left && <g transform={`translate(${hL[0].toFixed(1)},${(hL[1] + 14).toFixed(1)})`}><Thing kind={left} /></g>}
      {right && <g transform={`translate(${hR[0].toFixed(1)},${(hR[1] - 20).toFixed(1)})`}><Thing kind={right} /></g>}
      {Array.from({length: coins}).map((_, i) => <Coin key={i} x={hR[0] - 20 + (i % 3) * 21 + (i === 3 ? 20 : 0)} y={hR[1] - 18 - (i === 3 ? 22 : (i % 2) * 5)} glow={i === 3 && day === 1 && t >= EXTRA && t < BUY1 ? 0.5 + 0.5 * Math.sin(t * 9) : 0} />)}
    </g>
  );

  // ---- Ramayya
  let rx = RAM, qL = 14, qR = 14, qM: Mouth = say('ramayya', 'smile'), qLook: [number, number] = [-1, 0.3], qH = false, qB: Brows = 'normal';
  const rWalk = t >= RW0 && t < RW1;
  const giving = (g: number) => t >= g - 0.35 && t < g + 0.35;
  if (t < HOME) {
    if (giving(MILK) || giving(BUY1) || giving(BUY2) || giving(BUY3)) qL = 72;
    if (giving(GIVE1) || giving(GIVE2)) { qL = 62; qR = 110; qLook = [1, -0.2]; }           // busy with the other jars while the coins drop
    else if (t >= GIVE1 + 0.35 && t < BUY1 - 0.35) { qLook = [1, 0]; qR = 110 + sw * 8; }
  } else if (t >= LANE) {
    if (t >= L[11].a && t < PAY[2] + 0.2) { qB = 'up'; qM = t < PAY[0] ? 'o' : 'smile'; qLook = [-1, 0.5]; }
    if (t >= VANISH) qH = t < L[13].a;
    rx = ip(t, RW0, RW1, RAM, 3545);
    if (t >= PAT - 0.3) { qL = kf(t, [[PAT - 0.3, 14], [PAT, 47]]) + (t >= PAT ? (flap ? 3 : -3) : 0); qH = true; }
  }
  const ramEl = (
    <g transform={`translate(${rx.toFixed(1)},${(930 - (rWalk ? Math.abs(Math.sin(t * 11)) * 8 : 0)).toFixed(1)}) scale(${RS}) ${jitO('ram')}`}>
      <Ramayya raiseL={qL} raiseR={qR} mouth={qM} look={qLook} brows={qB} happyEyes={qH && !(talking('ramayya') && blink)} kick={rWalk ? kick(5) : 0} tilt={talking('ramayya') ? (flap ? 2.5 : -2.5) : 0} />
    </g>
  );
  const rh = (raise: number) => [RAM + RS * rHand(-1, raise)[0], 930 + RS * rHand(-1, raise)[1]];

  // ---- things in the air (counter -> hand, hand -> counter)
  const fly: React.ReactNode[] = [];
  ([[MILK, 'milk'], [BUY1, 'choc'], [BUY2, 'biscuit'], [BUY3, 'marbles']] as [number, Item][]).forEach(([a, kind]) => {
    if (t >= a - 0.25 && t < a + (kind === 'milk' ? 0.35 : kind === 'choc' ? 0.15 : 0)) {
      const u = Math.min(1, (t - a + 0.25) / 0.35), p = quad(u, rh(72), [3640, 520], palm);
      fly.push(<g key={kind} transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) scale(0.85)`}><Thing kind={kind} /></g>);
    }
  });
  [GIVE1, GIVE2].forEach((g, j) => { for (let i = 0; i < 4; i++) {
    const a = g - 0.1 + i * 0.07; if (t >= a && t < g + 0.3) { const u = Math.min(1, (t - a) / 0.25); const s = rh(62); fly.push(<Coin key={`g${j}${i}`} x={s[0] + (palm[0] - s[0]) * u + (i - 1.5) * 10} y={s[1] + (palm[1] - s[1]) * u * u} k={0.85} />); }
  } });
  if (t >= PAY[0] && t < WALK) PAY.forEach((p, i) => {
    if (t < p) return;
    const u = Math.min(1, (t - p) / 0.22), q = quad(u, palm, [3680 + i * 40, 590], [3700 + i * 62, COUNTER - 34]);
    fly.push(<Coin key={`p${i}`} x={q[0]} y={q[1]} k={1.05} glow={ip(t, p + 0.2, p + 0.9, 1, 0)} />);
  });

  // ---- marbles spilled on the yard path
  const spilled = set === 'yard' && !hook && t >= DROP ? [[60, 965, '#22B84F'], [150, 985, '#FF3B30'], [215, 950, '#2FB4FF'], [290, 990, '#FFD21F'], [-70, 990, '#FF7FB0']].map(([dx, y, c], i) => {
    const u = Math.min(1, (t - DROP) / 0.6), e = 1 - (1 - u) ** 2;
    return <g key={i} filter="url(#flat)"><path d={ell(SEAT + 170 + ((dx as number) - 100) * e, 760 + ((y as number) - 760) * Math.min(1, u * 1.8) - Math.abs(Math.sin(u * 9)) * 26 * (1 - u), 14, 14)} fill={c as string} /></g>;
  }) : null;

  // ---- Kaaki
  let crow: number[] | null = null, wingFast = false;
  if (set === 'yard' && !hook && t >= CROW_IN) { crow = t < PERCH ? quad(ease((t - CROW_IN) / (PERCH - CROW_IN)), [1720, 60], [1500, 420], WALL_PERCH) : WALL_PERCH; wingFast = t < PERCH; }
  else if (set === 'lane' && t >= RW0 && t < WALK) { crow = t < PAT ? quad(ease((t - RW0) / (PAT - RW0)), [2950, -120], [3300, -40], [ROOF_PERCH[0] - 0, ROOF_PERCH[1] + 62]) : [ROOF_PERCH[0], ROOF_PERCH[1] + 62]; wingFast = t < PAT; }
  else if (t >= WALK) { crow = [cx + 330 + Math.sin(t * 2) * 20, 420 + Math.sin(t * 3.2) * 24]; wingFast = true; }
  const crowEl = crow && (
    <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(0.85) ${jitO('crow', 2)}`}>
      <Crow wing={wingFast ? (step % 2 ? -40 : 30) : t >= PAT && set === 'lane' ? (flap ? -50 : -20) : talking('kaaki') ? (flap ? -14 : 4) : 0} beakOpen={(talking('kaaki') || (set === 'lane' && t >= PAT && t < WALK)) && flap} look={-0.5} />
    </g>
  );

  // ---- light and camera
  const dusk = hook ? 0.75 : set === 'yard' ? 0.75 : t >= LANE ? kf(t, [[LANE, 0.55], [PAY[0], 0.55], [VANISH, 0.3], [VANISH + 0.5, 0]]) : 0;
  const gloom = hook ? 0.7 : kf(t, [[SH1, 0], [SH1 + 0.4, 0.2], [SH2, 0.2], [SH2 + 0.4, 0.45], [SH3, 0.45], [SH3 + 0.5, 0.8], [L[9].a, 0.8], [PAY[0], 0.5], [PAY[2], 0.2], [VANISH + 0.3, 0]]);
  let cam = {x: 960, y: 540, z: 1};
  if (hook) cam = {x: 860, y: kf(t, [[0, 640], [L[0].a + 0.9, 560]]), z: kf(t, [[0, 1.5], [L[0].a + 0.5, 1.4], [L[0].a + 1.3, 1.04], [CUT, 1.0]])};
  else if (set === 'yard') cam = {x: kf(t, [[HOME, 950], [L[8].a + 0.6, 890], [CROW_IN, 890], [PERCH, 1000]]), y: kf(t, [[HOME, 540], [L[8].a + 0.9, 610], [CROW_IN, 610], [PERCH, 600]]), z: kf(t, [[HOME, 1.02], [L[8].a + 0.9, 1.25], [CROW_IN, 1.25], [PERCH, 1.2]])};
  else if (set === 'lane' && t < D2M) cam = {
    x: kf(t, [[CUT, 3560], [L[2].a, 3660], [L[3].a - 0.05, 3660], [EXTRA, 3590], [L[4].a - 0.05, 3590], [L[4].a + 0.45, 3580], [OUT0, 3600], [OUT1, 3240]]),
    y: kf(t, [[CUT, 545], [L[3].a - 0.05, 560], [EXTRA, 690], [L[4].a - 0.05, 690], [L[4].a + 0.45, 600], [OUT1, 640]]),
    z: kf(t, [[CUT, 1.02], [L[2].a, 1.16], [L[3].a - 0.05, 1.18], [EXTRA, 2.15], [L[4].a - 0.05, 2.2], [L[4].a + 0.45, 1.4], [OUT0, 1.4], [OUT1, 1.5]])};
  else if (set === 'lane' && t < D3M) cam = {x: kf(t, [[D2M, 3630], [SH2, 3630], [SH2 + 0.5, 3510]]), y: kf(t, [[D2M, 590], [SH2, 590], [SH2 + 0.5, 570]]), z: kf(t, [[D2M, 1.22], [SH2, 1.28], [SH2 + 0.5, 1.2]])};
  else if (set === 'lane' && t < HOME) cam = {x: kf(t, [[D3M, 3620], [SH3, 3600], [SH3 + 0.6, 3520]]), y: kf(t, [[D3M, 600], [SH3, 600], [SH3 + 0.6, 500]]), z: kf(t, [[D3M, 1.25], [SH3, 1.28], [SH3 + 0.6, 1.0]])};
  else if (set === 'lane' && t < WALK) cam = {x: t < ARR ? cx + 90 : kf(t, [[ARR, SHOP_X + 90], [ARR + 0.6, 3620], [RW0, 3620], [RW1, 3480]]), y: kf(t, [[LANE, 560], [ARR, 540], [PAY[0], 600], [VANISH, 600], [RW1, 545]]), z: kf(t, [[LANE, 1.05], [ARR, 1.02], [PAY[0], 1.18], [VANISH, 1.18], [RW1, 1.04]])};
  else if (set === 'lane') cam = {x: cx - 40, y: kf(t, [[WALK, 620], [TITLE + 0.5, 590]]), z: kf(t, [[WALK, 1.3], [TITLE + 0.5, 1.14]])};
  const camT = `translate(960,540) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;
  // the shadow stands behind him: beside his shoulder when small, over him when big
  const shX = cx - (sh < S1 ? 165 : ip(sh, S1, S3, 165, 40, Easing.linear)) * (walking && t >= LANE ? 1.5 : 1);
  const shadowEl = (hook || t >= SH1) && t < WALK && set !== 'room' && <Shadow x={shX} y={922} s={sh * (1 + shPuff)} step={step} />;

  const scene = set === 'room' ? (
    <g transform={`translate(960,540) scale(${ip(t, ROOM, LANE, 1.02, 1.14).toFixed(4)}) translate(-1040,-560)`}>
      <Room lid={ip(t, LID, LID + 0.35, 0, 1, Easing.out(Easing.back(1.4)))} />
      <Shadow x={700} y={960} s={1.45} step={step} />
      {chintuEl}
      <Burst t={t} t0={LID + 0.2} x={1270} y={540} c={['#FFD21F', '#FFFFFF']} n={8} up size={0.8} />
    </g>
  ) : (
    <g transform={camT}>
      {set === 'yard' ? <Yard t={t} dusk={dusk} /> : <Lane t={t} dusk={dusk} />}
      {shadowEl}
      {set === 'lane' && ramEl}
      {set === 'lane' && <ShopFront />}
      {set === 'lane' && <ShopTop />}
      {chintuEl}
      {spilled}
      {fly}
      {crowEl}
      {[SH1, SH2, SH3].map((x, i) => <Burst key={`s${i}`} t={t} t0={x} x={shX} y={900} c={['#5A4C9A', '#8A7FC8']} n={9} up size={0.7 + i * 0.35} />)}
      {PAY.map((p, i) => <Burst key={`p${i}`} t={t} t0={p + 0.2} x={3700 + i * 62} y={COUNTER - 40} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} up size={0.6 + i * 0.15} />)}
      <Burst t={t} t0={VANISH + 0.25} x={shX} y={780} c={['#FFFFFF', '#FFD21F', '#FF7FB0', '#8FD8FF']} n={14} size={1.8} />
      {t >= PAT && t < PAT + 2.4 && set === 'lane' && t < WALK && [0, 1, 2].map((i) => {
        const ph = ((t - PAT) * 0.6 + i / 3) % 1;
        return <g key={i} transform={`translate(${cx - 110 + (i - 1) * 60},${(520 - ph * 150).toFixed(1)})`}><Piece d="M0,0 C-20,-24 -44,0 0,30 C44,0 20,-24 0,0 Z" fill="#FF4F6D" flat marker={false} opacity={ph < 0.8 ? 1 : (1 - ph) * 5} /></g>;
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
        <NightSweep t={t} t0={D2} /><NightSweep t={t} t0={D3} />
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
