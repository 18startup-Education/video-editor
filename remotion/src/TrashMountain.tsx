// "చింటూ చెత్తకొండ" (Chintu's Trash Mountain) - daily story 2026-12-23, paper cut-out style of Bujji.tsx / Chintu.tsx / LieBalloon.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-23/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'bujji' | 'kaaki';
export type TrashLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type TrashProps = {
  lines: TrashLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: TrashLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const trashDuration = (p: TrashProps) => {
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

// ---------------------------------------------------------------- Bujji the puppy: feet at (0,0), faces LEFT, head near (-100,-150)
const PBROWN = '#B8743A', PEAR = '#7A4A22', PSNOUT = '#F0C890';
type PupLook = {wag?: number; ears?: 'up' | 'down'; mouth?: 'smile' | 'open' | 'sad' | 'chew'; happyEyes?: boolean; look?: [number, number]; legs?: number; tilt?: number; sit?: boolean; paw?: number; bandage?: boolean; lick?: boolean; sore?: boolean};
const Puppy: React.FC<PupLook> = ({wag = 0, ears = 'up', mouth = 'smile', happyEyes, look = [-1, 0], legs = 0, tilt = 0, sit, paw = 0, bandage, lick, sore}) => {
  const earRot = ears === 'down' ? 38 : 0;
  return (
    <g>
      <g transform={`${sit ? 'translate(16,64) ' : ''}rotate(${wag.toFixed(1)} 84 -108)`}>
        <Piece d="M78,-112 Q118,-150 126,-198 Q138,-196 136,-186 Q128,-140 92,-98 Z" fill={PBROWN} flat />
        <Piece d={ell(130, -196, 10, 12)} fill="#FFFFFF" flat marker={false} />
      </g>
      {[[-62, 1], [-26, -1], [40, -1], [72, 1]].map(([x, sd], i) => (
        (sit && i > 1) || (i === 0 && paw > 0) ? null : <g key={i} transform={`rotate(${(legs * sd).toFixed(1)} ${x} -60)`}>
          <Piece d={rect(x - 13, -70, x + 13, -12)} fill={i % 2 ? '#A5652F' : PBROWN} flat marker={false} />
          <Piece d={ell(x - 4, -10, 20, 11)} fill={PSNOUT} flat marker={false} />
        </g>
      ))}
      <Piece d={sit ? ell(14, -80, 92, 48, 26) : ell(4, -88, 98, 50)} fill={PBROWN}>
        <path d={sit ? ell(42, -84, 32, 19, 26) : ell(40, -104, 34, 20)} fill="#8C5426" opacity={0.6} />
      </Piece>
      {sit && <Piece d={ell(70, -44, 44, 40)} fill={PBROWN} flat />}
      {sit && <Piece d={ell(42, -12, 30, 12)} fill={PSNOUT} flat marker={false} />}
      <Piece d={ell(-58, -82, 30, 36)} fill="#FFF6E6" flat marker={false} />
      {/* raised front paw: points, or is held up sore / bandaged */}
      {paw > 0 && (
        <g transform={`rotate(${paw.toFixed(1)} -62 -66)`}>
          <Piece d={rect(-76, -74, -48, 2)} fill="#C98448" flat marker={false} />
          <Piece d={ell(-64, 6, 21, 14)} fill={PSNOUT} flat marker={false} />
          {sore && <path d={ell(-66, 6, 11, 7)} fill="#FF5A5A" opacity={0.75} />}
          {bandage && <Piece d={rect(-82, -34, -43, -6)} fill="#FFFFFF" flat marker={false}><path d="M-82,-24 L-43,-28 M-82,-14 L-43,-18" stroke="#D5D9E0" strokeWidth={3} /><path d="M-62,-28 L-62,-12 M-70,-20 L-54,-20" stroke="#FF3B30" strokeWidth={5} /></Piece>}
        </g>
      )}
      {lick && <Piece d={ell(-204, -124, 22, 11, 18)} fill="#FF7A8A" flat marker={false} />}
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

// ---------------------------------------------------------------- trash
type Trash = 'peel' | 'packet' | 'paper' | 'bottle' | 'can' | 'box' | 'cup' | 'core';
const TrashItem: React.FC<{kind: Trash; c?: number}> = ({kind, c = 0}) => {
  switch (kind) {
    case 'peel': return (
      <g filter="url(#flat)">
        <path d="M-6,-34 Q6,-40 12,-32 Q22,-8 54,14 Q58,24 46,24 Q18,18 4,2 Q2,22 8,36 Q0,46 -10,36 Q-14,16 -10,0 Q-28,20 -54,22 Q-62,14 -52,8 Q-20,-6 -6,-34 Z" fill="#FFD21F" />
        <path d="M2,-28 Q8,-6 40,14 M0,-26 Q-2,8 -2,32 M-4,-26 Q-16,0 -46,14" stroke="#E39A12" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d={ell(4, -36, 7, 6)} fill="#7A4A22" />
      </g>
    );
    case 'packet': return (
      <g filter="url(#flat)">
        <path d="M-34,-46 L-24,-40 L-12,-47 L0,-40 L12,-47 L24,-40 L34,-46 L36,44 L24,38 L12,45 L0,38 L-12,45 L-24,38 L-36,44 Z" fill={['#FF3B30', '#7A4FD6', '#FF8A1F'][c % 3]} />
        <path d={ell(0, 2, 23, 19)} fill="#FFE47A" />
        <path d={ell(-4, 4, 12, 8, -25)} fill="#F0A030" /><path d={ell(8, -3, 10, 7, 20)} fill="#F0A030" />
      </g>
    );
    case 'paper': return (
      <g filter="url(#flat)">
        <path d="M-30,-14 L-14,-32 L10,-28 L30,-14 L32,10 L16,30 L-10,28 L-30,14 Z" fill="#FFFDF4" />
        <path d="M-14,-32 L-4,-8 L-30,14 M-4,-8 L22,2 L30,-14 M22,2 L16,30 M-4,-8 L-10,28" stroke="#B9B4A6" strokeWidth={3.5} fill="none" />
      </g>
    );
    case 'bottle': return (
      <g filter="url(#flat)">
        <path d="M-10,-52 L10,-52 L10,-34 Q24,-26 24,-10 L24,46 L-24,46 L-24,-10 Q-24,-26 -10,-34 Z" fill="#6FD3F5" />
        <path d={rect(-12, -60, 12, -48)} fill="#2E6BF0" /><path d={rect(-24, 0, 24, 22)} fill="#FFFFFF" /><path d={rect(-17, -18, -10, 40)} fill="#FFFFFF" opacity={0.45} />
      </g>
    );
    case 'can': return (
      <g filter="url(#flat)">
        <path d={rect(-24, -34, 24, 34)} fill={['#22B84F', '#FF4F6D'][c % 2]} /><path d={rect(-24, -10, 24, 8)} fill="#FFFFFF" />
        <path d={ell(0, -34, 24, 9)} fill="#D8DDE5" /><path d={ell(0, 34, 24, 8)} fill="#9AA0A8" />
      </g>
    );
    case 'box': return (
      <g filter="url(#flat)">
        <path d="M-46,-24 L46,-24 L42,36 L-42,36 Z" fill="#C98A3E" /><path d="M-46,-24 L-62,-42 L-20,-40 L0,-24 Z M46,-24 L60,-44 L18,-40 L0,-24 Z" fill="#DDA45A" />
        <path d="M0,-24 L0,36" stroke="#A86E30" strokeWidth={5} />
      </g>
    );
    case 'cup': return (
      <g filter="url(#flat)">
        <path d="M-26,-34 L26,-34 L18,36 L-18,36 Z" fill="#FF8A1F" /><path d={rect(-30, -42, 30, -30)} fill="#FFFDF4" /><path d="M6,-42 L18,-70" stroke="#2E6BF0" strokeWidth={7} strokeLinecap="round" />
      </g>
    );
    default: return (
      <g filter="url(#flat)">
        <path d="M-20,-30 Q0,-20 20,-30 Q6,0 20,30 Q0,20 -20,30 Q-6,0 -20,-30 Z" fill="#FFF0C0" /><path d="M-24,-34 Q0,-22 24,-34 L18,-24 Q0,-12 -18,-24 Z M-24,34 Q0,22 24,34 L18,24 Q0,12 -18,24 Z" fill="#E8262F" />
        <path d="M0,-28 L6,-46" stroke="#5B3A29" strokeWidth={5} />
      </g>
    );
  }
};
// the heap: unit mound (half width 620, height 680), items laid in rows from the top down so the front ones cover the back ones
const MW = 620, MH = 680;
const KINDS: Trash[] = ['paper', 'packet', 'bottle', 'box', 'can', 'peel', 'cup', 'core', 'packet', 'paper', 'can', 'bottle'];
const HEAP: {u: number; v: number; kind: Trash; rot: number; ord: number; c: number}[] = [];
for (let r = 6; r >= 0; r--) {
  const v = (r + 0.35) / 7.2, hw = Math.pow(1 - v, 1 / 1.6) * 0.95, n = Math.max(2, Math.round((hw * 2 * MW) / 128));
  for (let i = 0; i < n; i++) {
    const id = `tr${r}-${i}`;
    HEAP.push({u: -hw + ((i + 0.5) / n) * 2 * hw + (random(id) - 0.5) * 0.07, v: v + (random(id + 'v') - 0.5) * 0.05,
      kind: KINDS[Math.floor(random(id + 'k') * KINDS.length)], rot: (random(id + 'r') - 0.5) * 130, ord: random(id + 'o'), c: Math.floor(random(id + 'c') * 6)});
  }
}
const heapY = (u: number) => 1 - Math.pow(Math.min(1, Math.abs(u)), 1.6);
type HeapState = {x: number; h: number; w: number; lean?: number};
const Heap: React.FC<HeapState> = ({x, h, w, lean = 0}) => {
  if (h < 0.02) return null;
  const k = 0.55 + 0.55 * Math.min(1, h);
  const pts = Array.from({length: 25}).map((_, i) => {
    const u = -1 + i / 12;
    return `${(u * MW * w).toFixed(1)},${(-heapY(u) * MH * h - (i % 2 ? 16 : 0) * h - 4).toFixed(1)}`;
  });
  return (
    <g transform={`translate(${x.toFixed(1)},935) skewX(${lean.toFixed(2)})`}>
      <Piece d={`M${pts.join(' L')} L${MW * w},6 L${-MW * w},6 Z`} fill="#8C7B62" />
      {HEAP.map((q, i) => {
        const s = Math.max(0, Math.min(1, (0.3 + h * 1.1 - q.ord) * 6));
        if (s < 0.05) return null;
        return <g key={i} transform={`translate(${(q.u * MW * w).toFixed(1)},${(-q.v * MH * h - 24 * k).toFixed(1)}) rotate(${q.rot.toFixed(0)}) scale(${(k * s).toFixed(3)})`}><TrashItem kind={q.kind} c={q.c} /></g>;
      })}
    </g>
  );
};
const Flies: React.FC<{x: number; y: number; step: number; n: number}> = ({x, y, step, n}) => (
  <g>{Array.from({length: n}).map((_, i) => {
    const a = step * 0.22 + i * 2.1, fx = x + Math.cos(a) * (120 + i * 46), fy = y + Math.sin(a * 1.7) * 46 - i * 14;
    return <g key={i}><path d={ell(fx, fy, 6, 5)} fill="#1E1A1A" /><path d={`${ell(fx - 5, fy - 7, 6, 3, 30)} ${ell(fx + 5, fy - 7, 6, 3, -30)}`} fill="#FFFFFF" opacity={0.8} /></g>;
  })}</g>
);
const Banana: React.FC<{bites: number}> = ({bites}) => (
  <g filter="url(#flat)">
    <path d={bites ? 'M-15,0 L-15,-26 Q-6,-18 0,-28 Q8,-18 15,-26 L15,0 Z' : 'M-15,0 Q-22,-46 -4,-84 Q12,-92 16,-78 Q10,-40 15,0 Z'} fill="#FFF3C4" />
    <path d="M-17,-4 L17,-4 L12,52 Q0,62 -12,52 Z" fill="#FFD21F" />
    <path d="M-17,-6 Q-46,2 -52,34 Q-34,34 -10,14 Z M17,-6 Q46,2 52,34 Q34,34 10,14 Z" fill="#FFC21F" />
  </g>
);

// ---------------------------------------------------------------- the bin: base centre at (0,0), rim at y=-215, open lid behind
const BIN_RIM = 215;
const Bin: React.FC<{happy: number; blink: boolean}> = ({happy, blink}) => (
  <g>
    <Piece d="M50,-214 Q104,-226 128,-322 L148,-316 Q138,-214 66,-196 Z" fill="#148A3C" />
    <Piece d={ell(0, -BIN_RIM, 86, 20)} fill="#0F5E2A" flat marker={false} />
    <Piece d="M-82,-212 L82,-212 L64,-14 L-64,-14 Z" fill="#22B84F">
      <path d="M-50,-200 L-42,-24 M50,-200 L42,-24" stroke="#148A3C" strokeWidth={6} />
    </Piece>
    <Piece d="M-92,-222 L92,-222 L88,-194 L-88,-194 Z" fill="#1AA046" flat />
    {[-44, 44].map((x) => <Piece key={x} d={ell(x, -10, 17, 17)} fill="#3A3A48" flat marker={false}><path d={ell(x, -10, 6, 6)} fill="#D8DDE5" /></Piece>)}
    {[-24, 24].map((x) => (blink || happy > 0.5
      ? <Line key={x} d={`M${x - 12},-132 Q${x},-148 ${x + 12},-132`} w={6} />
      : <Piece key={x} d={ell(x, -136, 13, 15)} fill="#FFFDF4" flat marker={false}><path d={ell(x - 3, -134, 7, 8)} fill="#1E1A1A" /></Piece>))}
    {happy > 0.5
      ? <Piece d="M-26,-108 Q0,-62 26,-108 Z" fill="#0F5E2A" flat marker={false}><path d={ell(0, -88, 11, 6)} fill="#FF7A8A" /></Piece>
      : <Line d="M-18,-104 Q0,-90 18,-104" w={6} />}
    <path d={ell(-46, -112, 10, 6)} fill="#FF8FA0" opacity={0.7} /><path d={ell(46, -112, 10, 6)} fill="#FF8FA0" opacity={0.7} />
  </g>
);

// ---------------------------------------------------------------- the street
const CH = 1200, PILE_X = 1690, BUJ0 = 2080, BIN0 = 2690, BIN1 = 1625, SIT = 2205, CH_END = 1970;
const HOUSES: [number, string, string][] = [[-420, '#FFC79A', '#FF5A2E'], [40, '#9FE0FF', '#F2413A'], [470, '#FFE47A', '#FF8A2A'], [900, '#FFB3C7', '#FF5A2E'], [1420, '#C9F2A8', '#F2413A'], [1880, '#FFE47A', '#FF5A2E'], [2360, '#FFC79A', '#FF8A2A'], [2840, '#9FE0FF', '#F2413A'], [3280, '#FFB3C7', '#FF8A2A']];
const World: React.FC<{t: number; sun: number; dull: number; sunAt: number[]}> = ({t, sun, dull, sunAt}) => (
  <g>
    <rect x={-700} y={-500} width={4600} height={1900} fill="url(#sky)" />
    <rect x={-700} y={-500} width={4600} height={1900} fill="#9AA6B2" opacity={0.75 * dull} />
    <rect x={-700} y={-500} width={4600} height={1900} fill="url(#mkbg)" />
    {sun > 0.02 && (
      <g transform={`translate(${sunAt[0].toFixed(1)},${sunAt[1].toFixed(1)}) scale(${(sun * sunAt[2]).toFixed(3)}) rotate(${(t * 10).toFixed(1)})`}>
        {Array.from({length: 10}).map((_, i) => <g key={i} transform={`rotate(${i * 36})`}><Piece d="M-13,-94 L0,-140 L13,-94 Z" fill="#FFB81C" flat marker={false} /></g>)}
        <Piece d={ell(0, 0, 80, 80)} fill="#FFD21F" />
      </g>
    )}
    {[[300, 170, 0.8], [1050, 110, 0.6], [1650, 200, 0.7], [2620, 130, 0.75]].map(([x, y, k], i) => (
      <Cloud key={i} x={x + t * (5 + i * 2)} y={y} k={k} c={dull > 0.5 ? '#CBD2D9' : '#FFFFFF'} />
    ))}
    <Piece d="M-700,760 C-300,620 200,650 600,720 C1000,610 1500,620 1900,710 C2300,610 2800,620 3200,700 L3900,680 L3900,900 L-700,900 Z" fill="#7ED957" flat />
    {HOUSES.map(([x, wall, roof], i) => (
      <g key={i}>
        <Piece d={rect(x, 560, x + 320, 880)} fill={wall} flat>
          <path d={rect(x + 125, 720, x + 195, 880)} fill="#6B4226" />
          <path d={rect(x + 34, 630, x + 94, 690)} fill="#2FB4FF" /><path d={rect(x + 226, 630, x + 286, 690)} fill="#2FB4FF" />
          <path d={`M${x + 64},630 L${x + 64},690 M${x + 34},660 L${x + 94},660 M${x + 256},630 L${x + 256},690 M${x + 226},660 L${x + 286},660`} stroke="#FFFFFF" strokeWidth={6} />
        </Piece>
        <Piece d={`M${x - 30},574 L${x + 160},440 L${x + 350},574 Z`} fill={roof} flat />
      </g>
    ))}
    {[[840, 1], [2790, 0.95], [-20, 1]].map(([x, k], i) => (
      <g key={i} transform={`translate(${x},890) scale(${k})`}>
        <Piece d="M-24,20 C-16,-120 -20,-220 -34,-300 L34,-300 C20,-220 20,-120 28,20 Z" fill="#8A5A36" />
        <Piece d={ell(-80, -330, 100, 78)} fill="#1FAE45" /><Piece d={ell(84, -336, 104, 80)} fill="#1FAE45" /><Piece d={ell(0, -400, 150, 104)} fill="#178F3A" />
      </g>
    ))}
    <Piece d={`M-700,860 ${zig(-700, 3900, 860, 18, 115)} L3900,1500 L-700,1500 Z`} fill="#45CC5C" />
    <Piece d="M-700,893 Q1600,877 3900,893 L3900,1012 Q1600,1032 -700,1012 Z" fill="#E0A15C" flat />
  </g>
);
const Flower: React.FC<{x: number; y: number; k: number; c: string}> = ({x, y, k, c}) => (
  <g transform={`translate(${x},${y}) scale(${k.toFixed(3)})`}>
    <Line d="M0,0 Q-6,-26 0,-52" w={6} c="#178F3A" />
    <g filter="url(#flat)">
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={ell(Math.cos((i * 72 * Math.PI) / 180) * 15, -58 + Math.sin((i * 72 * Math.PI) / 180) * 15, 12, 12)} fill={c} />)}
      <path d={ell(0, -58, 9, 9)} fill="#FFD21F" />
    </g>
  </g>
);

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const PEELS = L[1].a + 0.7;                             // hook: the peel slides down to the front
  const CUT = L[1].a + (L[1].cutAt ?? 2.56);              // rewind, inside the narrator's pause after "ఇరుక్కున్నాడు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const TOSS = [L[2].a + 1.75, L[4].a + 2.35, L[6].a + 0.7];     // peel, packet, paper (the three mistakes)
  const LAND = TOSS.map((x) => x + 0.45);
  const POINT0 = L[3].a + 0.35, POINT1 = L[3].e;          // Bujji points at the bin
  const GROW2 = L[5].a + 0.5;                             // the pile is as tall as Chintu
  const GROW3 = L[7].a + 0.1;                             // mountain
  const TOP0 = L[7].a + 1.5, TOP1 = TOP0 + 0.55;          // topples over him
  const RUN0 = TOP1 + 0.05, SLIP = L[8].a - 0.45, SITT = SLIP + 0.5;   // Bujji runs to help and slips on the peel
  const CROW_IN = L[10].a - 0.85, PUSH0 = L[10].a + 0.05, PUSH1 = PUSH0 + 1.15, PERCH = PUSH1 + 0.35;
  const THROW = [L[11].a + 0.35, L[11].a + 1.55, L[11].a + 2.75];      // peel, packet, paper into the bin
  const FIX = THROW.map((x) => x + 0.45);
  const SUN = L[12].a + 0.35, FLOW = L[12].a + 1.45;      // the mountain is gone, the street shines
  const WALK0 = L[12].a + 1.6, WALK1 = L[13].a + 0.5, BAND = L[13].a + 1.5;
  const LICK = L[14].e - 0.75;
  const TITLE = L[15].a + 0.3;
  const CARD = L[16].a - 0.3, TAP = L[16].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {PEELS, CUT, HOLD0, HOLD1, TR0, TR1, TOSS, LAND, POINT0, POINT1, GROW2, GROW3, TOP0, TOP1, RUN0, SLIP, SITT, CROW_IN, PUSH0, PUSH1, PERCH, THROW, FIX, SUN, FLOW, WALK0, WALK1, BAND, LICK, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const TrashMountain: React.FC<TrashProps> = ({lines, audio, title = 'చింటూ చెత్తకొండ'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const T = actionTimes(L);
  const {PEELS, CUT, HOLD0, HOLD1, TR0, TR1, TOSS, LAND, POINT0, POINT1, GROW2, GROW3, TOP0, TOP1, RUN0, SLIP, SITT, CROW_IN, PUSH0, PUSH1, PERCH, THROW, FIX, SUN, FLOW, WALK0, WALK1, BAND, LICK, TITLE, CARD, TAP, END} = T;
  const F = CUT; // clouds closed: the story stops here for the channel name
  const t = storyTime(tReal, F);
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };
  // small puppets: jitter about their own origin
  const jitO = (id: string, a = 1.2) => `translate(${((random(`${id}x${step}`) - 0.5) * a).toFixed(2)},${((random(`${id}y${step}`) - 0.5) * a).toFixed(2)}) rotate(${((random(`${id}r${step}`) - 0.5) * a).toFixed(2)})`;
  const talking = (who: Who) => L.some((s) => s.who === who && t >= s.a && t < s.e - 0.05);
  const flap = Math.floor(step / 2) % 2 === 0;
  const say = (who: Who, rest: Mouth, loud: Mouth = 'open'): Mouth => (talking(who) ? (flap ? loud : 'o') : rest);
  const kick = (amp: number) => (step % 2 ? amp : -amp);
  const blink = step % 40 < 2;

  const hook = t < CUT;
  const pinned = hook || (t >= TOP1 - 0.1 && t < FIX[2]);

  // ---- the heap
  const heapH = kf(t, [[LAND[0], 0], [LAND[0] + 0.3, 0.2], [LAND[1], 0.2], [LAND[1] + 0.3, 0.38], [GROW2, 0.38], [GROW2 + 0.45, 0.62], [GROW3, 0.62], [GROW3 + 1.0, 1], [TOP0, 1], [TOP1, 0.69],
    [FIX[0], 0.69], [FIX[0] + 0.4, 0.45], [FIX[1], 0.45], [FIX[1] + 0.4, 0.22], [FIX[2], 0.22], [FIX[2] + 0.4, 0]]);
  const heapW = kf(t, [[LAND[0], 0.2], [LAND[0] + 0.3, 0.3], [LAND[1], 0.3], [LAND[1] + 0.3, 0.44], [GROW2, 0.44], [GROW2 + 0.45, 0.56], [GROW3, 0.56], [GROW3 + 1.0, 0.8], [TOP0, 0.8], [TOP1, 0.77],
    [FIX[0], 0.77], [FIX[0] + 0.4, 0.6], [FIX[1], 0.6], [FIX[1] + 0.4, 0.42], [FIX[2], 0.42], [FIX[2] + 0.4, 0.2]]);
  const puff = [LAND[0], LAND[1], GROW2 + 0.1, LAND[2]].reduce((s, x) => s + (t >= x && t < x + 0.55 ? Math.sin(((t - x) / 0.55) * Math.PI * 2) * 0.08 : 0), 0);
  const wob = t >= GROW3 && t < TOP0 ? Math.sin((t - GROW3) * 11) * ip(t, GROW3, TOP0, 1, 7) : 0;
  const topple = ip(t, TOP0, TOP1, 0, 1, Easing.in(Easing.quad));
  const heap: HeapState = hook ? {x: CH, h: 0.69, w: 0.77}
    : {x: PILE_X + (CH - PILE_X) * topple, h: heapH * (1 + puff), w: heapW * (1 - puff * 0.6), lean: wob + 30 * Math.sin(topple * Math.PI)};

  // ---- Chintu
  const KS = 0.8;
  const upK = hook ? 1 : kf(t, [[TOP1, 0], [TOP1 + 0.3, 1], [FIX[0], 1], [FIX[0] + 0.4, 0.62], [FIX[1], 0.62], [FIX[1] + 0.4, 0.28], [FIX[2], 0.28], [FIX[2] + 0.4, 0]]);
  const walking = t >= WALK0 && t < WALK1;
  const cx = ip(t, WALK0, WALK1, CH, CH_END, Easing.inOut(Easing.quad));
  const crouch = kf(t, [[WALK1, 0], [WALK1 + 0.35, 78], [L[14].e + 0.05, 78], [L[14].e + 0.4, 0]]);
  const kidY = 930 - 240 * upK - (walking ? Math.abs(Math.sin(t * 9)) * 10 : 0);
  const sw = Math.sin(step * 0.55);
  let rL = 8, rR = 8, cM: Mouth = 'smile', cLook: [number, number] = [0, 0], cB: Brows = 'normal', cTilt = 0, cHappy = false, tear = 0;
  let hold: Trash | 'banana' | null = null, bites = 0;
  if (hook) {
    rL = 152 + sw * 20; rR = 152 - sw * 20; cM = say('chintu', 'worried'); cB = 'worried'; cLook = [sw > 0 ? 1 : -1, 0.2]; cTilt = sw * 5;
  } else if (t < TOP0) {
    const throwArc = (x: number) => (t >= x - 0.35 && t < x + 0.4 ? kf(t, [[x - 0.35, 60], [x - 0.12, 160], [x, 80], [x + 0.4, 12]]) : null);
    if (t < L[2].a + 0.55) {                              // eating the banana
      hold = 'banana'; rR = 138 + (flap ? 5 : -5); bites = t >= L[2].a + 0.2 ? 1 : 0; cM = flap ? 'smile' : 'o'; cHappy = true; cLook = [1, 0];
    } else if (t < TOSS[0]) { hold = 'peel'; rR = 70; cM = say('chintu', 'grin'); cLook = [1, 0.4]; }
    else if (t < L[4].a) { cM = 'smile'; cLook = [1, 0]; if (t >= POINT0) cB = 'up'; }
    else if (t < L[4].a + 1.6) { cM = say('chintu', 'grin'); cLook = [-0.6, -0.4]; cB = 'cross'; rR = 95 + Math.sin(step * 0.9) * 22; cTilt = -6; }  // waves the bin away
    else if (t < TOSS[1]) { hold = 'packet'; rR = 70; cM = say('chintu', 'grin'); cLook = [1, 0.4]; }
    else if (t < L[6].a - 0.1) { cM = 'smile'; cLook = [1, 0]; if (t >= GROW2) { cB = 'up'; cM = 'o'; } }
    else if (t < TOSS[2]) { hold = 'paper'; rR = 70; cM = say('chintu', 'grin'); cLook = [1, -0.4]; }
    else if (t < GROW3 + 0.2) { cM = say('chintu', 'grin'); cHappy = !talking('chintu'); cLook = [1, -0.5]; rL = 40; }
    else { cM = 'open'; cB = 'up'; cLook = [1, -1]; rL = 40 + ip(t, TOP0 - 0.3, TOP0, 0, 100); rR = rL; cTilt = -7; }
    for (const x of TOSS) { const r = throwArc(x); if (r !== null) rR = r; }
  } else if (t < L[8].a - 0.45) {
    rL = 150 + sw * 18; rR = 150 - sw * 18; cM = flap ? 'open' : 'o'; cB = 'worried'; cLook = [t >= RUN0 + 0.2 ? 1 : 0, 0.2];
  } else if (t < CROW_IN + 0.4) {                         // quiet: he sees what he did
    rL = 118; rR = 118; cM = say('chintu', 'frown', 'worried'); cB = 'worried'; cLook = [1, 0.8]; cTilt = 7; tear = t >= L[9].a - 0.4 ? ((t - L[9].a + 0.4) * 0.55) % 1 + 0.01 : 0;
  } else if (t < L[11].a - 0.1) { rL = 118; rR = 118; cB = t < PUSH1 ? 'up' : 'normal'; cM = t < PUSH1 ? 'o' : 'smile'; cLook = [1, 0]; }
  else if (t < FIX[2]) {
    cM = say('chintu', 'grin'); cLook = [1, 0.3]; rL = 110; rR = 100;
    THROW.forEach((x, i) => {
      if (t >= x - 0.75 && t < x) { hold = (['peel', 'packet', 'paper'] as Trash[])[i]; }
      if (t >= x - 0.75 && t < x + 0.35) rR = kf(t, [[x - 0.75, 90], [x - 0.12, 165], [x, 95], [x + 0.35, 100]]);
    });
  } else if (t < WALK0) { cHappy = true; cM = 'grin'; rL = 150 + sw * 14; rR = 150 - sw * 14; }
  else if (t < L[14].a) {
    cB = t < BAND ? 'worried' : 'normal'; cM = say('chintu', 'smile'); cLook = [1, 0.6]; if (t >= WALK1) { rR = 34 + (t < BAND ? sw * 8 : 0); cTilt = 5; }
  } else if (t < TITLE - 0.1) { cHappy = !(t < LICK); cM = t >= LICK ? 'grin' : 'smile'; cLook = [1, 0.4]; rR = 30; cTilt = t >= LICK ? -6 : 3; }
  else { cHappy = !blink && t > CARD; cM = 'grin'; rL = 145 + sw * 22; }
  const handR = (raise: number) => [70 + 125 * Math.sin((raise * Math.PI) / 180), -285 + crouch + 125 * Math.cos((raise * Math.PI) / 180)];
  const hR = handR(rR);
  const world = (r: number, y = kidY) => [cx + KS * handR(r)[0], y + KS * handR(r)[1]];

  // ---- Bujji
  const BS = 0.85;
  const wagFast = step % 2 ? 22 : -18, wagSlow = Math.floor(step / 2) % 2 ? 8 : -6;
  let bx = BUJ0, bY = 930, bRot = 0, bFlip = false, bE: 'up' | 'down' = 'up', bM: PupLook['mouth'] = 'smile', bH = false, bLegs = 0, bWag = wagFast, bL: [number, number] = [-1, 0], sit = false, paw = 0, band = false, lick = false;
  const bT = talking('bujji');
  if (t < TOP1) {
    if (t >= POINT0 - 0.1 && t < POINT1 + 0.1) { bFlip = true; paw = 78 + (flap ? 6 : 0); bM = bT ? (flap ? 'open' : 'smile') : 'smile'; }
    else if (bT) bM = flap ? 'open' : 'smile';
    bx = kf(t, [[GROW2, BUJ0], [GROW2 + 0.45, BUJ0 + 160], [GROW3, BUJ0 + 160], [GROW3 + 0.9, BUJ0 + 370]]);
    if ((t >= GROW2 && t < GROW2 + 0.45) || (t >= GROW3 && t < GROW3 + 0.9)) bLegs = kick(14);
    if (t >= GROW2) { bE = 'down'; bWag = 0; bM = 'sad'; bL = [-1, -0.8]; }
  } else if (t < SLIP) { bx = ip(t, RUN0, SLIP, BUJ0 + 370, SIT + 20, Easing.in(Easing.quad)); bLegs = t >= RUN0 ? kick(24) : 0; bM = 'open'; bY -= Math.abs(Math.sin(t * 14)) * 12; }
  else if (t < SITT) { const u = (t - SLIP) / (SITT - SLIP); bx = SIT + 20 - 20 * u; bY = 930 - Math.sin(u * Math.PI) * 95; bRot = 34 * Math.sin(u * Math.PI); bLegs = kick(34); bE = 'down'; bM = 'open'; bWag = 0; }
  else {
    bx = SIT; sit = t < TITLE - 0.3; paw = sit ? 48 : 0; band = t >= BAND; bWag = band ? wagFast : 0; bE = t >= CROW_IN + 0.5 ? 'up' : 'down';
    bM = bT ? (flap ? (t < L[9].a ? 'sad' : 'open') : 'smile') : t < CROW_IN ? 'sad' : 'smile';
    if (bT && t < L[9].a) { bM = flap ? 'open' : 'sad'; bL = [-1, 0.6]; }
    if (t >= CROW_IN && t < PUSH0) bL = [1, -0.6];
    if (t >= FIX[2] && t < L[13].a) { bH = true; bWag = wagSlow; }
    if (t >= BAND) bH = t >= BAND + 0.3 && !bT ? true : bH;
    if (t >= L[14].a) { bH = true; }
    if (t >= LICK && t < L[14].e + 0.3) { const u = kf(t, [[LICK, 0], [LICK + 0.25, 1], [L[14].e + 0.05, 1], [L[14].e + 0.3, 0]]); bx = SIT - 88 * u; bY = 930 - 44 * u; bRot = 24 * u; lick = u > 0.6; }
    if (t >= TITLE - 0.3) { paw = flap ? 74 : 56; bM = 'smile'; }
  }

  // ---- peel on the ground (thrown, on the pile, slides out, flips back up onto the heap)
  let peel: number[] | null = null;
  const peelRest = [CH + 158, 935 - 0.69 * MH * heapY(158 / (0.77 * MW)) - 34];
  if (hook) { const u = ip(t, PEELS, CUT - 0.35, 0, 1, Easing.in(Easing.quad)); peel = [CH + 90 + 300 * u, 566 + 356 * Math.pow(u, 1.25), -20 + u * 220]; }
  else if (t >= LAND[0] && t < TOP1) { peel = [PILE_X - 60 + (CH - PILE_X) * topple * 0 + ip(t, LAND[1], GROW3 + 1, 0, 120), 915, 0]; }
  else if (t >= TOP1 && t < SLIP) peel = [ip(t, TOP1 - 0.05, TOP1 + 0.45, PILE_X + 60, SIT - 60, Easing.out(Easing.quad)), 922, ip(t, TOP1, TOP1 + 0.45, 0, 360)];
  else if (t >= SLIP && t < SLIP + 0.75) { const u = (t - SLIP) / 0.75; const p = quad(u, [SIT - 60, 922], [1720, 40], peelRest); peel = [p[0], p[1], u * 540]; }
  else if (t >= SLIP + 0.75 && t < THROW[0] - 0.55) peel = [peelRest[0], peelRest[1], 0];

  // ---- things in the air
  const fly: React.ReactNode[] = [];
  (['peel', 'packet', 'paper'] as Trash[]).forEach((kind, i) => {
    if (t >= TOSS[i] && t < LAND[i]) {
      const u = (t - TOSS[i]) / 0.45, a = world(80, 930), b = [PILE_X - (i ? 0 : 60), [915, 780, 505][i]];
      const p = quad(u, a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 190], b);
      fly.push(<g key={`t${i}`} transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(u * 400).toFixed(0)})`}><TrashItem kind={kind} /></g>);
    }
    if (t >= THROW[i] && t < FIX[i]) {
      const u = (t - THROW[i]) / 0.45, a = world(95), b = [BIN1, 930 - BIN_RIM + 20];
      const p = quad(u, a, [(a[0] + b[0]) / 2 + 40, Math.min(a[1], b[1]) - 260], b);
      fly.push(<g key={`f${i}`} transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(u * 400).toFixed(0)}) scale(${(1 - 0.25 * u).toFixed(2)})`}><TrashItem kind={kind} /></g>);
    }
  });
  // loose trash bouncing out as the mountain falls
  const crash = t >= TOP0 + 0.1 && t < TOP1 + 0.5 ? Array.from({length: 9}).map((_, i) => {
    const u = (t - TOP0 - 0.1) / 0.95, x0 = PILE_X - 200 - random(`cx${i}`) * 200, x1 = CH - 760 + i * 170;
    const p = quad(Math.min(1, u), [x0, 420], [(x0 + x1) / 2, 60 + random(`cy${i}`) * 200], [x1, 925]);
    return <g key={i} transform={`translate(${p[0].toFixed(1)},${p[1].toFixed(1)}) rotate(${(u * 500 * (i % 2 ? 1 : -1)).toFixed(0)}) scale(0.9)`} opacity={ip(t, TOP1 + 0.3, TOP1 + 0.5, 1, 0)}><TrashItem kind={KINDS[i]} c={i} /></g>;
  }) : null;

  // ---- the bin and Kaaki
  const binX = ip(t, PUSH0, PUSH1, BIN0, BIN1, Easing.inOut(Easing.quad));
  const binHop = FIX.reduce((s, x) => s + (t >= x && t < x + 0.3 ? Math.sin(((t - x) / 0.3) * Math.PI) : 0), 0);
  const binHappy = t >= FIX[0] || (t >= POINT0 && t < POINT1) ? 1 : 0;
  let crow: number[] | null = null, wingFast = false;
  const pushAt = [binX + 176, 770], perch = [BIN1 + 132, 548];
  if (!hook && t >= CROW_IN && t < PUSH0) { crow = quad(ease((t - CROW_IN) / (PUSH0 - CROW_IN)), [3150, 0], [3050, 640], pushAt); wingFast = true; }
  else if (!hook && t >= PUSH0 && t < PUSH1) { crow = pushAt; wingFast = true; }
  else if (!hook && t >= PUSH1 && t < PERCH) { crow = quad((t - PUSH1) / (PERCH - PUSH1), pushAt, [BIN1 + 240, 560], perch); wingFast = true; }
  else if (!hook && t >= PERCH) crow = perch;

  // ---- light
  const dull = hook ? 0.75 : kf(t, [[GROW2, 0], [GROW2 + 0.6, 0.3], [GROW3, 0.3], [TOP1, 1], [FIX[0], 1], [FIX[0] + 0.4, 0.65], [FIX[1], 0.65], [FIX[1] + 0.4, 0.3], [FIX[2], 0.3], [SUN + 0.3, 0]]);
  const sun = hook ? 0 : t < TOP1 ? kf(t, [[GROW3, 1], [TOP0, 0]]) : ip(t, SUN, SUN + 0.5, 0, 1, pop);
  const lonely = hook ? 0 : kf(t, [[SITT, 0], [SITT + 0.7, 1], [PUSH0, 1], [PUSH1, 0]]);

  // ---- camera
  let cam = {x: kf(t, [[0, 1200], [PEELS, 1230], [CUT, 1560]]), y: kf(t, [[0, 600], [PEELS, 600], [CUT, 850]]), z: kf(t, [[0, 1.12], [PEELS, 1.2], [CUT, 2.1]])};
  if (!hook) cam = {
    x: kf(t, [[CUT, 1290], [HOLD1 + 0.2, 1290], [TR1 + 0.7, 1540], [POINT0 - 0.4, 1540], [POINT0 + 0.3, 1880], [L[4].a - 0.05, 1880], [L[4].a + 0.6, 1560], [GROW3, 1560], [GROW3 + 0.9, 1640], [TOP0, 1640], [TOP1, 1560],
      [L[8].a - 0.2, 1590], [L[8].a + 0.8, 2070], [L[9].a - 0.2, 2070], [L[9].a + 0.6, 1640], [CROW_IN - 0.1, 1640], [PUSH0, 1930], [PUSH1 - 0.1, 1880], [PERCH + 0.3, 1600], [WALK0, 1580], [WALK1, 1960]]),
    y: kf(t, [[CUT, 640], [HOLD1 + 0.2, 640], [TR1 + 0.7, 610], [GROW3, 600], [GROW3 + 0.9, 545], [TOP1, 560], [L[8].a - 0.2, 590], [L[8].a + 0.8, 740], [L[9].a - 0.2, 740], [L[9].a + 0.6, 590], [CROW_IN - 0.1, 590], [PUSH0, 570], [WALK0, 590], [WALK1, 660], [TITLE - 0.4, 660], [TITLE + 0.5, 600]]),
    z: kf(t, [[CUT, 1.75], [HOLD1 + 0.2, 1.75], [TR1 + 0.7, 1.12], [POINT0 - 0.4, 1.12], [POINT0 + 0.3, 0.94], [L[4].a - 0.05, 0.94], [L[4].a + 0.6, 1.1], [GROW3, 1.1], [GROW3 + 0.9, 0.96], [TOP0, 0.96], [L[8].a - 0.2, 1.05], [L[8].a + 0.8, 1.5], [L[9].a - 0.2, 1.5], [L[9].a + 0.6, 1.18], [CROW_IN - 0.1, 1.18], [PUSH0, 0.94], [PUSH1 - 0.1, 0.96], [PERCH + 0.3, 1.08], [WALK0, 1.08], [WALK1, 1.45], [TITLE - 0.4, 1.45], [TITLE + 0.5, 1.14]]),
  };
  const shake = t >= TOP1 - 0.05 && t < TOP1 + 0.3 ? (step % 2 ? 12 : -12) * ip(t, TOP1, TOP1 + 0.3, 1, 0) : 0;
  const camT = `translate(960,${(540 + shake).toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${kidY.toFixed(1)}) scale(${KS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} raiseL={rL} raiseR={rR} kick={walking ? kick(12) : 0} mouth={cM} look={cLook} brows={cB} crouch={crouch} tear={tear}
        tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
      {hold && <g transform={`translate(${hR[0].toFixed(1)},${(hR[1] - (hold === 'banana' ? 30 : 6)).toFixed(1)}) ${hold === 'banana' ? 'rotate(-24)' : 'scale(1.1)'}`}>{hold === 'banana' ? <Banana bites={bites} /> : <TrashItem kind={hold} />}</g>}
    </g>
  );
  const bujjiEl = !hook && (
    <g transform={`translate(${bx.toFixed(1)},${bY.toFixed(1)}) scale(${bFlip ? -BS : BS},${BS}) rotate(${bRot.toFixed(1)} 72 0) ${jitO('bj')}`}>
      <Puppy wag={bWag} ears={bE} mouth={bM} happyEyes={bH} look={bL} legs={bLegs} tilt={bT ? (flap ? -5 : 3) : 0} sit={sit} paw={paw} bandage={band} lick={lick && flap} sore={sit && !band} />
    </g>
  );
  const crowEl = crow && (
    <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(0.8) ${jitO('crow', 2)}`}>
      <Crow wing={wingFast ? (step % 2 ? -40 : 30) : t >= TITLE ? (flap ? -50 : -20) : talking('kaaki') ? (flap ? -14 : 4) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} />
    </g>
  );
  const binEl = !hook && (
    <g transform={`translate(${binX.toFixed(1)},${(930 - binHop * 16).toFixed(1)}) rotate(${(t >= PUSH0 && t < PUSH1 ? (step % 2 ? -4 : -1) : 0).toFixed(1)}) scale(${(1 + binHop * 0.05).toFixed(3)},${(1 - binHop * 0.05).toFixed(3)}) ${jitO('bin', 0.8)}`}>
      <Bin happy={binHappy} blink={blink} />
    </g>
  );
  const FLOWERS: [number, number, string][] = [[980, 890, '#FF4F6D'], [1090, 1048, '#FFFFFF'], [1330, 886, '#FF8AD0'], [1440, 1056, '#FF4F6D'], [1800, 1052, '#FFFFFF'], [2090, 1056, '#FF4F6D'], [2360, 888, '#FF4F6D'], [2400, 1050, '#FF8AD0'], [2520, 890, '#FFFFFF'], [1480, 888, '#FFFFFF']];

  const scene = (
    <g transform={camT}>
      <World t={t} sun={sun} dull={dull} sunAt={[cam.x + 690 / cam.z, cam.y - 385 / cam.z, 1.05 / cam.z]} />
      {t >= FLOW && FLOWERS.map(([x, y, c], i) => <Flower key={i} x={x} y={y} c={c} k={ip(t, FLOW + i * 0.08, FLOW + i * 0.08 + 0.4, 0, 1.15, pop)} />)}
      {chintuEl}
      <Heap {...heap} />
      {(hook || heapH > 0.55) && <Flies x={heap.x + 60} y={935 - heap.h * MH * 0.8} step={step} n={4} />}
      {peel && !hold?.includes('peel') && <g transform={`translate(${peel[0].toFixed(1)},${peel[1].toFixed(1)}) rotate(${peel[2].toFixed(0)}) scale(1.15)`}><TrashItem kind="peel" /></g>}
      {binEl}
      {crowEl}
      {bujjiEl}
      {fly}
      {crash}
      {LAND.map((x, i) => <Burst key={`l${i}`} t={t} t0={x} x={PILE_X} y={[905, 790, 520][i]} c={['#C9B48C', '#E0A15C']} n={8} up size={0.6 + i * 0.2} />)}
      {t >= TOP1 - 0.1 && t < TOP1 + 0.6 && [-1, 1].map((d) => [0, 1, 2].map((i) => (
        <g key={`${d}${i}`} opacity={ip(t, TOP1 + 0.2, TOP1 + 0.6, 0.95, 0)}><Cloud x={CH - 90 + d * (300 + i * 110 + 260 * ip(t, TOP1 - 0.1, TOP1 + 0.6, 0, 1, Easing.out(Easing.quad)))} y={915 - i * 26} k={0.75 - i * 0.12} c="#D9C4A0" /></g>
      )))}
      <Burst t={t} t0={SLIP} x={SIT - 50} y={900} c={['#FFD21F', '#FFFFFF']} n={7} up size={0.7} />
      {FIX.map((f, j) => <Burst key={j} t={t} t0={f} x={BIN1} y={930 - BIN_RIM - 30} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} up size={0.8 + j * 0.25} />)}
      <Burst t={t} t0={FIX[2] + 0.3} x={CH} y={760} c={['#FFFFFF', '#FFD21F', '#FF7FB0', '#8FD8FF']} n={14} size={2} />
      <Burst t={t} t0={BAND} x={SIT - 85} y={880} c={['#FFFFFF', '#FF7FB0']} n={8} size={0.6} />
      {t >= SUN + 0.4 && t < WALK1 && Array.from({length: 9}).map((_, i) => {
        const tw = Math.max(0, Math.sin(t * 7 + i * 1.9)), x = 940 + i * 160, y = 700 + random(`gl${i}`) * 260, s = 5 + 9 * tw;
        return <Piece key={i} d={`M${x},${y - s * 2} L${x + s * 0.5},${y - s * 0.5} L${x + s * 2},${y} L${x + s * 0.5},${y + s * 0.5} L${x},${y + s * 2} L${x - s * 0.5},${y + s * 0.5} L${x - s * 2},${y} L${x - s * 0.5},${y - s * 0.5} Z`} fill="#FFF6B0" flat marker={false} opacity={tw} />;
      })}
      {t >= LICK && t < LICK + 2.2 && [0, 1, 2].map((i) => {
        const ph = ((t - LICK) * 0.6 + i / 3) % 1;
        return (
          <g key={i} transform={`translate(${CH_END + 110 + (i - 1) * 70},${(610 - ph * 150).toFixed(1)})`}>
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
    <AbsoluteFill style={{backgroundColor: '#BDEEFF'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>
          {scene}
        </g>
        {(dull > 0 || lonely > 0) && <rect width={W} height={H} fill="#3E4A5A" opacity={0.1 * dull + 0.17 * lonely} />}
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