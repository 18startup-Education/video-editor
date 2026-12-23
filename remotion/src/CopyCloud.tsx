// "కాపీ మేఘం" (The Copy Cloud) - daily story 2026-12-14, paper cut-out style of TrashMountain.tsx / Chintu.tsx / LieBalloon.tsx.
// Timing is driven by props.lines: every action time comes from actionTimes(), mirrored in
// projects/DailyStories/2026-12-14/work/times.py (keep in sync), so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'ravi' | 'teacher' | 'kaaki';
export type CopyLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type CopyCloudProps = {
  lines: CopyLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: CopyLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const copyCloudDuration = (p: CopyCloudProps) => {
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
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean; part?: boolean};
const RAVI: KidStyle = {skin: '#C98A58', shirt: '#8FC8FF', shorts: '#26407A', part: true};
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
          {s.part && <path d="M-22,-304 L0,-284 L22,-304 L14,-312 L-14,-312 Z M-8,-284 L8,-284 L12,-222 L0,-206 L-12,-222 Z" fill="#26407A" />}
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
            ) : s.part ? (
              <Piece d="M-94,-388 C-106,-508 100,-518 95,-388 L84,-420 Q60,-446 -20,-462 Q-40,-430 -82,-418 Z" fill={hair}>
                <path d="M-20,-464 Q-30,-484 -26,-496" stroke="#5B4A40" strokeWidth={5} fill="none" />
              </Piece>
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
      <rect width={W} height={H} fill="#10202E" opacity={ip(t, t0, t0 + 0.4, 0, 0.12)} />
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
// ---------------------------------------------------------------- Lakshmi Teacher (from Amma): feet at (0,0)
const TSKIN = '#C98252', SAREE = '#1C9E4B', BORDER = '#FFC21F';
type TeacherProps = {raiseL?: number; raiseR?: number; mouth?: Mouth; brows?: 'normal' | 'worried' | 'up' | 'cross'; look?: [number, number]; happyEyes?: boolean; chalk?: boolean; tilt?: number; back?: boolean};
const Teacher: React.FC<TeacherProps> = ({raiseL = 10, raiseR = 10, mouth = 'smile', brows = 'normal', look = [0, 0], happyEyes, chalk, tilt = 0, back}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 72} -350)`}>
      <Piece d={rect(side * 72 - 15, -350, side * 72 + 15, -220)} fill={TSKIN} />
      <Piece d={ell(side * 72, -210, 22, 24)} fill={TSKIN} flat marker={false} />
      {[-226, -240].map((y) => <path key={y} d={rect(side * 72 - 17, y, side * 72 + 17, y + 6)} fill="#E8B83A" />)}
      <Piece d={rect(side * 72 - 22, -358, side * 72 + 22, -306)} fill={BORDER} flat />
      {chalk && side < 0 && (
        <g>
          <Piece d={rect(side * 72 - 5, -204, side * 72 + 5, -168)} fill="#FFFFFF" flat marker={false} />
        </g>
      )}
    </g>
  );
  return (
    <g>
      <Piece d={ell(-40, -4, 28, 11)} fill={TSKIN} flat marker={false} />
      <Piece d={ell(40, -4, 28, 11)} fill={TSKIN} flat marker={false} />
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
      <Piece d={rect(-17, -390, 17, -362)} fill={TSKIN} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -380)`}>
        <Piece d={ell(0, -546, 46, 34)} fill="#1E1A1A" flat />
        <Piece d={ell(0, -446, 76, 84)} fill={back ? '#1E1A1A' : TSKIN} />
        {!back && (<>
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
        {browsEl(brows, 28, -476)}
        <path d={`${ell(-28, -444, 25, 25)} ${ell(28, -444, 25, 25)} M-4,-446 L4,-446 M-53,-448 L-76,-454 M53,-448 L76,-454`} fill="none" stroke="#7A2E1E" strokeWidth={5} />
        <path d={ell(-48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        <path d={ell(48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        {mouthEl(mouth, -404, 0.85)}
        </>)}
      </g>
    </g>
  );
};

const star5 = (cx: number, cy: number, r: number) =>
  Array.from({length: 10}).map((_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r;
    return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`;
  }).join(' ') + ' Z';

// ---------------------------------------------------------------- the question-mark cloud, centre at (0,0)
const QCloud: React.FC<{x: number; y: number; k: number; rain: number; t: number; sad?: boolean}> = ({x, y, k, rain, t, sad}) => (
  <g>
    {rain > 0 && Array.from({length: 12}).map((_, i) => {
      const u = (t * 1.5 + random(`rn${i}`)) % 1, dx = (i / 11 - 0.5) * 250 * k;
      return <Piece key={i} d={`M${(x + dx).toFixed(1)},${(y + 40 * k + u * 300).toFixed(1)} q-13,28 0,38 q13,-10 0,-38 Z`} fill="#2F9BEF" flat marker={false} opacity={rain * (u > 0.85 ? (1 - u) * 6 : 1)} />;
    })}
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      <Cloud x={-125} y={32} k={1} c={sad ? '#9A93CC' : '#B4ACE6'} />
      <text x={2} y={48} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={118} fill="#4B2F9E" filter="url(#flat)">?</text>
    </g>
  </g>
);

// ---------------------------------------------------------------- things on the desk
const BlueBook: React.FC = () => (
  <Piece d="M-56,-26 L48,-26 L58,28 L-60,28 Z" fill="#1F6FEB" flat>
    <path d="M-28,-14 L24,-14 L28,8 L-30,8 Z" fill="#FFFFFF" /><path d="M-18,-6 L14,-6 M-19,1 L10,1" stroke="#1F6FEB" strokeWidth={3} />
    <path d="M-56,-26 L-46,-26 L-49,28 L-60,28 Z" fill="#154FA8" />
  </Piece>
);
const OpenBook: React.FC<{lines: number; star?: number; exam?: boolean}> = ({lines, star = 0, exam}) => (
  <g>
    {exam
      ? <Piece d="M-62,-32 L62,-32 L74,32 L-74,32 Z" fill="#FFFFFF" flat marker={false}><path d="M-52,-20 L52,-20" stroke="#FF6A6A" strokeWidth={3} /></Piece>
      : <Piece d="M-80,-28 Q-40,-38 0,-26 Q40,-38 80,-28 L92,32 Q46,22 0,34 Q-46,22 -92,32 Z" fill="#FFFDF4" flat marker={false}><path d="M0,-26 L0,34" stroke="#C9C2AE" strokeWidth={4} /></Piece>}
    {Array.from({length: 6}).map((_, i) => {
      const u = Math.max(0, Math.min(1, lines - i)), col = i < 3 ? -72 : 12, y = -14 + (i % 3) * 14;
      return u > 0 ? <path key={i} d={`M${col},${y} q8,-6 16,0 t16,0 t${16 * u},0`} stroke="#2A3C8F" strokeWidth={4} fill="none" strokeLinecap="round" /> : null;
    })}
    {star > 0 && <g transform={`translate(44,-4) scale(${star.toFixed(3)})`}><Piece d={star5(0, 0, 34)} fill="#FFC21F" flat marker={false} /></g>}
  </g>
);
const Desk: React.FC = () => (
  <g>
    {[1190, 1910].map((x) => <Piece key={x} d={rect(x, 800, x + 34, 1000)} fill="#9A5A2A" flat />)}
    <Piece d={rect(1170, 794, 1964, 900)} fill="#C67A3A"><path d="M1190,846 L1944,846 M1567,800 L1567,896" stroke="#9A5A2A" strokeWidth={5} /></Piece>
    <Piece d="M1196,734 L1938,734 L1976,804 L1158,804 Z" fill="#E8A05A" />
  </g>
);

// ---------------------------------------------------------------- the classroom (also the exam hall)
const Room: React.FC<{t: number; exam: boolean; board: string; board2: string}> = ({t, exam, board, board2}) => (
  <g>
    <rect x={-500} y={-300} width={3300} height={1200} fill={exam ? '#A9DCCB' : '#FFE47A'} />
    <rect x={-500} y={-300} width={3300} height={1200} fill="url(#mkbg)" />
    <Piece d={rect(-500, 700, 2800, 880)} fill={exam ? '#6FB8A2' : '#FFC24A'} flat />
    <Piece d={rect(-500, 870, 2800, 1500)} fill="#F0A458"><path d="M-500,950 L2800,950 M-500,1040 L2800,1040 M100,870 L20,1500 M900,870 L880,1500 M1700,870 L1740,1500 M2300,870 L2380,1500" stroke="#CF8038" strokeWidth={5} /></Piece>
    {/* blackboard */}
    <Piece d={rect(110, 200, 680, 620)} fill="#8A5A36" />
    <Piece d={rect(134, 224, 656, 596)} fill="#23614A" flat />
    <Piece d={rect(140, 616, 650, 634)} fill="#B87A45" flat marker={false} />
    <text x={395} y={420} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={150} fill="#FDFDF5">{board}</text>
    <text x={395} y={540} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={100} fill="#FFE47A">{board2}</text>
    {/* wall: clock, chart, window */}
    <Piece d={ell(930, 250, 66, 66)} fill="#FF5A2E" /><Piece d={ell(930, 250, 52, 52)} fill="#FFFDF4" flat marker={false}>
      <path d={`M930,250 L930,214 M930,250 L${(930 + 26 * Math.cos(t * 1.2)).toFixed(1)},${(250 + 26 * Math.sin(t * 1.2)).toFixed(1)}`} stroke="#1E1A1A" strokeWidth={6} strokeLinecap="round" />
    </Piece>
    {!exam && <Piece d={rect(1050, 170, 1240, 420)} fill="#FFFDF4" flat>
      <path d={ell(1100, 235, 26, 26)} fill="#FF3B30" /><path d="M1165,262 L1192,210 L1219,262 Z" fill="#2E6BF0" /><path d={rect(1076, 300, 1124, 348)} fill="#22B84F" /><path d={star5(1192, 326, 30)} fill="#FFC21F" />
      <path d="M1074,384 L1216,384" stroke="#C9C2AE" strokeWidth={6} />
    </Piece>}
    <Piece d={rect(1960, 150, 2320, 480)} fill="#FFFFFF" />
    <path d={rect(1984, 174, 2296, 456)} fill="url(#sky)" />
    <Piece d={ell(2220, 240, 36, 36)} fill="#FFD21F" flat marker={false} />
    <Piece d="M1984,456 L1984,410 Q2060,350 2140,400 Q2220,360 2296,410 L2296,456 Z" fill="#45CC5C" flat marker={false} />
    <Piece d={`${rect(2133, 174, 2147, 456)} ${rect(1984, 308, 2296, 322)}`} fill="#FFFFFF" flat marker={false} />
    <Piece d={rect(1936, 474, 2344, 500)} fill="#FF8A2A" flat />
  </g>
);

// ---------------------------------------------------------------- the school yard
const Yard: React.FC<{t: number; dull: number}> = ({t, dull}) => (
  <g>
    <rect x={-500} y={-400} width={3400} height={1500} fill="url(#sky)" />
    <rect x={-500} y={-400} width={3400} height={1500} fill="#8E9AAA" opacity={0.6 * dull} />
    <rect x={-500} y={-400} width={3400} height={1500} fill="url(#mkbg)" />
    {[[150, 150, 0.8], [1150, 110, 0.65]].map(([x, y, k], i) => <Cloud key={i} x={x + t * 6} y={y} k={k} c={dull > 0.5 ? '#D5DBE3' : '#FFFFFF'} />)}
    <Piece d="M-500,780 C-100,640 300,680 700,740 C1100,640 1700,650 2900,730 L2900,950 L-500,950 Z" fill="#7ED957" flat />
    {/* the school */}
    <Piece d={rect(1420, 430, 2300, 890)} fill="#FFC79A" />
    <Piece d="M1370,446 L1860,250 L2350,446 Z" fill="#F2413A" />
    <Piece d={rect(1500, 640, 1640, 890)} fill="#6B4226" flat />
    {[1720, 1920].map((x) => <Piece key={x} d={rect(x, 560, x + 120, 690)} fill="#2FB4FF" flat><path d={`M${x + 60},560 L${x + 60},690 M${x},625 L${x + 120},625`} stroke="#FFFFFF" strokeWidth={8} /></Piece>)}
    <text x={1570} y={570} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={72} fill="#8A2A1A">SCHOOL</text>
    <Piece d={`M-500,880 ${zig(-500, 2900, 880, 18, 90)} L2900,1600 L-500,1600 Z`} fill="#45CC5C" />
    <Piece d="M1470,884 L1670,884 Q1500,960 1000,1010 L700,1010 Q1300,950 1470,884 Z" fill="#E0A15C" flat />
    {/* tree with Kaaki's branch */}
    <Piece d="M480,930 C520,760 505,560 490,360 L620,360 C612,470 616,500 640,540 L770,552 L772,574 L622,584 C606,720 620,820 670,930 Z" fill="#8A5A36" />
    <Piece d={ell(370, 300, 190, 140)} fill="#1FAE45" /><Piece d={ell(730, 290, 190, 135)} fill="#1FAE45" /><Piece d={ell(550, 190, 260, 170)} fill="#178F3A" />
    {[[430, 250], [600, 150], [720, 280], [360, 340]].map(([x, y], i) => <path key={i} d={ell(x, y, 17, 19)} fill="#FF5A2E" />)}
  </g>
);

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const CUT = L[2].a + (L[2].cutAt ?? 0.88);                                // rewind inside the pause after "ఎందుకిలా?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const GRAB = L[3].e - 1.0, GROW1 = L[4].a + L[4].dur * 0.52;              // 1st copy -> small cloud
  const PUSH = L[5].a + 0.25, PULL = L[6].e - 0.75;                         // Ravi takes it back, Chintu pulls it again
  const PAGE = [L[7].a + 0.15, L[7].a + L[7].dur * 0.24];                   // 2nd and 3rd copy
  const GROW2 = L[7].a + L[7].dur * 0.5, GROW3 = L[7].a + L[7].dur * 0.78;
  const TIN = L[8].a - 0.7, WR0 = L[8].a + 0.25, WR1 = WR0 + 0.7;           // teacher walks in, writes TEST
  const PAP0 = L[8].e - 0.35, PAP1 = PAP0 + 0.5, PAP2 = PAP1 + 0.4, PAP3 = PAP2 + 0.55, PAP4 = PAP3 + 0.4;  // the paper flips up, covers, shows 0, drops
  const YARD = PAP1 + 0.04, WALK0 = PAP3, WALK1 = L[9].a + 1.75, RAIN = WALK1 + 0.35;
  const CROW0 = L[10].a - 0.95, CROW1 = L[10].a - 0.1, UP = L[10].e + 0.05, ROOM2 = UP + 0.6;
  const MEET = L[11].a + 0.05, GIVE = L[11].a + 0.55, FIX1 = GIVE + 0.45;   // the notebook goes back to Ravi
  const TO_T0 = L[11].e, TO_T1 = L[12].a + 0.1, SUM0 = L[12].a + 1.3, SUM1 = L[12].e - 0.2, FIX2 = L[12].e - 0.1;
  const HOP0 = L[12].e + 0.15, HOP1 = L[13].a + 0.45, POP = L[13].a + L[13].dur * 0.8;
  const TW0 = L[13].e - 0.1, TW1 = L[14].a + 0.45, STAR = L[14].a + 1.05;
  const TITLE = L[15].a + 0.3, CARD = L[16].a - 0.3, TAP = L[16].e - 0.5, FILL0 = CARD - 0.45;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, GRAB, GROW1, PUSH, PULL, PAGE, GROW2, GROW3, TIN, WR0, WR1, PAP0, PAP1, PAP2, PAP3, PAP4, YARD, WALK0, WALK1, RAIN, CROW0, CROW1, UP, ROOM2,
    MEET, GIVE, FIX1, TO_T0, TO_T1, SUM0, SUM1, FIX2, HOP0, HOP1, POP, TW0, TW1, STAR, TITLE, CARD, TAP, FILL0, END};
};

// ---------------------------------------------------------------- the film
const CX = 1370, RX = 1740, SEAT = 900, FLOOR = 1010, KS = 0.8, BK = 772;
export const CopyCloud: React.FC<CopyCloudProps> = ({lines, audio, title = 'కాపీ మేఘం'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const {CUT, HOLD0, HOLD1, TR0, TR1, GRAB, GROW1, PUSH, PULL, PAGE, GROW2, GROW3, TIN, WR0, WR1, PAP0, PAP1, PAP2, PAP3, PAP4, YARD, WALK0, WALK1, RAIN, CROW0, CROW1, UP, ROOM2,
    MEET, GIVE, FIX1, TO_T0, TO_T1, SUM0, SUM1, FIX2, HOP0, HOP1, POP, TW0, TW1, STAR, TITLE, CARD, TAP, FILL0, END} = actionTimes(L);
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

  const hook = t < CUT, yard = t >= YARD && t < ROOM2, late = t >= ROOM2;

  // ---- Chintu: where he is and what he does
  let cx = CX, cy = SEAT, front = false, walking = false, crouch = 0;
  if (yard) {
    front = true; cy = 960;
    cx = t < UP ? ip(t, WALK0, WALK1, 1600, 1040, Easing.linear) : ip(t, UP + 0.12, ROOM2, 1040, 1850, Easing.in(Easing.quad));
    walking = (t >= WALK0 && t < WALK1) || t >= UP + 0.12;
    crouch = kf(t, [[WALK1, 0], [WALK1 + 0.35, 78], [UP - 0.1, 78], [UP + 0.12, 0]]);
  } else if (late) {
    front = t < (HOP0 + HOP1) / 2; cy = FLOOR;
    if (t < TO_T0) { cx = ip(t, ROOM2, MEET, 560, 1050, Easing.out(Easing.quad)); walking = t < MEET; }
    else if (t < HOP0) { cx = ip(t, TO_T0, TO_T1, 1050, 1075); walking = t < TO_T1; }
    else { const u = ip(t, HOP0, HOP1, 0, 1, Easing.linear); cx = 1075 + (CX - 1075) * u; cy = FLOOR + (SEAT - FLOOR) * u - Math.sin(u * Math.PI) * 170; walking = u < 1; }
  }
  if (walking && !(late && t >= HOP0)) cy -= Math.abs(Math.sin(t * (t >= UP ? 14 : 9))) * 10;
  let rL = 8, rR = 8, cM: Mouth = 'smile', cLook: [number, number] = [0, 0], cB: Brows = 'normal', cTilt = 0, cHappy = false, sweat = 0, tear = 0, writing = false;
  if (hook) { cM = say('chintu', 'worried'); cB = 'worried'; sweat = (step % 10) / 10 + 0.05; cLook = t < L[1].a ? [0, 1] : [sw > 0 ? 1 : -1, 0.3]; cTilt = sw * 3; if (t >= L[1].a && t < L[1].e + 0.2) { rL = 150 + sw * 10; rR = 150 - sw * 10; } }
  else if (t < GRAB) { cM = say('chintu', 'grin'); cLook = [1, 0.4]; rR = 60 + sw * 10; cTilt = 4; }
  else if (t < GRAB + 0.45) { cM = say('chintu', 'grin'); cLook = [1, 0.6]; rR = 72; }
  else if (t < PUSH) { writing = true; cM = 'grin'; cLook = [flap ? 1 : -0.4, 1]; if (t >= GROW1 && t < GROW1 + 1.1) { cLook = [0, -1]; cB = 'up'; cM = 'o'; writing = false; } }
  else if (t < L[6].a) { cLook = [1, 0.2]; cM = 'frown'; cB = 'up'; }
  else if (t < PULL + 0.45) { cM = say('chintu', 'grin'); cB = 'cross'; cLook = [1, 0.4]; rR = t >= PULL - 0.25 ? 72 : 95 + sw * 14; cTilt = -5; }
  else if (t < GROW2) { writing = true; cM = 'grin'; cLook = [flap ? 1 : -0.4, 1]; }
  else if (t < YARD) { cM = t < GROW3 ? 'o' : 'worried'; cB = t < GROW3 ? 'up' : 'worried'; cLook = t < TIN ? [0, -1] : [-1, 0]; }
  else if (yard) {
    cB = 'worried'; cM = 'frown'; cLook = [-0.6, 0.9]; cTilt = 7;
    if (t >= RAIN && t < CROW1) tear = ((t - RAIN) * 0.5) % 1 + 0.01;
    if (t >= CROW0 + 0.4) { cLook = [-1, -0.7]; cTilt = -4; cB = t < L[10].a + 1 ? 'up' : 'normal'; cM = 'o'; }
    if (t >= L[10].e - 0.5) cM = 'smile';
    if (t >= UP + 0.1) { cHappy = false; cM = 'grin'; cLook = [1, 0]; cTilt = 6; rL = 40; rR = 40; }
  } else if (t < TO_T0) { cM = say('chintu', t < GIVE ? 'worried' : 'smile'); cB = t < FIX1 ? 'worried' : 'normal'; cLook = [1, 0]; rR = t < GIVE + 0.1 ? 62 : 25; }
  else if (t < HOP0) { cLook = t < SUM0 ? [-1, -0.5] : [-1, 0]; cM = say('chintu', t < FIX2 ? 'o' : 'grin'); cB = t < FIX2 ? 'up' : 'normal'; rL = t < L[12].e ? 74 + sw * 5 : 20; }
  else if (t < HOP1) { cM = 'grin'; rL = 60; rR = 60; }
  else if (t < POP) { writing = true; cLook = [flap ? 0.3 : -0.3, 1]; cM = 'smile'; }
  else if (t < TW1) { cHappy = true; cM = 'grin'; rL = 150 + sw * 12; rR = 150 - sw * 12; }
  else if (t < TITLE) { cLook = [-0.8, t < STAR + 0.4 ? 0.8 : -0.4]; cM = 'grin'; cHappy = t >= STAR + 0.5; }
  else { cHappy = !blink; cM = 'grin'; rR = 145 + sw * 20; }

  // ---- the question cloud
  const qk = hook ? 1.5 : kf(t, [[GROW1, 0], [GROW1 + 0.3, 0.5], [GROW2, 0.5], [GROW2 + 0.35, 1], [GROW3, 1], [GROW3 + 0.4, 1.5], [FIX1, 1.5], [FIX1 + 0.4, 1.05], [FIX2, 1.05], [FIX2 + 0.4, 0.6], [POP - 0.25, 0.6], [POP - 0.05, 0.75], [POP, 0]]);
  const wob = [GROW1, GROW2, GROW3].reduce((s, x) => s + (t >= x && t < x + 0.7 ? Math.sin((t - x) * 18) * 0.09 * (1 - (t - x) / 0.7) : 0), 0);
  const rain = yard ? kf(t, [[RAIN, 0], [RAIN + 0.3, 1], [L[10].e - 0.4, 1], [L[10].e, 0]]) : 0;
  const qx = cx + Math.sin(t * 1.6) * 8, qy = cy + crouch * KS - 452 - 50 * qk + Math.sin(t * 2.3) * 6;

  // ---- Ravi
  let rx = RX, ry = SEAT, rFront = false, rWalk = false;
  if (late) {
    const h0 = TO_T0 + 0.1, h1 = h0 + 0.65, u = ip(t, h0, h1, 0, 1, Easing.linear);
    rx = 1310 + (RX - 1310) * u; ry = FLOOR + (SEAT - FLOOR) * u - Math.sin(u * Math.PI) * 170; rFront = u < 0.5; rWalk = u > 0 && u < 1;
  }
  let vL = 8, vR = 8, vM: Mouth = say('ravi', 'smile'), vLook: [number, number] = [-1, 0], vB: Brows = 'normal', vHappy = false, vWrite = false;
  if (hook) { vWrite = true; vLook = [-0.2, 1]; }
  else if (t < GRAB) { vLook = [-1, 0.3]; if (t >= L[3].a + 0.6) vB = 'up'; }
  else if (t < PUSH) { vM = 'o'; vB = 'up'; vL = t < GRAB + 0.5 ? 60 : 8; vLook = [-1, 0.5]; }
  else if (t < PULL) { vB = 'worried'; vL = t < PUSH + 0.45 ? 70 : 30 + sw * 6; vM = say('ravi', 'frown'); }
  else if (t < YARD) { vB = 'worried'; vM = 'frown'; vLook = t >= GROW2 && t < TIN ? [-1, -0.8] : [-1, 0]; }
  else if (t < TO_T0) { vL = t >= GIVE - 0.2 ? 62 : 8; vHappy = t >= FIX1; vM = t >= FIX1 ? 'grin' : 'o'; }
  else if (t < POP) { vWrite = t >= HOP1; vLook = vWrite ? [-0.2, 1] : [-1, 0]; }
  else { vHappy = !blink; vM = 'grin'; vL = 146 + sw * 18; vR = 146 - sw * 18; }

  // ---- Lakshmi Teacher
  let tx: number | null = null, tL = 10, tR = 10, tM: Mouth = say('teacher', 'smile'), tHappy = false, tLook: [number, number] = [1, 0], tB: Brows = 'normal', tWalk = false;
  if (hook) { tx = 900; tM = 'smile'; tLook = [1, 0.3]; }
  else if (t >= TIN && t < YARD) { tx = ip(t, TIN, WR0, 860, 800); tWalk = t < WR0; tL = t < WR1 + 0.1 ? 146 + (t >= WR0 ? sw * 8 : 0) : 12; if (t > WR1 + 0.1) tR = 120 + sw * 6; tLook = t < WR1 ? [-1, -0.4] : [1, 0]; }
  else if (late) {
    tx = ip(t, TW0, TW1, 710, 1090); tWalk = t >= TW0 && t < TW1;
    if (t >= SUM0 - 0.2 && t < SUM1 + 0.1) { tL = 146 + sw * 8; tLook = [-1, -0.3]; tM = flap ? 'open' : 'smile'; }
    else if (t >= TW1 && t < STAR + 0.45) { tR = 84; tLook = [1, 0.7]; }
    else if (t >= STAR + 0.45) { tHappy = !blink && !talking('teacher') ? true : t > L[14].e; tR = t < TITLE ? 60 : 14; }
  }
  const showTeacher = tx !== null && !(t >= TIN && t < YARD && t < TIN + 0.02);

  // ---- books
  const slide = (x: number) => ip(t, x, x + 0.4, 0, 1);
  const near = hook ? 0 : t < PUSH ? slide(GRAB) : t < PULL ? 1 - slide(PUSH) : slide(PULL);
  const blueX = late ? 0 : RX - 30 - (RX - 30 - 1530) * near;
  const written = hook ? 0 : t < PAP0 ? kf(t, [[GRAB + 0.45, 0], [GROW1, 2], [PULL + 0.4, 2], [GROW2, 4], [GROW3, 6]]) : late ? kf(t, [[HOP1, 0], [POP, 6]]) : 0;
  const starK = t >= STAR + 0.3 ? ip(t, STAR + 0.3, STAR + 0.6, 0.4, 1, pop) : 0;
  const boardN = Math.round(ip(t, WR0, WR1, 0, 4, Easing.linear));
  const sum = '3 + 4 = 7', sumN = Math.round(ip(t, SUM0, SUM1, 0, sum.length, Easing.linear));

  // ---- camera
  const cam = hook ? {x: ip(t, 0, L[1].a + 0.8, 1480, 1400), y: ip(t, 0, L[1].a + 0.8, 560, 575), z: ip(t, 0, L[1].a + 0.8, 1.12, 1.42)}
    : yard ? {x: kf(t, [[YARD, 1130], [WALK0, 1130], [WALK1, 940]]), y: kf(t, [[YARD, 600], [WALK1, 590]]), z: kf(t, [[YARD, 1.08], [WALK1, 1.24]])}
    : late ? {x: kf(t, [[ROOM2, 1100], [MEET, 1180], [TO_T0, 1180], [TO_T1, 830], [HOP0, 830], [HOP1, 1540], [TW0 + 0.1, 1540], [TW1, 1290], [TITLE - 0.3, 1290], [TITLE + 0.5, 1440]]),
        y: kf(t, [[ROOM2, 600], [TO_T0, 600], [TO_T1, 610], [HOP0, 610], [HOP1, 580], [TITLE - 0.3, 590], [TITLE + 0.5, 520]]),
        z: kf(t, [[ROOM2, 1.2], [TO_T0, 1.2], [TO_T1, 1.28], [HOP0, 1.28], [HOP1, 1.5], [TW0 + 0.1, 1.5], [TW1, 1.36], [TITLE - 0.3, 1.36], [TITLE + 0.5, 1.02]])}
    : {x: kf(t, [[CUT, 1555], [L[4].a - 0.1, 1555], [L[4].a + 0.6, 1440], [L[5].a - 0.2, 1440], [L[5].a + 0.4, 1555], [L[7].a, 1555], [GROW2, 1470], [TIN, 1470], [WR0, 660], [PAP0 - 0.5, 660], [PAP0 + 0.1, 1380]]),
        y: kf(t, [[CUT, 600], [L[4].a, 600], [L[4].a + 0.6, 575], [L[5].a + 0.4, 600], [GROW2, 560], [GROW3, 540], [TIN, 540], [WR0, 590], [PAP0 - 0.5, 590], [PAP0 + 0.1, 640]]),
        z: kf(t, [[CUT, 1.32], [L[4].a, 1.32], [L[4].a + 0.6, 1.5], [L[5].a - 0.2, 1.5], [L[5].a + 0.4, 1.32], [GROW2, 1.3], [GROW3, 1.2], [TIN, 1.2], [WR0, 1.32], [PAP0 - 0.5, 1.32], [PAP0 + 0.1, 1.5]])};
  const camT = `translate(960,540) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${KS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} raiseL={rL} raiseR={rR} kick={walking ? kick(14) : 0} mouth={cM} look={cLook} brows={cB} crouch={crouch} tear={tear} sweat={sweat}
        tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
      {late && t < GIVE && <g transform="translate(176,-226) rotate(8)"><BlueBook /></g>}
    </g>
  );
  const raviEl = (
    <g transform={`translate(${rx.toFixed(1)},${ry.toFixed(1)}) scale(${KS}) ${jitO('ravi')}`}>
      <Kid s={RAVI} raiseL={vL} raiseR={vR} kick={rWalk ? kick(14) : 0} mouth={vM} look={vLook} brows={vB} happyEyes={vHappy} tilt={talking('ravi') ? (flap ? 3 : -3) : 0} />
    </g>
  );
  const teacherEl = showTeacher && (
    <g transform={`translate(${tx!.toFixed(1)},${(1000 - (tWalk ? Math.abs(Math.sin(t * 9)) * 9 : 0)).toFixed(1)}) scale(0.95) ${jitO('tch')}`}>
      <Teacher raiseL={tL} raiseR={tR} mouth={tM} brows={tB} look={tLook} happyEyes={tHappy} chalk={tL > 100} tilt={talking('teacher') ? (flap ? 2 : -2) : 0} />
    </g>
  );
  // forearm and pencil in front of the desk top
  const pen = (kx: number, bx: number, id: string) => {
    const hx = bx + Math.sin(step * 0.9 + id.length) * 22, hy = BK - 4 + (step % 2 ? 4 : -2), sx = kx + 56, sy = 716;
    const a = Math.atan2(hy - sy, hx - sx), n = [-Math.sin(a) * 11, Math.cos(a) * 11];
    return (
      <g key={id}>
        <Piece d={`M${sx + n[0]},${sy + n[1]} L${hx + n[0]},${hy + n[1]} L${hx - n[0]},${hy - n[1]} L${sx - n[0]},${sy - n[1]} Z`} fill={id === 'c' ? '#D9955F' : '#C98A58'} flat marker={false} />
        <Piece d={`M${hx - 14},${hy + 18} L${hx + 14},${hy - 46} L${hx + 24},${hy - 42} L${hx - 4},${hy + 22} Z`} fill="#FFC21F" flat marker={false} />
        <Piece d={ell(hx, hy, 17, 16)} fill={id === 'c' ? '#D9955F' : '#C98A58'} flat marker={false} />
      </g>
    );
  };
  const cloudEl = qk > 0.02 && <QCloud x={qx} y={qy} k={qk * (1 + wob)} rain={rain} t={t} sad={qk > 1.2} />;

  let crow: number[] | null = null, fast = false, flip = true;
  if (yard && t >= CROW0) {
    if (t < CROW1) { crow = quad(ease((t - CROW0) / (CROW1 - CROW0)), [-60, 60], [420, 620], [708, 516]); fast = true; } else crow = [708, 516];
  } else if (t >= TW0 && late) { crow = [2060, 432]; flip = false; }
  const crowEl = crow && (
    <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(${flip ? -0.8 : 0.8},0.8) ${jitO('crow', 2)}`}>
      <Crow wing={fast ? (step % 2 ? -40 : 30) : t >= TITLE ? (flap ? -50 : -20) : talking('kaaki') ? (flap ? -14 : 4) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} />
    </g>
  );

  const room = !yard && (
    <g transform={camT}>
      <Room t={t} exam={hook} board={hook ? 'TEST' : late ? '' : 'TEST'.slice(0, boardN)} board2={late ? sum.slice(0, sumN) : ''} />
      {crowEl}
      {!(late && t >= TW0) && teacherEl}
      {!front && chintuEl}
      {!rFront && raviEl}
      <Desk />
      {/* books on the desk */}
      {(hook || !late || t >= HOP1 - 0.2) && <g transform={`translate(1360,${BK})`}><OpenBook lines={written} star={starK} exam={hook} /></g>}
      <g transform={`translate(${RX + (hook || late ? -20 : 90)},${BK})`}>{hook ? <OpenBook lines={kf(t, [[0, 2], [CUT, 5]])} exam /> : null}</g>
      {!hook && !late && <g transform={`translate(${blueX.toFixed(1)},${(BK - 16 * Math.sin(near * Math.PI)).toFixed(1)})`}><BlueBook /></g>}
      {late && t >= FIX1 + 0.6 && <g transform={`translate(${RX - 30},${BK})`}><OpenBook lines={kf(t, [[HOP1, 1], [POP, 5]])} /></g>}
      {writing && pen(CX, 1350, 'c')}
      {vWrite && pen(RX, RX - 30, 'rv')}
      {PAGE.map((p, i) => t >= p && t < p + 0.5 ? (() => { const u = (t - p) / 0.5, q = quad(u, [1530, 740], [1450, 540], [1360, 740]); return <g key={i} transform={`translate(${q[0].toFixed(1)},${q[1].toFixed(1)}) rotate(${(-u * 220).toFixed(0)}) scale(0.7)`}><OpenBook lines={6} exam /></g>; })() : null)}
      {rFront && raviEl}
      {front && chintuEl}
      {late && t >= TW0 && teacherEl}
      {late && t >= GIVE && t < FIX1 + 0.6 && (() => { const u = ip(t, GIVE, FIX1, 0, 1, Easing.linear), q = quad(u, [1190, 829], [1195, 740], [1205, 812]); return <g transform={`translate(${q[0].toFixed(1)},${q[1].toFixed(1)}) scale(0.8)`}><BlueBook /></g>; })()}
      {t >= STAR && t < STAR + 0.3 && (() => { const u = (t - STAR) / 0.3, q = quad(u, [1290, 690], [1360, 600], [1404, BK - 4]); return <Piece d={star5(q[0], q[1], 34)} fill="#FFC21F" flat marker={false} />; })()}
      {[GROW1, GROW2, GROW3].map((x, i) => <Burst key={i} t={t} t0={x} x={CX} y={qy + 30} c={['#B4ACE6', '#FFFFFF', '#7A63C9']} n={8 + i * 2} size={0.8 + i * 0.3} />)}
      {[FIX1, FIX2].map((x, i) => <Burst key={`f${i}`} t={t} t0={x} x={qx} y={qy} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} size={1.1} />)}
      {cloudEl}
      <Burst t={t} t0={POP - 0.02} x={CX} y={410} c={['#B4ACE6', '#FFD21F', '#FF7FB0', '#8FD8FF']} n={16} size={1.7} />
      <Burst t={t} t0={STAR + 0.3} x={1404} y={BK - 10} c={['#FFD21F', '#FFFFFF']} n={10} size={0.7} />
    </g>
  );
  const yardEl = yard && (
    <g transform={camT}>
      <Yard t={t} dull={kf(t, [[YARD, 0.5], [RAIN, 1], [L[10].a + 1, 1], [L[10].e, 0.1]])} />
      {crowEl}
      {chintuEl}
      {cloudEl}
    </g>
  );
  const lonely = yard ? kf(t, [[WALK1, 0], [WALK1 + 0.6, 1], [CROW1, 1], [L[10].a + 1, 0]]) : 0;

  // ---- the exam paper: flips up off the desk, covers the screen (cut to the yard), shows its mark, drops away
  const paper = t >= PAP0 && t < PAP4 && (() => {
    const g = t < PAP1 ? ip(t, PAP0, PAP1, 0.13, 3.1, Easing.in(Easing.quad)) : ip(t, PAP1 + 0.08, PAP2, 3.1, 1);
    const fl = t < PAP1 ? Math.cos(ip(t, PAP0, PAP1, 0, Math.PI * 2, Easing.linear)) : 1;
    const px = 960, py = ip(t, PAP0, PAP1, 720, 540) + ip(t, PAP3, PAP4, 0, 1150, Easing.in(Easing.quad));
    const mark = ip(t, PAP2 - 0.05, PAP2 + 0.2, 0, 1, pop);
    return (
      <g transform={`translate(${px},${py.toFixed(1)}) scale(${(g * (Math.abs(fl) < 0.08 ? 0.08 : fl)).toFixed(3)},${g.toFixed(3)}) rotate(${ip(t, PAP3, PAP4, -4, -26).toFixed(1)})`}>
        <Piece d={rect(-360, -430, 360, 430)} fill="#FFFDF4">
          <path d="M-300,-250 L300,-250" stroke="#FF6A6A" strokeWidth={6} />
          {[-160, -60, 40, 140, 240, 340].map((y) => <path key={y} d={`M-300,${y} L300,${y}`} stroke="#A9C8E8" strokeWidth={5} />)}
        </Piece>
        {fl > 0 && <text x={-120} y={-290} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={120} fill="#26407A">TEST</text>}
        {mark > 0 && <g transform={`translate(200,-320) scale(${mark.toFixed(3)}) rotate(8)`}><path d={ell(0, 0, 76, 70)} fill="none" stroke="#E8262F" strokeWidth={11} /><text x={0} y={40} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={116} fill="#E8262F">0</text></g>}
      </g>
    );
  })();

  // ---- the gold star grows and becomes the end card
  const fill = ip(t, FILL0, CARD + 0.05, 0, 1, Easing.in(Easing.quad));
  const s0 = [960 + (1404 - cam.x) * cam.z, 540 + (BK - 4 - cam.y) * cam.z];
  const endCard = t >= FILL0 && (
    <g>
      {fill < 1 ? <Piece d={star5(s0[0] + (960 - s0[0]) * fill, s0[1] + (560 - s0[1]) * fill, 34 + 2700 * fill)} fill="#FFC21F" flat /> : (
        <g>
          <rect width={W} height={H} fill="#FFC21F" />
          <g transform={`rotate(${(t * 5).toFixed(1)} 960 420)`}>{Array.from({length: 12}).map((_, i) => <path key={i} transform={`rotate(${i * 30} 960 420)`} d="M960,420 L790,-1000 L1130,-1000 Z" fill="#FFD95A" />)}</g>
          <rect width={W} height={H} fill="url(#mkbg)" />
          <g transform={`translate(960,370) scale(${ip(t, CARD + 0.05, CARD + 0.4, 0.7, 1, pop).toFixed(3)}) rotate(${(Math.sin(t * 2) * 4).toFixed(1)})`}>
            <Piece d={star5(0, 0, 250)} fill="#FF8A1F" />
            <Line d="M-62,-30 Q-44,-54 -26,-30 M26,-30 Q44,-54 62,-30" w={11} /><Line d="M-54,24 Q0,82 54,24" w={11} />
          </g>
          {[[CHINTU, 330, 1], [RAVI, 1590, -1]].map(([s, x, d], i) => (
            <g key={i} transform={`translate(${x},${(1070 - Math.abs(Math.sin(t * 5 + i)) * 24).toFixed(1)}) scale(1.05) ${jitO(`e${i}`)}`}>
              <Kid s={s as KidStyle} raiseL={d === 1 ? 20 : 148 + sw * 16} raiseR={d === 1 ? 148 + sw * 16 : 20} mouth="grin" happyEyes={!blink} />
            </g>
          ))}
        </g>
      )}
    </g>
  );

  // ---- 'going back in time': paper clouds gather, cover the frame for 0.5 s, drift away onto the past
  const trOn = t >= TR0 && t < TR1;
  const k = t < HOLD0 ? ip(t, TR0, HOLD0, 0, 1) : t < HOLD1 ? 1 : ip(t, HOLD1, TR1, 1, 0);
  const ripple = 60 * k;
  const memoryTint = t >= CUT && t < YARD ? ip(t, HOLD1, HOLD1 + 2.0, 0.22, 0) : 0;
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
          {room}
          {yardEl}
        </g>
        {(hook || lonely > 0) && <rect width={W} height={H} fill="#3E4A5A" opacity={hook ? 0.1 : 0.17 * lonely} />}
        {memoryTint > 0 && <rect width={W} height={H} fill="#FFD9A0" opacity={memoryTint} />}
        {paper}
        {transition}
        <ChannelName tt={tReal} F={F} step={step} />
        {t >= TITLE && t < CARD + 0.05 && (
          <g transform={`translate(0,${ip(t, TITLE, TITLE + 0.5, -260, 0, Easing.out(Easing.back(1.6))).toFixed(1)}) ${jit('title', 1.5)}`}>
            <Piece d="M560,50 L1360,50 L1384,82 L1360,114 L1384,146 L1360,178 L560,178 L536,146 L560,114 L536,82 Z" fill="#FFF6DC" />
            <text x={960} y={150} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={84} fill="#E8262F" filter="url(#flat)">{title}</text>
          </g>
        )}
        {endCard}
        {t >= CARD && t < END + 1 && <FollowCard t={t} t0={CARD} tap={TAP} step={step} />}
        <rect width={W} height={H} filter="url(#paper)" />
        <rect width={W} height={H} fill="url(#vig)" />
      </svg>
      <PausedAudio audio={audio} F={F} lines={timeLines(lines)} />
    </AbsoluteFill>
  );
};
