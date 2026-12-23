// "తర్వాత చేద్దాం!" (We'll Do It Later!) - daily story 2026-12-19, paper cut-out style of Chintu.tsx / LieBalloon.tsx / AngryCloud.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-19/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'cheema' | 'raju' | 'kaaki';
export type LaterLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number; marks?: number[]};
export type DoLaterProps = {
  lines: LaterLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: LaterLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const doLaterDuration = (p: DoLaterProps) => {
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
    <linearGradient id="eve" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#4F8BF0" /><stop offset="0.42" stopColor="#FFB08A" /><stop offset="0.68" stopColor="#FFD67A" />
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
  crouch?: number; tear?: number; sit?: boolean; droopy?: boolean; front?: boolean;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean; messy?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};
const RAJU: KidStyle = {skin: '#C98A58', shirt: '#FFC81F', shorts: '#12A67A', messy: true};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, back, sweat = 0, crouch = 0, tear = 0, sit, droopy, front}) => {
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
      {!sit && [-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 32} ${-125 + crouch})`}>
          <Piece d={rect(sd * 32 - 16, -125 + crouch, sd * 32 + 16, -20)} fill={s.skin} />
          <Piece d={ell(sd * 40, -12, 30, 14)} fill={s.girl ? '#C2185B' : '#5B3A29'} flat marker={false} />
        </g>
      ))}
      <g transform={`translate(0,${crouch.toFixed(1)})`}>
      {!s.girl && <Piece d="M-78,-188 L78,-188 L86,-110 L10,-110 L0,-132 L-10,-110 L-86,-110 Z" fill={s.shorts!} />}
      {s.girl && back && [-1, 1].map((sd) => <Piece key={sd} d={`M${sd * 84},-420 Q${sd * 112},-340 ${sd * 96},-250 L${sd * 76},-252 Q${sd * 86},-340 ${sd * 66},-410 Z`} fill={hair} flat />)}
      {!front && arm(-1, raiseL)}
      {!front && arm(1, raiseR)}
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
      {front && arm(-1, raiseL)}
      {front && arm(1, raiseR)}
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
                {s.messy
                  ? <Piece d="M-88,-436 L-122,-452 L-92,-470 L-104,-506 L-64,-494 L-52,-530 L-22,-500 L10,-526 L26,-496 L66,-516 L66,-484 L108,-490 L90,-458 L120,-436 L86,-430 Z" fill={hair} flat marker={false} />
                  : <Piece d="M-44,-474 L-34,-522 L-12,-482 L2,-532 L22,-484 L46,-518 L52,-472 Z" fill={hair} flat marker={false} />}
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
                  {droopy && <path d={`M${ex - 21},-388 L${ex + 21},-388 L${ex + 21},-420 L${ex - 21},-420 Z`} fill={s.skin} stroke="#1E1A1A" strokeWidth={0} />}
                  {droopy && <path d={`M${ex - 20},-388 L${ex + 20},-388`} stroke="#1E1A1A" strokeWidth={5} />}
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
      {sit && [-1, 1].map((sd) => (
        <g key={`s${sd}`}>
          <Piece d={ell(sd * 46, -24, 66, 19, sd * 10)} fill={s.skin} flat />
          <Piece d={ell(sd * -26, -8, 30, 14)} fill="#5B3A29" flat marker={false} />
        </g>
      ))}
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
// ---------------------------------------------------------------- the three things (origin: bottom centre; the kite: its middle)
const Crayons: React.FC = () => (
  <g>
    {['#FF3B30', '#2E6BF0', '#22B84F', '#FF8A1F', '#7A4FD6'].map((c, i) => <Piece key={c} d={`M${-36 + i * 15},-50 L${-36 + i * 15},-84 L${-29.5 + i * 15},-100 L${-23 + i * 15},-84 L${-23 + i * 15},-50 Z`} fill={c} flat marker={false} />)}
    <Piece d={rect(-44, -66, 44, 0)} fill="#FFD21F" flat><path d={rect(-44, -46, 44, -22)} fill="#FF4F6D" /><path d="M-26,-34 Q-13,-44 0,-34 T26,-34" stroke="#FFFFFF" strokeWidth={5} fill="none" /></Piece>
  </g>
);
const ToyCar: React.FC<{roll: number}> = ({roll}) => (
  <g>
    <Piece d="M-36,-50 L-22,-84 L24,-84 L42,-50 Z" fill="#FFD21F" flat><path d="M-22,-54 L-13,-76 L-2,-76 L-2,-54 Z M6,-54 L6,-76 L19,-76 L30,-54 Z" fill="#9AD8F2" /></Piece>
    <Piece d="M-68,-18 L-68,-40 Q-66,-54 -48,-54 L46,-54 Q68,-50 70,-32 L70,-18 Z" fill="#FF7A1F" flat><path d={ell(62, -36, 6, 6)} fill="#FFF6B0" /></Piece>
    {[-38, 40].map((x) => <g key={x} transform={`rotate(${roll.toFixed(0)} ${x} -16)`}><Piece d={ell(x, -16, 17, 17)} fill="#2B2B36" flat marker={false}><path d={ell(x, -16, 7, 7)} fill="#D8DDE5" /><path d={`M${x},-31 L${x},-1`} stroke="#D8DDE5" strokeWidth={3} /></Piece></g>)}
  </g>
);
const Kite: React.FC<{rot: number}> = ({rot}) => (
  <g transform={`rotate(${rot.toFixed(1)})`}>
    <Line d="M0,90 Q-30,140 10,180" w={4} c="#FFFFFF" />
    {[120, 165].map((y, i) => <Piece key={y} d={`M-6,${y} l-18,-10 l0,20 Z M-6,${y} l18,-10 l0,20 Z`} fill={['#FF3B30', '#45CC5C'][i]} flat marker={false} />)}
    <Piece d="M0,-80 L58,0 L0,90 L-58,0 Z" fill="#FFD21F">
      <path d="M0,-80 L58,0 L0,0 Z" fill="#FF3B30" /><path d="M0,0 L-58,0 L0,90 Z" fill="#2FB4FF" />
      <path d="M0,-80 L0,90 M-58,0 L58,0" stroke="#7A4A22" strokeWidth={4} />
    </Piece>
  </g>
);
const mix = (a: string, b: string, u: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16), v = Math.max(0, Math.min(1, u));
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * v).toString(16).padStart(2, '0')).join('')}`;
};

// ---------------------------------------------------------------- props of this story
const Snack: React.FC = () => (
  <g>
    <Piece d="M-30,-44 L-20,-50 L-10,-44 L0,-50 L10,-44 L20,-50 L30,-44 Q24,0 32,40 L22,46 L10,40 L0,46 L-10,40 L-22,46 L-32,40 Q-24,0 -30,-44 Z" fill="#8A4FE0" flat>
      <path d={ell(0, 0, 20, 20)} fill="#FFD21F" /><path d={ell(-5, -3, 8, 6) + ell(7, 5, 7, 5)} fill="#FF8A1F" />
    </Piece>
  </g>
);
const Ball: React.FC<{rot: number}> = ({rot}) => (
  <g transform={`rotate(${rot.toFixed(0)})`}>
    <Piece d={ell(0, 0, 36, 36)} fill="#FFFFFF"><path d="M0,0 L-34,-12 A36,36 0 0 1 0,-36 Z" fill="#FF3B30" /><path d="M0,0 L34,-12 A36,36 0 0 1 24,27 Z" fill="#2E6BF0" /><path d="M0,0 L-6,35 A36,36 0 0 1 -33,14 Z" fill="#22B84F" /></Piece>
  </g>
);
// jaggery crumb, middle at (0,0)
const Crumb: React.FC<{k?: number; i?: number}> = ({k = 1, i = 0}) => (
  <g transform={`scale(${k}) rotate(${i * 23})`}>
    <Piece d="M-80,20 L-66,-34 L-20,-54 L36,-46 L76,-16 L70,34 L24,52 L-44,48 Z" fill="#D9861F" flat>
      <path d="M-66,-34 L-20,-54 L36,-46 L76,-16 L20,-8 L-40,-2 Z" fill="#F2AE45" /><path d={ell(-20, 24, 8, 6) + ell(30, 18, 7, 5)} fill="#B5660F" />
    </Piece>
  </g>
);
const Leaf: React.FC<{len?: number}> = ({len = 220}) => (
  <Piece d={`M0,0 C${-len * 0.24},${-len * 0.25} ${-len * 0.2},${-len * 0.8} 0,${-len} C${len * 0.2},${-len * 0.8} ${len * 0.24},${-len * 0.25} 0,0 Z`} fill="#22B84F" flat>
    <path d={`M0,-4 L0,${-len * 0.93} ${[0.25, 0.42, 0.59, 0.75].map((u) => `M0,${-len * u} l${-len * 0.1},${-len * 0.09} M0,${-len * u} l${len * 0.1},${-len * 0.09}`).join(' ')}`} stroke="#138A38" strokeWidth={5} fill="none" />
  </Piece>
);

// Cheema the ant, facing right, feet at (0,0), about 200 tall
type AntLook = {walk?: boolean; step: number; crumb?: number; point?: boolean; clap?: boolean; give?: boolean; mouth?: Mouth; sleep?: boolean; happy?: boolean; look?: [number, number]};
const ANT = '#C24A2A', ANT2 = '#A83A20';
const Cheema: React.FC<AntLook> = ({walk, step, crumb = 0, point, clap, give, mouth = 'smile', sleep, happy, look = [1, 0]}) => {
  const sw = (i: number) => (walk ? ((step + i) % 2 ? 14 : -14) : 0), f = Math.floor(step / 2) % 2;
  return (
    <g>
      {[-86, -52, -10, 18].map((x, i) => <Line key={x} d={`M${x * 0.7},-58 L${x + sw(i) * 0.4 - 6},-30 L${x + sw(i)},-2`} w={9} c={ANT2} />)}
      <Piece d={ell(-64, -66, 54, 40, 12)} fill={ANT}><path d={`M-92,-98 Q-78,-66 -96,-38 M-66,-104 Q-52,-66 -70,-28`} stroke={ANT2} strokeWidth={7} fill="none" /></Piece>
      <Piece d={ell(2, -76, 28, 32)} fill={ANT} flat />
      {crumb > 0.03 && !give && <g transform={`translate(-62,-168) scale(${crumb.toFixed(2)})`}><Crumb /></g>}
      {/* antennae, head, headband */}
      <Line d={`M28,-180 Q${30 + f * 3},-216 58,-226 M54,-180 Q${66 + f * 3},-208 94,-210`} w={7} c={ANT2} />
      <Piece d={ell(60, -227, 9, 9) + ell(96, -211, 9, 9)} fill="#FFD21F" flat marker={false} />
      <Piece d={ell(40, -138, 56, 52)} fill={ANT} />
      <Piece d="M-14,-150 Q38,-190 94,-152 L90,-168 Q40,-206 -8,-168 Z" fill="#FF2D3F" flat marker={false} />
      <Piece d={`M-12,-160 l-36,${f ? -14 : -6} l8,20 Z M-12,-158 l-30,${f ? 14 : 20} l24,4 Z`} fill="#FF2D3F" flat marker={false} />
      {[22, 62].map((ex) => sleep || happy
        ? <Line key={ex} d={sleep ? `M${ex - 13},-138 Q${ex},-126 ${ex + 13},-138` : `M${ex - 13},-132 Q${ex},-150 ${ex + 13},-132`} w={6} />
        : <Piece key={ex} d={ell(ex, -137, 16, 19)} fill="#FFFDF4" flat marker={false}><path d={ell(ex + look[0] * 5, -136 + look[1] * 7, 9, 10)} fill="#1E1A1A" /><path d={ell(ex + look[0] * 5 - 3, -140 + look[1] * 7, 3, 3)} fill="#FFF" /></Piece>)}
      <path d={ell(8, -114, 10, 6) + ell(78, -114, 10, 6)} fill="#FF7F6E" opacity={0.7} />
      <g transform="translate(42,0)">{mouthEl(mouth, -108, 0.7)}</g>
      {/* arms */}
      {crumb > 0.03 && !give && !point && <Line d="M-6,-92 L-34,-118 L-30,-140 M10,-92 L-8,-122 L4,-146" w={9} c={ANT2} />}
      {point && <><Line d="M-6,-92 L-34,-118 L-30,-140" w={9} c={ANT2} /><Line d={`M16,-86 L70,-84 L${110 + f * 5},-${150 + f * 6}`} w={10} c={ANT2} /></>}
      {clap && <Line d={f ? 'M4,-84 L50,-66 L66,-84 M18,-80 L60,-60 L68,-82' : 'M4,-84 L36,-58 L48,-90 M18,-80 L70,-54 L88,-82'} w={9} c={ANT2} />}
      {give && <Line d="M4,-84 L50,-66 L92,-80 M18,-80 L60,-58 L98,-72" w={9} c={ANT2} />}
      {!clap && !give && !point && crumb <= 0.03 && <Line d="M4,-84 L24,-58 L44,-52" w={9} c={ANT2} />}
    </g>
  );
};

// ---------------------------------------------------------------- the backyard: hut (left), banana plant, tree, anthill (right). Ground line FY
const FY = 960, HOLE = [950, 296], SILL = [1290, 588], TREE = 2130, PLANT_X = 1650, HILL = 2830, LAD_L = 770, LAD_R = 1130;
const HOLE_D = (g: number) => {
  const p = [[-88, -14], [-56, -52], [-14, -40], [30, -58], [82, -26], [66, 12], [90, 40], [28, 34], [-10, 56], [-46, 34], [-80, 30]];
  return `M${p.map(([x, y]) => `${(HOLE[0] + x * g).toFixed(0)},${(HOLE[1] + y * g).toFixed(0)}`).join(' L')} Z`;
};
const BigCloud: React.FC<{x: number; y: number; k: number; c: string; lite: string}> = ({x, y, k, c, lite}) => (
  <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
    <Piece d={CLOUD_D} fill={c}><path d="M-196,-18 C-190,-106 -112,-126 -72,-66 C-36,-150 72,-146 100,-66 C140,-106 196,-92 204,-34 C120,-74 -110,-70 -196,-18 Z" fill={lite} opacity={0.6} /></Piece>
  </g>
);
const CLOUD_D = 'M-222,96 C-330,104 -334,-28 -232,-42 C-244,-140 -118,-172 -72,-100 C-44,-190 92,-188 112,-100 C176,-158 280,-108 238,-34 C330,-22 318,104 226,96 Z';
const Backdrop: React.FC<{t: number; storm: number; sun: number}> = ({t, storm, sun}) => (
  <g>
    <rect x={-700} y={-900} width={4700} height={1900} fill="url(#sky)" />
    <rect x={-700} y={-900} width={4700} height={1900} fill="url(#stormsky)" opacity={storm} />
    <rect x={-700} y={-900} width={4700} height={1900} fill="url(#mkbg)" />
    <g transform={`translate(330,${(110 + (1 - sun) * 520).toFixed(0)}) rotate(${(t * 8).toFixed(1)})`} opacity={Math.min(1, sun * 1.5)}>
      {Array.from({length: 12}).map((_, i) => <g key={i} transform={`rotate(${i * 30})`}><Piece d="M-13,-108 L0,-154 L13,-108 Z" fill="#FFB81C" flat marker={false} /></g>)}
      <Piece d={ell(0, 0, 92, 92)} fill="#FFD21F" />
    </g>
  </g>
);
const Yard: React.FC<{plucked: number; stock: number; glow: number}> = ({plucked, stock, glow}) => (
  <g>
    <Piece d="M-700,760 Q-200,560 420,700 Q1100,540 1700,690 Q2300,540 2900,680 Q3300,600 3900,700 L3900,1000 L-700,1000 Z" fill="#7BE07A" />
    <Piece d={`M-700,730 ${Array.from({length: 46}).map((_, i) => `L${-700 + i * 100},${i % 2 ? 730 : 716} L${-656 + i * 100},${i % 2 ? 716 : 730}`).join(' ')} L3900,900 L-700,900 Z`} fill="#FFF0D6" flat>
      {Array.from({length: 46}).map((_, i) => <path key={i} d={`M${-650 + i * 100},736 L${-650 + i * 100},898`} stroke="#E0BE8A" strokeWidth={7} />)}
      <path d="M-700,790 L3900,790" stroke="#E0BE8A" strokeWidth={9} />
    </Piece>
    <Piece d={rect(-700, 868, 3900, 1700)} fill="#45CC5C"><path d={rect(-700, 868, 3900, 1700)} fill="url(#mkbg)" /></Piece>
    {Array.from({length: 26}).map((_, i) => { const x = -560 + i * 172 + random(`gx${i}`) * 80, y = 1010 + random(`gy${i}`) * 50; return <Piece key={i} d={`M${x},${y} l8,-34 l9,24 l12,-32 l6,42 Z`} fill="#2FAE48" flat marker={false} />; })}
    {/* the lump of jaggery on a leaf plate, where Cheema collects her crumbs */}
    <Piece d={ell(120, 968, 150, 24)} fill="#22B84F" flat /><Piece d="M30,960 L40,870 L90,836 L170,842 L212,880 L216,960 Z" fill="#D9861F"><path d="M40,870 L90,836 L170,842 L212,880 L140,892 Z" fill="#F2AE45" /></Piece>
    {/* banana plant with the big leaves */}
    <Piece d={`M${PLANT_X - 26},958 Q${PLANT_X - 14},800 ${PLANT_X - 18},690 L${PLANT_X + 18},690 Q${PLANT_X + 14},800 ${PLANT_X + 26},958 Z`} fill="#8FD14F" flat />
    {[-78, 74, -48, 46, -16, 18].map((a, i) => i < 2 && plucked > i ? null : <g key={a} transform={`translate(${PLANT_X},${i < 2 ? 760 : 705}) rotate(${a})`}><Leaf len={i < 2 ? 200 : 250} /></g>)}
    {/* tree */}
    <Piece d={`M${TREE - 46},960 Q${TREE - 24},760 ${TREE - 50},470 L${TREE + 50},470 Q${TREE + 26},760 ${TREE + 56},960 Z`} fill="#A86E30"><path d={`M${TREE - 10},920 Q${TREE + 4},760 ${TREE - 8},600`} stroke="#7A4A22" strokeWidth={6} fill="none" /></Piece>
    {[[-190, 400, 170, 130], [190, 400, 170, 130], [0, 300, 230, 170], [-90, 440, 150, 100], [110, 450, 150, 96]].map(([x, y, a, b], i) => <Piece key={i} d={ell(TREE + x, y, a, b)} fill={i % 2 ? '#2FBF50' : '#22A945'} />)}
    {[[-190, 370], [-60, 260], [110, 320], [230, 420], [0, 430]].map(([x, y], i) => <Piece key={i} d={ell(TREE + x, y, 17, 19)} fill="#FF4F3A" flat marker={false} />)}
    {/* anthill, cut open so the store room shows */}
    <Piece d={`M${HILL - 400},966 Q${HILL - 300},860 ${HILL - 230},700 Q${HILL - 170},560 ${HILL - 70},530 Q${HILL},480 ${HILL + 80},540 Q${HILL + 180},580 ${HILL + 240},720 Q${HILL + 310},870 ${HILL + 410},966 Z`} fill="#C97F45">
      {[[-250, 880], [-190, 740], [210, 730], [280, 880], [0, 590], [60, 620]].map(([x, y], i) => <path key={i} d={ell(HILL + x, y, 12, 7)} fill="#A5602C" />)}
    </Piece>
    <Piece d={ell(HILL, 810, 232, 138)} fill="#7A4420" flat /><path d={ell(HILL, 812, 214, 122)} fill={mix('#B8763C', '#FFC766', glow)} />
    <Piece d={`M${HILL - 200},862 Q${HILL},884 ${HILL + 200},862 Q${HILL + 120},934 ${HILL},934 Q${HILL - 120},934 ${HILL - 200},862 Z`} fill="#8F5426" flat marker={false} />
    {Array.from({length: stock}).map((_, i) => <g key={i} transform={`translate(${HILL + 50 + (i % 3) * 42 - (i > 2 ? -20 : 0) - (i > 4 ? -20 : 0)},${842 - (i > 4 ? 72 : i > 2 ? 36 : 0)})`}><Crumb k={0.34} i={i} /></g>)}
  </g>
);
const Hut: React.FC<{hole: boolean; skyC: string; sticks: number; leaves: number; drop: number[]; wet: number}> = ({hole, skyC, sticks, leaves, drop, wet}) => (
  <g>
    <Piece d={rect(520, 380, 1420, 962)} fill="#F6C77A">{Array.from({length: 8}).map((_, i) => <path key={i} d={`M${620 + i * 100},384 L${620 + i * 100},958`} stroke="#D9A050" strokeWidth={6} />)}</Piece>
    <Piece d={rect(1194, 448, 1386, 606)} fill="#8A5A36" flat><path d={rect(1210, 464, 1370, 592)} fill={skyC} /></Piece>
    <Piece d={rect(1176, 600, 1404, 622)} fill="#A86E30" flat />
    <g transform="translate(640,560) rotate(-5)"><Piece d={rect(-62, -52, 62, 48)} fill="#FFFFFF" flat><path d={ell(-24, -14, 15, 15)} fill="#FFD21F" /><path d="M-50,38 L-10,0 L14,22 L30,8 L52,38 Z" fill="#22B84F" /></Piece></g>
    <Piece d="M520,900 L1420,900 L1470,985 L470,985 Z" fill="#D98A45">{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${620 + i * 116},902 L${600 + i * 124},983`} stroke="#B56C2C" strokeWidth={5} />)}</Piece>
    {wet > 0 && <Piece d={ell(955, 946, 190 * wet, 26 * wet)} fill="#6CC6F5" flat marker={false}><path d={ell(930, 942, 90 * wet, 9 * wet)} fill="#C5EBFF" /></Piece>}
    {[496, 1412].map((x) => <Piece key={x} d={rect(x, 370, x + 34, 972)} fill="#A86E30" />)}
    <Piece d="M420,412 L600,176 L1330,176 L1510,412 Q1240,398 960,408 Q680,398 420,412 Z" fill="#FF8A2A">
      {[0, 1, 2].map((r) => <path key={r} d={`M${566 - r * 54},${238 + r * 62} L${1364 + r * 54},${238 + r * 62}`} stroke="#D9621A" strokeWidth={7} />)}
      {Array.from({length: 13}).map((_, i) => <path key={`v${i}`} d={`M${630 + i * 56},184 L${520 + i * 74},396`} stroke="#E8731F" strokeWidth={5} />)}
    </Piece>
    <Piece d="M584,196 L596,158 L1334,158 L1346,196 Z" fill="#F2413A" flat />
    {hole && <><Piece d={HOLE_D(1.16)} fill="#7A3A12" flat marker={false} /><path d={HOLE_D(0.92)} fill={skyC} /></>}
    {[-46, 2, 46].map((dy, i) => sticks > i && <g key={dy} transform={`translate(${HOLE[0]},${HOLE[1] + dy - drop[0] * 30}) rotate(${[-4, 3, -2][i]})`}><Piece d={rect(-128, -9, 128, 9)} fill="#8A5A36" flat /><path d="M-96,-12 l10,24 M96,-12 l-10,24" stroke="#FFF0D6" strokeWidth={6} /></g>)}
    {[[-96, 62], [104, -58], [-70, 92]].map(([dx, rot], i) => leaves > i && <g key={i} transform={`translate(${HOLE[0] + dx * 1.3},${HOLE[1] + [44, 40, -6][i]}) rotate(${rot})`}><Leaf len={270} /></g>)}
  </g>
);
const Ladder: React.FC<{x: number; u: number}> = ({x, u}) => u <= 0 ? null : (
  <g transform={`translate(0,${((1 - u) * 700).toFixed(0)})`}>
    {[-44, 44].map((d) => <Piece key={d} d={rect(x + d - 9, 360, x + d + 9, 990)} fill="#C98240" flat />)}
    {Array.from({length: 8}).map((_, i) => <Piece key={i} d={rect(x - 44, 408 + i * 76, x + 44, 422 + i * 76)} fill="#A86E30" flat marker={false} />)}
  </g>
);

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const mk = (i: number, f: number[]) => (L[i].marks ?? f.map((x) => x * L[i].dur)).map((x) => L[i].a + x);
  const CUT = L[1].a + (L[1].cutAt ?? 0.75);               // rewind, in the pause after "ఎందుకు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const ANT0 = CUT + 0.7, ANT1 = L[2].a, POINT = L[2].a + 0.55;
  const RUN1 = L[3].a + 0.55, TREE1 = L[4].a + 0.1;        // off to play; Raju follows to the tree
  const SNACK = L[4].a + 0.9;
  const GROW = L[5].a + L[5].dur * 0.55;                   // the cloud gets big
  const HOME0 = L[5].e - 0.55, HOME1 = L[6].a + 0.45;      // full of snacks, back to the hut
  const LIE = L[6].e - 0.75;
  const DARK = L[7].a + 0.15;
  const [THUN, RAIN0] = mk(7, [0.72, 0.87]);
  const WAKE = THUN + 0.25;
  const [BACK] = mk(9, [0.52]);                            // from the dry anthill back to the wet boys
  const CROW_IN = L[10].a - 0.9, PERCH = L[10].a - 0.05;
  const RAIN1 = L[10].e + 0.1;                             // the rain stops
  const [GO, LEAF] = mk(11, [0.36, 0.78]);
  const RET = L[11].e + 0.05, CLIMB = RET + 0.75, UP = CLIMB + 0.5;
  const PUT = L[12].a + 0.35;                              // the snack packet goes down
  const [STICK] = mk(12, [0.7]);
  const [LAY, DONE] = mk(13, [0.3, 0.62]);
  const DOWN = L[13].e - 0.1;
  const [SHARE] = mk(14, [0.55]);
  const TITLE = L[16].a + 0.3, CARD = L[17].a - 0.3, TAP = L[17].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, ANT0, ANT1, POINT, RUN1, TREE1, SNACK, GROW, HOME0, HOME1, LIE, DARK, THUN, RAIN0, WAKE, BACK, CROW_IN, PERCH, RAIN1, GO, LEAF, RET, CLIMB, UP, PUT, STICK, LAY, DONE, DOWN, SHARE, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const DoLater: React.FC<DoLaterProps> = ({lines, audio, title = 'తర్వాత చేద్దాం!'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const T = actionTimes(L);
  const {CUT, HOLD0, HOLD1, TR0, TR1, ANT0, ANT1, POINT, RUN1, TREE1, SNACK, GROW, HOME0, HOME1, LIE, DARK, THUN, RAIN0, WAKE, BACK, CROW_IN, PERCH, RAIN1, GO, LEAF, RET, CLIMB, UP, PUT, STICK, LAY, DONE, DOWN, SHARE, TITLE, CARD, TAP, END} = T;
  const F = CUT; // clouds closed: the story stops here for the channel name
  const t = storyTime(tReal, F);
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };
  const jitO = (id: string, a = 1.2) => `translate(${((random(`${id}x${step}`) - 0.5) * a).toFixed(2)},${((random(`${id}y${step}`) - 0.5) * a).toFixed(2)}) rotate(${((random(`${id}r${step}`) - 0.5) * a).toFixed(2)})`;
  const talking = (who: Who) => L.some((s) => s.who === who && t >= s.a && t < s.e - 0.05);
  const flap = Math.floor(step / 2) % 2 === 0;
  const say = (who: Who, rest: Mouth, loud: Mouth = 'open'): Mouth => (talking(who) ? (flap ? loud : 'o') : rest);
  const kickOf = (amp: number) => (step % 2 ? amp : -amp);
  const sw = Math.sin(step * 0.55), blink = step % 40 < 2;
  const hook = t < CUT;
  const KS = 0.74;

  // ---- weather
  const storm = hook ? 1 : kf(t, [[GROW, 0], [GROW + 0.8, 0.18], [DARK, 0.18], [DARK + 1.3, 1], [RAIN1 - 0.2, 1], [RAIN1 + 1.1, 0]]);
  const rain = hook ? 1 : kf(t, [[RAIN0, 0], [RAIN0 + 0.25, 1], [RAIN1 - 0.25, 1], [RAIN1 + 0.3, 0]]);
  const sun = hook ? 0 : kf(t, [[GROW, 1], [DARK, 0.9], [DARK + 1.1, 0], [RAIN1 + 0.2, 0], [RAIN1 + 1.3, 1]]);
  const wet = hook ? 1 : kf(t, [[RAIN0 + 0.2, 0], [RAIN0 + 1.4, 1], [L[11].a, 1], [CLIMB, 0]]);
  const flash = hook ? 0 : Math.max(0, kf(t, [[THUN - 0.01, 0], [THUN, 0.75], [THUN + 0.2, 0.1], [THUN + 0.24, 0.5], [THUN + 0.6, 0]]));
  const skyC = mix('#8FD8FF', '#5B6B92', storm);
  const ck = hook ? 2.3 : kf(t, [[HOLD1, 0.34], [GROW, 0.42], [GROW + 0.55, 0.95], [DARK, 1], [DARK + 1.4, 2.3], [RAIN1, 2.3], [RAIN1 + 1.2, 0.5]]);
  const cpos = hook ? [960, 10] : [kf(t, [[HOLD1, 1560], [GROW, 1500], [GROW + 0.55, 1420], [DARK, 1380], [DARK + 1.4, 960], [RAIN1, 960], [RAIN1 + 1.2, 1500]]), kf(t, [[GROW, 60], [GROW + 0.55, 40], [DARK + 1.4, 10], [RAIN1, 10], [RAIN1 + 1.2, 30]]) + Math.sin(t * 1.6) * 5];
  const pulse = !hook && t >= GROW && t < GROW + 0.7 ? Math.sin(((t - GROW) / 0.7) * Math.PI * 2.5) * 0.08 : 0;
  const cDark = hook ? 1 : kf(t, [[GROW, 0], [GROW + 0.5, 0.35], [DARK, 0.35], [DARK + 1.2, 1], [RAIN1, 1], [RAIN1 + 1, 0]]);

  // ---- the boys: positions (feet)
  const LYC = 935, LYR = 1005, SITC = 730, SITR = 1130;
  const lying = !hook && t >= LIE && t < WAKE;
  const lieU = hook ? 0 : t < WAKE ? ip(t, LIE, LIE + 0.35, 0, 1) : ip(t, WAKE, WAKE + 0.22, 1, 0);
  const cx = hook ? SITC : kf(t, [[RUN1, 1010], [TREE1, 1900], [HOME0, 1900], [HOME1, 790], [LIE, 790], [LIE + 0.35, LYC], [WAKE, LYC], [WAKE + 0.4, SITC], [GO, SITC], [LEAF - 0.1, 1510], [RET, 1510], [CLIMB, LAD_L], [DOWN, LAD_L], [DOWN + 0.4, 800]]);
  const rx = hook ? SITR : kf(t, [[RUN1 + 0.2, 1250], [TREE1 + 0.15, 2210], [HOME0 + 0.05, 2210], [HOME1 + 0.1, 1120], [LIE, 1120], [LIE + 0.35, LYR], [WAKE, LYR], [WAKE + 0.45, SITR], [GO + 0.1, SITR], [LEAF - 0.05, 1810], [RET, 1810], [CLIMB + 0.05, LAD_R], [DOWN, LAD_R], [DOWN + 0.4, 1050]]);
  const climb = hook ? 0 : kf(t, [[CLIMB, 0], [UP, 300], [DOWN, 300], [DOWN + 0.35, 0]]);
  const moving = (a: number, b: number) => !hook && t >= a && t < b;
  const cWalk = moving(RUN1, TREE1) || moving(HOME0, HOME1) || moving(GO, LEAF - 0.1) || moving(RET, UP);
  const rWalk = moving(RUN1 + 0.2, TREE1 + 0.15) || moving(HOME0 + 0.05, HOME1 + 0.1) || moving(GO + 0.1, LEAF - 0.05) || moving(RET, UP);
  const joy = moving(DONE, DOWN) || moving(L[15].e - 0.7, TITLE);
  const bob = (w: boolean, o = 0) => (w ? Math.abs(Math.sin(t * 13 + o)) * 12 : 0);
  const alone = hook ? 0 : kf(t, [[BACK - 0.1, 0], [BACK, 1], [RAIN1 + 0.1, 1], [RAIN1 + 0.4, 0]]);   // they sit, wet and alone
  const cSit = alone > 0.5, rSit = cSit || moving(TREE1 + 0.2, HOME0);
  const shiver = hook || (rain > 0.5 && t > BACK) ? (step % 2 ? 3 : -3) : 0;
  const cy = FY - climb - bob(cWalk) - (joy ? Math.abs(Math.sin(t * 9)) * 14 : 0) - lieU * 62;
  const ry = FY - climb - bob(rWalk, 1) - (joy ? Math.abs(Math.sin(t * 9 + 1)) * 14 : 0) - lieU * 62;

  let C: KidLook = {}, R: KidLook = {};
  const wetDrops = rain > 0.5 ? ((t * 1.4) % 1) * 3 + 0.01 : 0;
  if (hook) {
    C = {front: true, raiseL: -46, raiseR: -46, mouth: flap ? 'strain' : 'worried', brows: 'worried', look: [0.6, -0.7], sweat: wetDrops, tilt: 4};
    R = {front: true, raiseL: -46, raiseR: -46, mouth: flap ? 'worried' : 'strain', brows: 'worried', look: [-0.6, -0.7], sweat: wetDrops, tilt: -4};
  } else if (t < RUN1) {
    const up = t >= POINT + 0.3 && t < L[3].a - 0.05;
    C = {mouth: say('chintu', t < L[2].a + 1 ? 'smile' : 'o'), look: up ? [0.8, -1] : [t < L[3].a ? -1 : 1, 0.2], brows: up ? 'up' : 'normal', raiseR: talking('chintu') ? 78 : 14, raiseL: talking('chintu') ? 40 : 10, tilt: talking('chintu') ? 5 : 0};
    R = {mouth: 'smile', look: up ? [0.7, -1] : [-1, 0.2], droopy: true, raiseL: t < L[2].a ? 30 : 20, tilt: 5};
  } else if (t < HOME0) {
    C = {mouth: 'grin', happyEyes: blink || t < TREE1, raiseL: cWalk ? 60 : 50 + sw * 18, raiseR: cWalk ? 60 : 50 - sw * 18, look: [0.6, t > GROW ? -0.4 : 0.5], kick: 0};
    R = {mouth: say('raju', t > SNACK + 0.5 ? (flap ? 'smile' : 'grin') : 'smile'), droopy: true, look: [-0.6, 0.3], tilt: talking('raju') ? 5 : -3, raiseL: 34, raiseR: t > SNACK && flap ? 146 : 40, armLen: 125};
  } else if (t < LIE) {
    C = {mouth: say('chintu', t >= L[6].a - 0.2 ? 'o' : 'smile'), happyEyes: t >= L[6].a + 0.2 && t < L[6].a + 1.1, raiseL: t >= HOME1 ? 148 : 40, raiseR: t >= HOME1 ? 132 : 40, look: [0.4, 0.4], tilt: -7};
    R = {mouth: t >= HOME1 ? 'o' : 'smile', droopy: true, raiseL: 24, raiseR: t >= HOME1 ? 140 : 30, look: [-0.4, 0.4], tilt: 6};
  } else if (t < WAKE) {
    C = {mouth: flap && step % 12 < 6 ? 'o' : 'smile', happyEyes: true, raiseL: 14, raiseR: 14};
    R = {mouth: 'smile', happyEyes: true, raiseL: 14, raiseR: 14};
  } else if (t < BACK) {
    C = {mouth: say('chintu', 'worried'), brows: 'worried', look: [0.8, t < L[8].a + 1.3 ? -1 : 0.9], raiseR: 128 + sw * 14, raiseL: 128 - sw * 14, tilt: sw * 4, sweat: rain > 0.5 ? wetDrops : 0};
    R = {mouth: flap ? 'open' : 'o', brows: 'worried', look: [-0.8, t < L[8].a + 1.3 ? -1 : 0.9], raiseL: 60 + sw * 14, raiseR: 120 - sw * 14, sweat: wetDrops, tilt: -sw * 4};
  } else if (cSit) {
    const cr = t >= PERCH;
    const ok = t >= L[10].a + 1.5;
    C = {sit: true, crouch: 104, raiseL: -14, raiseR: -14, mouth: ok ? 'smile' : 'frown', brows: ok ? 'normal' : cr ? 'up' : 'worried', look: cr ? [1, -0.4] : [0.5, 0.8], tilt: cr ? 4 : 7, sweat: wetDrops};
    R = {sit: true, crouch: 104, raiseL: -14, raiseR: -14, mouth: ok ? 'smile' : cr ? 'o' : 'frown', brows: ok ? 'normal' : 'worried', look: cr ? [1, -0.8] : [-0.4, 0.8], tilt: cr ? 6 : -6, sweat: wetDrops};
  } else if (t < RET) {
    C = {mouth: say('chintu', 'grin'), brows: 'up', look: t < GO ? [t > L[11].a + 0.8 ? 1 : 0.5, t < L[11].a + 0.8 ? -0.8 : 0] : [1, 0], raiseR: t < GO ? 96 : t > LEAF - 0.3 ? 100 : 60, raiseL: t < GO ? 20 : 50};
    R = {mouth: 'smile', brows: 'up', look: [-1, 0], raiseL: t > LEAF - 0.3 ? 70 : 34, raiseR: 40};
  } else if (t < DOWN) {
    C = {mouth: say('chintu', joy ? 'grin' : 'smile'), look: [1, t < LAY ? 0 : -0.3], raiseR: t < UP ? 90 : t > DONE ? 150 + sw * 12 : t > LAY - 0.35 ? 132 + (flap ? 8 : 0) : 100, raiseL: t > DONE ? 150 - sw * 12 : 30, armLen: t > LAY - 0.35 && t < DONE ? 180 : 135, happyEyes: t > DONE + 0.3};
    R = {mouth: say('raju', joy ? 'grin' : 'smile'), look: [-1, t < STICK - 0.4 ? 0 : -0.3], raiseL: t < UP ? 80 : t > DONE ? 150 + sw * 12 : t > STICK - 0.4 && t < STICK + 0.6 ? 132 + (flap ? 9 : 0) : 90, raiseR: t > DONE ? 150 : 24, armLen: t > STICK - 0.4 && t < STICK + 0.6 ? 180 : 130, happyEyes: t > DONE + 0.3};
  } else {
    const got = t >= SHARE + 0.45, bye = t >= CARD;
    C = {mouth: say('chintu', got ? 'grin' : 'smile'), look: [1, 0.2], raiseR: got ? 64 : 24, raiseL: bye ? 145 + sw * 22 : t > L[15].e - 0.7 ? 130 + sw * 10 : 16, happyEyes: (t > L[15].e - 0.7 && !blink) || (got && t < L[15].a), tilt: talking('chintu') ? 4 : 0};
    R = {mouth: got ? (flap && t < L[15].a ? 'smile' : 'grin') : 'smile', look: [1, 0.2], raiseR: got ? 64 : 24, raiseL: t > L[15].e - 0.7 ? 130 - sw * 10 : 16, happyEyes: got && !blink, tilt: -3};
  }
  const hand = (x: number, y: number, l: KidLook, side: -1 | 1): number[] => {
    const a = ((side < 0 ? l.raiseL ?? 8 : l.raiseR ?? 8) * Math.PI) / 180, n = l.armLen ?? 125;
    return [x + KS * side * (70 + n * Math.sin(a)), y + KS * (-285 + (l.crouch ?? 0) + n * Math.cos(a))];
  };
  const kid = (id: string, s: KidStyle, x: number, y: number, l: KidLook, w: boolean, rot: number, who: Who) => (
    <g transform={`translate(${(x + shiver * (id === 'c' ? 1 : -1)).toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${KS}) ${jitO(id)}`}>
      <Kid s={s} {...l} kick={w ? kickOf(15) : 0} tilt={(l.tilt ?? 0) + (talking(who) ? (flap ? 3 : -3) : 0)} />
    </g>
  );
  const chintuEl = kid('c', CHINTU, cx, cy, C, cWalk, -90 * lieU, 'chintu');
  const rajuEl = kid('r', RAJU, rx, ry, R, rWalk, 90 * lieU, 'raju');

  // ---- snack packet
  const rh = hand(rx, ry, R, -1);
  let sn: number[] | null = [rh[0], rh[1] - 8], snr = 8;
  if (hook) { sn = [1450, 950]; snr = 78; }
  else if (t >= LIE && t < GO) { sn = [1450, 950]; snr = 78; }
  else if (t >= GO && t < PUT) sn = null;   // left on the hut floor, see below
  if (!hook && t >= GO) { sn = [1450, 950]; snr = 78; }
  const snackHop = !hook && t >= PUT && t < PUT + 0.4 ? Math.sin(((t - PUT) / 0.4) * Math.PI) * 30 : 0;

  // ---- ball and toys
  const BALL0 = [960, 924], TOY = [[845, 966], [1040, 966]];
  let ball = BALL0, br = 0;
  if (!hook && t >= L[3].a && t < HOME1) {
    const h = hand(cx, cy, C, 1);
    if (t < TREE1) { ball = [h[0] + 26, h[1]]; br = t * 200; }
    else if (t < HOME0) { const u = ((t - TREE1) * 1.5) % 1; ball = [2035, 924 - Math.sin(u * Math.PI) * 300]; br = t * 260; }
    else { ball = [h[0] + 22, h[1]]; br = 0; }
    if (t < L[3].a + 0.3) { const u = ip(t, L[3].a, L[3].a + 0.3, 0, 1); ball = [BALL0[0] + (ball[0] - BALL0[0]) * u, BALL0[1] + (ball[1] - BALL0[1]) * u]; }
  }
  const soak = rain > 0.3 && wet > 0.3;

  // ---- Cheema
  let ax = 0, ay = FY + 44, A: Omit<AntLook, 'step'> | null = null, af = 1, ak = 0.86;
  const blinkA = step % 46 < 2;
  if (!hook && t < L[3].a) { ax = kf(t, [[ANT0, 180], [ANT1, 640]]); A = {crumb: 1, walk: t < ANT1, point: t >= POINT && t < L[2].e, mouth: say('cheema', 'smile'), look: t >= POINT && t < POINT + 1.1 ? [1, -1] : [1, -0.4]}; }
  else if (!hook && t < DARK + 1.5) {
    // keeps on carrying: she walks past the tree and on to her anthill
    ax = kf(t, [[L[3].a + 0.1, 640], [L[5].a - 0.1, 1700], [L[5].e, 2330], [HOME1 + 1, 2700]]);
    A = {crumb: 1, walk: true, mouth: 'smile', look: [1, 0]};
    ay = FY + 44 - Math.abs(Math.sin(t * 14)) * 7;
  } else if (!hook && t < RAIN1 + 1) { ax = HILL - 88; ay = 896; ak = 0.74; A = {sleep: true, mouth: 'smile'}; }
  else if (!hook) { ax = kf(t, [[RAIN1 + 1, 2300], [DOWN - 0.6, 1900], [L[14].a + 0.1, 1290]]); af = -1; const shared = t >= SHARE; A = {crumb: shared ? 0 : 1, walk: t < L[14].a + 0.1, clap: !shared && t >= L[14].a + 0.1 && t < SHARE - 0.35 || (t > L[15].e - 0.7), give: t >= SHARE && t < SHARE + 0.6, mouth: say('cheema', 'grin'), happy: (t > SHARE + 0.5 && !blinkA), look: [1, -0.4]}; }
  const antEl = A && (
    <g transform={`translate(${ax.toFixed(1)},${ay.toFixed(1)}) scale(${af * ak},${ak}) ${jitO('ant')}`}><Cheema {...A} step={step} /></g>
  );
  const pieces = !hook && t >= SHARE && [[C, cx, cy, 1], [R, rx, ry, 1]].map(([l, x, y], i) => {
    const h = hand(x as number, y as number, l as KidLook, 1), u = ip(t, SHARE + i * 0.06, SHARE + 0.42 + i * 0.06, 0, 1);
    const p = quad(u, [1215, 890], [(1215 + h[0]) / 2, 620], [h[0], h[1] - 16]);
    return <g key={i} transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`}><Crumb k={0.42} i={i + 1} /></g>;
  });

  // ---- Kaaki
  let crow: number[] | null = null, wingFast = false;
  const RIDGE = [1210, 116];
  if (!hook && t >= CROW_IN) {
    if (t < PERCH) { crow = quad(ease((t - CROW_IN) / (PERCH - CROW_IN)), [1800, 250], [1500, 620], SILL); wingFast = true; }
    else if (t < RAIN1 + 0.4) crow = SILL;
    else if (t < RAIN1 + 1.4) { crow = quad(ease((t - RAIN1 - 0.4) / 1), SILL, [1640, 420], RIDGE); wingFast = true; }
    else crow = RIDGE;
  }

  // ---- camera
  const cam = hook
    ? {x: 950, y: kf(t, [[0, 600], [CUT, 590]]), z: kf(t, [[0, 1.2], [CUT, 1.34]])}
    : {
      x: kf(t, [[CUT, 1010], [L[2].a, 960], [RUN1, 1000], [TREE1 + 0.1, 1960], [GROW - 0.5, 1980], [GROW + 0.4, 1720], [HOME0, 1720], [HOME1 + 0.1, 985], [L[9].a - 0.05, 960], [L[9].a + 0.4, HILL - 20], [BACK - 0.3, HILL - 10], [BACK + 0.15, 940], [PERCH, 1000], [GO, 1000], [LEAF - 0.1, 1560], [RET, 1540], [CLIMB, 960], [DOWN, 955], [L[14].a + 0.1, 1070], [L[15].e - 0.2, 1060], [TITLE, 1010], [CARD - 0.4, 1010], [CARD + 0.4, 1030]]),
      y: kf(t, [[CUT, 480], [L[2].a, 530], [POINT, 520], [L[3].a, 560], [TREE1 + 0.1, 600], [GROW - 0.5, 600], [GROW + 0.4, 430], [HOME0, 430], [HOME1 + 0.1, 640], [LIE + 0.3, 680], [DARK, 680], [DARK + 0.9, 350], [THUN + 0.1, 380], [L[8].a, 600], [L[9].a - 0.05, 640], [L[9].a + 0.4, 740], [BACK - 0.3, 750], [BACK + 0.15, 700], [PERCH, 670], [RAIN1, 660], [RAIN1 + 0.7, 520], [LEAF, 600], [RET, 600], [CLIMB, 520], [UP, 450], [DOWN, 440], [L[14].a + 0.1, 660], [L[15].e - 0.2, 650], [TITLE, 470], [CARD - 0.4, 470], [CARD + 0.4, 740]]),
      z: kf(t, [[CUT, 0.98], [L[2].a, 1.08], [L[3].a, 1.12], [TREE1 + 0.1, 1.24], [GROW - 0.5, 1.2], [GROW + 0.4, 0.9], [HOME0, 0.9], [HOME1 + 0.1, 1.28], [LIE + 0.4, 1.4], [DARK, 1.42], [DARK + 0.9, 0.9], [THUN + 0.1, 0.92], [L[8].a, 1.28], [L[9].a - 0.05, 1.4], [L[9].a + 0.4, 1.4], [BACK - 0.3, 1.48], [BACK + 0.15, 1.45], [CROW_IN, 1.5], [PERCH, 1.36], [RAIN1, 1.36], [RAIN1 + 0.7, 1.02], [LEAF, 1.2], [RET, 1.18], [CLIMB, 1.12], [UP, 1.36], [DOWN, 1.4], [L[14].a + 0.1, 1.34], [L[15].e - 0.2, 1.4], [TITLE, 0.96], [CARD - 0.4, 0.96], [CARD + 0.4, 1.14]]),
    };
  const shake = !hook && t >= THUN && t < THUN + 0.45 ? (step % 2 ? 14 : -14) * ip(t, THUN, THUN + 0.45, 1, 0, (x) => x) : 0;
  const camT = `translate(960,${(540 + shake).toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  // ---- rain: behind the hut everywhere, in front of everything except the hut
  const drops = (n: number, id: string, front: boolean) => rain > 0.02 && Array.from({length: Math.round(n * rain)}).map((_, i) => {
    const x = cam.x + (random(`${id}x${i}`) - 0.5) * 2300, u = (t * (1.5 + random(`${id}s${i}`) * 0.5) + random(`${id}p${i}`)) % 1, y = -160 + u * 1230;
    if (front && x > 440 && x < 1500) return null;
    return <path key={`${id}${i}`} d={`M${x.toFixed(0)},${y.toFixed(0)} l-9,46`} stroke={front ? '#D5F0FF' : '#A9D8F5'} strokeWidth={front ? 7 : 5} strokeLinecap="round" opacity={0.85} />;
  });
  const holeOpen = hook || t < LAY + 0.35;
  const stream = rain > 0.05 && Array.from({length: 24}).map((_, i) => {
    const u = (t * 1.7 + i / 24) % 1, x = 884 + random(`st${i}`) * 132, y = 404 + u * 530;
    return <Piece key={i} d={`M${x.toFixed(0)},${y.toFixed(0)} q-17,36 0,54 q17,-18 0,-54 Z`} fill={i % 3 ? '#3FA9EE' : '#D9F3FF'} flat marker={false} opacity={rain} />;
  });
  const plucked = hook ? 0 : t >= LEAF + 0.12 ? 2 : t >= LEAF - 0.15 ? 1 : 0;
  const ladder = hook ? 0 : Math.min(ip(t, RET + 0.1, RET + 0.6, 0, 1), ip(t, DOWN + 0.35, DOWN + 0.8, 1, 0));
  const ch = hand(cx, cy, C, -1);
  const hearts = (x: number, y: number, t0: number, d: number) => t >= t0 && t < t0 + d && [0, 1, 2, 3].map((i) => {
    const u = ((t - t0) * 0.6 + i / 4) % 1;
    return <g key={i} transform={`translate(${x + (i - 1.5) * 70},${(y - u * 130).toFixed(1)})`}><Piece d="M0,0 C-20,-24 -44,0 0,30 C44,0 20,-24 0,0 Z" fill="#FF4F6D" flat marker={false} opacity={u < 0.8 ? 1 : (1 - u) * 5} /></g>;
  });
  const zzz = (x: number, y: number) => [0, 1, 2].map((i) => {
    const u = (t * 0.55 + i / 3) % 1, k = 0.5 + u * 0.8;
    return <g key={`z${x}${i}`} transform={`translate(${(x + u * 60).toFixed(1)},${(y - u * 120).toFixed(1)}) scale(${k.toFixed(2)})`} opacity={u < 0.75 ? 1 : (1 - u) * 4}><Line d="M-16,-18 L16,-18 L-16,18 L16,18" w={10} c="#FFFFFF" /></g>;
  });

  const world = (
    <g transform={camT}>
      <Backdrop t={t} storm={storm} sun={sun} />
      {[[-150, 60, 0.7], [2050, 0, 0.8], [2700, 90, 0.7]].map(([x, y, k], i) => <Cloud key={i} x={x + t * (3 + i)} y={y} k={k} c={mix('#FFFFFF', '#66749A', storm)} />)}
      {storm > 0.4 && [[-60, 40, 1.7], [1950, 20, 1.8], [2800, 40, 1.9]].map(([x, y, k], i) => <BigCloud key={`b${i}`} x={x} y={y - (1 - Math.min(1, (storm - 0.4) / 0.5)) * 700} k={k} c={['#4A5680', '#424D74', '#4A5680'][i]} lite="#6B79A6" />)}
      <BigCloud x={cpos[0]} y={cpos[1]} k={ck * (1 + pulse)} c={mix('#FFFFFF', '#38426A', cDark)} lite={mix('#FFFFFF', '#5B6896', cDark)} />
      {!hook && t >= THUN && t < THUN + 0.45 && <Piece d="M330,150 l-60,150 l50,0 l-66,190 l170,-230 l-58,0 l58,-110 Z" fill="#FFE21F" />}
      <g>{drops(70, 'rb', false)}</g>
      <Yard plucked={plucked} stock={hook ? 5 : t < L[5].e ? 3 : 6} glow={storm} />
      <Hut hole={holeOpen || leavesOn(t, LAY) < 2} skyC={skyC} sticks={hook ? 0 : t >= STICK + 0.36 ? 3 : t >= STICK + 0.18 ? 2 : t >= STICK ? 1 : 0} leaves={hook ? 0 : leavesOn(t, LAY)} drop={[0]} wet={wet} />
      {crow && <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(0.78) ${jitO('crow', 2)}`}>
        <Crow wing={wingFast || (t >= PERCH && t < PERCH + 0.35) ? (step % 2 ? -40 : 30) : talking('kaaki') ? (flap ? -26 : 4) : t >= TITLE ? (flap ? -45 : -15) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} />
      </g>}
      <Burst t={hook ? -1 : t} t0={PERCH} x={SILL[0]} y={SILL[1] - 20} c={['#8FD8FF', '#C5EBFF']} n={9} size={0.7} />
      <Ladder x={LAD_L} u={ladder} /><Ladder x={LAD_R} u={ladder} />
      {A?.sleep && <>{antEl}{zzz(HILL - 10, 770)}</>}
      {(lying || (t >= LIE - 0.2 && !hook && t < WAKE + 0.3)) && <><Piece d={ell(745, 966, 230, 22)} fill="#2FA8F0" flat /><Piece d={ell(1195, 966, 230, 22)} fill="#FF6FA8" flat /></>}
      {rajuEl}{chintuEl}
      {lying && t > LIE + 0.5 && t < THUN && <>{zzz(620, 790)}{zzz(1330, 790)}</>}
      {sn && <g transform={`translate(${sn[0].toFixed(1)},${(sn[1] - snackHop).toFixed(1)}) rotate(${snr}) scale(0.95) ${jitO('sn', 0.8)}`}><Snack /></g>}
      {!hook && t >= LEAF && t < UP + 0.5 && <g transform={`translate(${rh[0].toFixed(1)},${rh[1].toFixed(1)}) rotate(-8)`}>{[-12, 0, 12].map((d) => <Piece key={d} d={rect(-72, d - 7, 72, d + 7)} fill="#8A5A36" flat />)}</g>}
      {!hook && t >= UP + 0.5 && t < STICK && <g transform={`translate(${rh[0].toFixed(1)},${rh[1].toFixed(1)}) rotate(-6)`}>{[-12, 0, 12].map((d) => <Piece key={d} d={rect(-72, d - 7, 72, d + 7)} fill="#8A5A36" flat />)}</g>}
      {!hook && t >= LEAF - 0.1 && t < LAY && <g transform={`translate(${ch[0].toFixed(1)},${(ch[1] + 20).toFixed(1)})`}>{[-28, -66].map((r) => <g key={r} transform={`rotate(${r + (cWalk ? sw * 6 : 0)})`}><Leaf len={200} /></g>)}</g>}
      {/* toys on the hut floor, right under the hole */}
      <g transform={`translate(${TOY[0][0]},${TOY[0][1]}) ${jitO('car', 0.8)}`}><ToyCar roll={0} /></g>
      <g transform={`translate(${TOY[1][0]},${TOY[1][1]}) scale(0.9) ${jitO('cr', 0.8)}`}><Crayons /></g>
      <g transform={`translate(${ball[0].toFixed(1)},${ball[1].toFixed(1)}) ${jitO('ball', 0.8)}`}><Ball rot={br} /></g>
      {stream}
      {soak && [870, 955, 1040].map((x, i) => { const u = (t * 2.2 + i / 3) % 1; return <g key={x} opacity={1 - u}>{[-1, 0, 1].map((d) => <Piece key={d} d={ell(x + d * 34 * u, 890 - (d ? 24 : 40) * u, 7, 9)} fill="#C5EBFF" flat marker={false} />)}</g>; })}
      {!A?.sleep && antEl}
      {pieces}
      <Burst t={hook ? -1 : t} t0={GROW + 0.1} x={cpos[0]} y={cpos[1]} c={['#FFFFFF', '#BFD0EA']} n={10} size={1.5} />
      <Burst t={hook ? -1 : t} t0={STICK + 0.36} x={HOLE[0]} y={HOLE[1]} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} />
      <Burst t={hook ? -1 : t} t0={DONE} x={HOLE[0]} y={HOLE[1]} c={['#FFFFFF', '#FFD21F', '#FF7FB0', '#8FD8FF']} n={14} size={1.8} />
      {hearts(1090, 520, SHARE + 0.4, 2.2)}
      <g>{drops(46, 'rf', true)}</g>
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

  const lonely = hook ? 0 : alone * (t < RAIN1 ? 1 : 0) * kf(t, [[BACK, 0], [BACK + 0.4, 1], [L[10].a, 1], [L[10].a + 1.2, 0.4]]);
  return (
    <AbsoluteFill style={{backgroundColor: '#BDEEFF'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <defs><linearGradient id="stormsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3E4A78" /><stop offset="1" stopColor="#9FB2D6" /></linearGradient></defs>
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>{world}</g>
        {storm > 0 && <rect width={W} height={H} fill="#24345E" opacity={0.17 * storm + 0.13 * lonely} />}
        {flash > 0 && <rect width={W} height={H} fill="#FFFBE0" opacity={flash} />}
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
const leavesOn = (t: number, LAY: number) => (t >= LAY + 0.7 ? 3 : t >= LAY + 0.35 ? 2 : t >= LAY ? 1 : 0);
