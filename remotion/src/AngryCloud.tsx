// "కోపం మబ్బు" (The Angry Cloud) - daily story 2026-12-18, paper cut-out style of Chintu.tsx / LieBalloon.tsx / TrashMountain.tsx
// (same filters, palette, stop motion on twos). Timing is driven by props.lines: every action time comes from actionTimes(),
// mirrored in projects/DailyStories/2026-12-18/work/times.py, so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'pinky' | 'kaaki';
export type AngryLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number; marks?: number[]};
export type AngryCloudProps = {
  lines: AngryLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: AngryLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const angryCloudDuration = (p: AngryCloudProps) => {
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
  crouch?: number; tear?: number; sit?: boolean;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, back, sweat = 0, crouch = 0, tear = 0, sit}) => {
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

// ---------------------------------------------------------------- Pinky, 4 years old (feet at (0,0), head top near y=-470)
const PSK = '#E3A673', PINK = '#FF6FA8', HAIR = '#1E1A1A';
const pArm = (side: -1 | 1, raise: number) => [side * (62 + 110 * Math.sin((raise * Math.PI) / 180)), -250 + 110 * Math.cos((raise * Math.PI) / 180)];
const Doll: React.FC = () => (
  <g>
    {[-14, 14].map((x) => <Piece key={x} d={rect(x - 7, 34, x + 7, 74)} fill="#FFF0D6" flat marker={false} />)}
    <Piece d="M-16,-14 L16,-14 L34,44 L-34,44 Z" fill="#3FA9F5" flat />
    <Piece d={rect(-44, -10, -14, 4)} fill="#FFF0D6" flat marker={false} /><Piece d={rect(14, -10, 44, 4)} fill="#FFF0D6" flat marker={false} />
    <Piece d={ell(0, -44, 38, 34)} fill="#FF8A1F" flat marker={false} />
    <Piece d={ell(0, -38, 28, 27)} fill="#FFF0D6" flat marker={false}>
      <path d={ell(-10, -40, 4, 4) + ell(10, -40, 4, 4)} fill="#1E1A1A" /><path d="M-8,-27 Q0,-20 8,-27" stroke="#E8262F" strokeWidth={3.5} fill="none" />
    </Piece>
  </g>
);
type PinkyLook = {raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number; happyEyes?: boolean; back?: boolean; cry?: number; hug?: boolean};
const Pinky: React.FC<PinkyLook> = ({raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [-1, 0], brows = 'normal', tilt = 0, happyEyes, back, cry = 0, hug}) => {
  const rl = hug ? -44 : raiseL, rr = hug ? -44 : raiseR;
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 62} -250)`}>
      <Piece d={rect(side * 62 - 13, -250, side * 62 + 13, -146)} fill={PSK} flat />
      <Piece d={ell(side * 62, -142, 20, 20)} fill={PSK} flat marker={false} />
      <Piece d={ell(side * 62, -238, 25, 25)} fill="#FF9CC4" flat marker={false} />
    </g>
  );
  const h = pArm(1, rr);
  return (
    <g>
      {([-1, 1] as const).map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 28} -104)`}>
          <Piece d={rect(sd * 28 - 14, -106, sd * 28 + 14, -18)} fill={PSK} flat />
          <Piece d={ell(sd * 33, -12, 27, 13)} fill="#C2185B" flat marker={false} />
        </g>
      ))}
      {back && arm(-1, rl)}{back && arm(1, rr)}
      <Piece d="M-58,-266 Q0,-280 58,-266 L104,-88 Q0,-72 -104,-88 Z" fill={PINK}>
        {[[-34, -222], [28, -206], [-52, -140], [8, -150], [60, -128]].map(([x, y], i) => <path key={i} d={ell(x, y, 8, 8)} fill="#FFFFFF" opacity={0.85} />)}
        <path d="M-104,-88 Q0,-72 104,-88 L100,-106 Q0,-92 -100,-106 Z" fill="#FFFFFF" opacity={0.9} />
      </Piece>
      {hug && !back && <g transform="translate(0,-186) rotate(-7)"><Doll /></g>}
      {!back && arm(-1, rl)}{!back && arm(1, rr)}
      {!hug && <g transform={`translate(${h[0].toFixed(1)},${(h[1] + 40).toFixed(1)}) rotate(10) scale(0.85)`}><Doll /></g>}
      <g transform={`rotate(${tilt.toFixed(1)} 0 -280)`}>
        {[-1, 1].map((sd) => (
          <g key={sd}>
            <Piece d={ell(sd * 130, -420, 27, 46, sd * -32)} fill={HAIR} flat />
            <Piece d={`M${sd * 100},-446 l-20,-22 l2,42 Z M${sd * 100},-446 l22,-20 l-2,42 Z`} fill="#FF2D86" flat marker={false} />
            <Piece d={ell(sd * 100, -446, 9, 9)} fill="#FF9CC4" flat marker={false} />
          </g>
        ))}
        {[-94, 94].map((x) => <Piece key={x} d={ell(x, -362, 14, 19)} fill={PSK} flat marker={false} />)}
        <Piece d={ell(0, -370, 94, 92)} fill={back ? HAIR : PSK} />
        {!back && (
          <>
            <Piece d="M-99,-366 C-108,-486 108,-486 99,-366 C92,-410 74,-428 52,-432 Q26,-404 0,-430 Q-26,-404 -52,-432 C-74,-428 -92,-410 -99,-366 Z" fill={HAIR} />
            {[-36, 36].map((ex) => happyEyes || cry > 0 ? (
              <Line key={ex} d={cry > 0 ? `M${ex - 19},-366 Q${ex},-348 ${ex + 19},-366` : `M${ex - 19},-356 Q${ex},-380 ${ex + 19},-356`} w={7} />
            ) : (
              <Piece key={ex} d={ell(ex, -362, 24, 28)} fill="#FFFDF4" flat marker={false}>
                <path d={ell(ex + look[0] * 8, -360 + look[1] * 10, 13, 16)} fill="#1E1A1A" /><path d={ell(ex + look[0] * 8 - 4, -366 + look[1] * 10, 5, 5)} fill="#FFF" />
                <path d={`M${ex - 24},-376 l-8,-9 M${ex + 24},-376 l8,-9`} stroke="#1E1A1A" strokeWidth={4} />
              </Piece>
            ))}
            {!happyEyes && browsEl(brows, 34, -402)}
            <path d={ell(-62, -326, 15, 10)} fill="#FF5F7E" opacity={0.55} /><path d={ell(62, -326, 15, 10)} fill="#FF5F7E" opacity={0.55} />
            {mouthEl(mouth, -314, 0.9)}
            {cry > 0 && [-44, 44].map((ex, i) => { const u = (cry + i * 0.5) % 1; return <Piece key={ex} d={`M${ex},${(-346 + u * 66).toFixed(1)} q-10,17 0,26 q10,-9 0,-26 Z`} fill="#8FD8FF" flat marker={false} opacity={1 - u * 0.6} />; })}
          </>
        )}
      </g>
    </g>
  );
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

// ---------------------------------------------------------------- the angry cloud (middle at (0,0), half width 300)
const mix = (a: string, b: string, u: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16), v = Math.max(0, Math.min(1, u));
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * v).toString(16).padStart(2, '0')).join('')}`;
};
const CLOUD_D = 'M-222,96 C-330,104 -334,-28 -232,-42 C-244,-140 -118,-172 -72,-100 C-44,-190 92,-188 112,-100 C176,-158 280,-108 238,-34 C330,-22 318,104 226,96 Z';
const AngryCloud: React.FC<{k: number; dark: number; calm: number; step: number; rain?: boolean; t: number; shout?: boolean}> = ({k, dark, calm, step, rain, t, shout}) => {
  const c = calm > 0 ? mix('#FF3B30', '#FFE3E8', calm) : mix('#FF3B30', '#7A1430', dark);
  const lite = calm > 0 ? mix('#FF7A5A', '#FFFFFF', calm) : mix('#FF7A5A', '#A8284A', dark);
  const angry = calm < 0.5;
  return (
    <g transform={`scale(${k.toFixed(3)})`}>
      {rain && [-215, -170, -128, 128, 172, 216].map((x, i) => {
        const u = (t * 1.5 + random(`rn${i}`)) % 1;
        return <Piece key={x} d={`M${x},${(100 + u * 330).toFixed(0)} q-17,34 0,50 q17,-16 0,-50 Z`} fill="#2E8BE8" flat marker={false} opacity={1 - u * 0.7} />;
      })}
      {angry && [-1, 1].map((sd) => { const u = (step % 12) / 12; return <Piece key={sd} d={ell(sd * (300 + u * 60), -70 - u * 60, 24 - u * 10, 20 - u * 8)} fill={lite} flat marker={false} opacity={0.9 - u * 0.8} />; })}
      <Piece d={CLOUD_D} fill={c}><path d="M-196,-18 C-190,-106 -112,-126 -72,-66 C-36,-150 72,-146 100,-66 C140,-106 196,-92 204,-34 C120,-74 -110,-70 -196,-18 Z" fill={lite} opacity={0.55} /></Piece>
      {[-62, 62].map((x) => <Piece key={x} d={ell(x, -4, 25, angry ? 23 : 27)} fill="#FFFDF4" flat marker={false}><path d={ell(x, 4, 12, 13)} fill="#1E1A1A" /></Piece>)}
      {angry ? <><Line d="M-104,-48 L-32,-18" w={15} /><Line d="M104,-48 L32,-18" w={15} /></> : <><Line d="M-88,-40 Q-62,-54 -38,-44" w={10} /><Line d="M88,-40 Q62,-54 38,-44" w={10} /></>}
      {angry
        ? <Piece d={shout ? ell(0, 58, 46, 26) : 'M-46,68 Q0,34 46,68 L38,78 Q0,52 -38,78 Z'} fill="#4A0E1C" flat marker={false}>{shout && <path d="M-34,44 L-22,56 L-10,40 L0,54 L10,40 L22,56 L34,44 Z" fill="#FFFFFF" />}</Piece>
        : <Line d={calm > 0.75 ? 'M-30,48 Q0,72 30,48' : 'M-26,58 L26,58'} w={9} />}
    </g>
  );
};

// ---------------------------------------------------------------- set 1: the living room (left) and Pinky's corner (right of the door post)
const CH = 1000, CH2 = 1290, CH3 = 2130, PTAB = 1580, PCAR = 1490, PBACK = 1720, PC = 2480, FY = 960, POST = 1980, TTOP = 800;
const SILL = [520, 502];
const Room: React.FC<{sunny: number}> = ({sunny}) => (
  <g>
    <Piece d={rect(-500, -300, 2010, 900)} fill="#8FE0D0"><path d={rect(-500, -300, 2010, 900)} fill="url(#mkbg)" /></Piece>
    <Piece d={rect(2000, -300, 3700, 900)} fill="#FFC2DA"><path d={rect(2000, -300, 3700, 900)} fill="url(#mkbg)" /></Piece>
    {/* the window: Kaaki lands on the sill */}
    <Piece d={rect(170, 170, 610, 540)} fill="#8A5A36"><path d={rect(194, 194, 586, 516)} fill="#8FD8FF" /><path d={ell(300, 300, 44, 44)} fill="#FFD21F" /><path d="M194,516 L194,440 Q290,380 380,440 Q480,370 586,430 L586,516 Z" fill="#45CC5C" /><path d={rect(384, 194, 396, 516)} fill="#8A5A36" /></Piece>
    <Piece d="M140,146 L270,146 Q262,360 160,560 L140,560 Z M640,146 L520,146 Q528,330 620,470 L640,470 Z" fill="#FF8A2A" flat />
    <Piece d={rect(110, 534, 670, 564)} fill="#A86E30" flat />
    {/* sofa */}
    <Piece d="M560,640 Q560,600 600,600 L1240,600 Q1280,600 1280,640 L1280,850 L560,850 Z" fill="#7A5AE0" />
    <Piece d={rect(600, 742, 1240, 842)} fill="#9A7CF2" flat><path d="M920,744 L920,840" stroke="#6A4AD0" strokeWidth={6} /></Piece>
    {[545, 1235].map((x) => <Piece key={x} d={`M${x},690 Q${x + 30},660 ${x + 60},690 L${x + 60},872 L${x},872 Z`} fill="#6A4AD0" flat />)}
    {/* pictures */}
    <Piece d={rect(1500, 210, 1740, 400)} fill="#FFFFFF" flat><path d="M1520,382 L1590,290 L1640,340 L1680,300 L1722,382 Z" fill="#22B84F" /><path d={ell(1690, 256, 20, 20)} fill="#FF8A1F" /></Piece>
    {/* Pinky's corner: paper stars, doll house, little bed */}
    {[[2130, 200], [2330, 130], [2700, 210], [2900, 130], [3050, 260], [2560, 90]].map(([x, y], i) => <Piece key={i} d={`M${x},${y - 32} l9,22 l24,2 l-18,16 l6,24 l-21,-13 l-21,13 l6,-24 l-18,-16 l24,-2 Z`} fill={['#FFD21F', '#FFFFFF', '#FF7FB0'][i % 3]} flat marker={false} />)}
    <Piece d={rect(2790, 640, 3050, 880)} fill="#FFF6DC"><path d={rect(2820, 670, 2900, 750)} fill="#8FD8FF" /><path d={rect(2940, 670, 3020, 750)} fill="#8FD8FF" /><path d={rect(2880, 780, 2960, 880)} fill="#FF8A1F" /></Piece>
    <Piece d="M2760,650 L2920,520 L3080,650 Z" fill="#FF4F6D" flat />
    {/* floor, skirting, rugs, door post */}
    <Piece d={rect(-500, 852, 3700, 878)} fill="#FFFFFF" flat />
    <Piece d={rect(-500, 872, 3700, 1500)} fill="#F0A458">{Array.from({length: 17}).map((_, i) => <path key={i} d={`M${-400 + i * 250},874 L${-520 + i * 266},1500`} stroke="#C98240" strokeWidth={6} />)}</Piece>
    <Piece d={ell(1090, 985, 560, 52)} fill="#2FA8F0" flat><path d={ell(1090, 985, 470, 38)} fill="#8FD8FF" /></Piece>
    <Piece d={ell(2390, 985, 420, 48)} fill="#FF6FA8" flat><path d={ell(2390, 985, 340, 34)} fill="#FFE3EE" /></Piece>
    <Piece d={rect(POST, -300, POST + 46, 900)} fill="#A86E30" />
    {sunny > 0 && <g opacity={sunny * 0.5}>{[0, 1, 2].map((i) => <path key={i} d={`M${2050 + i * 230},-300 l110,0 l420,1300 l-190,0 Z`} fill="#FFF3A8" opacity={0.6} />)}</g>}
  </g>
);
const Table: React.FC = () => (
  <g>
    <Piece d={rect(1215, TTOP + 16, 1243, 938)} fill="#B8622A" flat /><Piece d={rect(1427, TTOP + 16, 1455, 938)} fill="#B8622A" flat />
    <Piece d={rect(1185, TTOP, 1485, TTOP + 26)} fill="#E8893A" />
  </g>
);

// ---------------------------------------------------------------- set 2: the terrace in the evening
const TC = 470, TP = 745, TKITE = [1440, 370];
const Terrace: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect x={-300} y={-300} width={2700} height={1500} fill="url(#eve)" /><rect x={-300} y={-300} width={2700} height={1500} fill="url(#mkbg)" />
    <g transform={`translate(1130,610) rotate(${(t * 8).toFixed(1)})`}>
      {Array.from({length: 12}).map((_, i) => <g key={i} transform={`rotate(${i * 30})`}><Piece d="M-13,-124 L0,-176 L13,-124 Z" fill="#FFB81C" flat marker={false} /></g>)}
      <Piece d={ell(0, 0, 108, 108)} fill="#FFD21F" />
    </g>
    {[[260, 250, 0.7], [760, 190, 0.6], [1660, 200, 0.75]].map(([x, y, k], i) => <Cloud key={i} x={x + t * (4 + i)} y={y} k={k} c="#FFF0E0" />)}
    <Piece d="M-300,800 L-300,700 L-60,700 L-60,640 L140,640 L140,720 L380,720 L380,660 L560,660 L560,730 L800,730 L800,670 L980,670 L980,740 L1240,740 L1240,650 L1460,650 L1460,720 L1700,720 L1700,630 L1900,630 L1900,710 L2400,710 L2400,900 L-300,900 Z" fill="#E88A6A" flat>
      {[[0, 680], [60, 680], [430, 700], [860, 710], [1300, 690], [1370, 690], [1760, 680], [1830, 680]].map(([x, y], i) => <path key={i} d={rect(x, y, x + 28, y + 34)} fill="#FFE47A" />)}
    </Piece>
    <Piece d={rect(-300, 770, 2400, 900)} fill="#FFF0D6">{Array.from({length: 27}).map((_, i) => <path key={i} d={rect(-270 + i * 100, 806, -224 + i * 100, 872)} fill="#E8B98A" />)}</Piece>
    <Piece d={rect(-300, 752, 2400, 786)} fill="#FF8A5A" flat />
    <Piece d={rect(-300, 884, 2400, 1500)} fill="#D9743F">{[930, 990, 1060].map((y) => <path key={y} d={`M-300,${y} L2400,${y}`} stroke="#B95A2A" strokeWidth={5} />)}{Array.from({length: 13}).map((_, i) => <path key={`v${i}`} d={`M${-200 + i * 200},886 L${-340 + i * 226},1500`} stroke="#B95A2A" strokeWidth={5} />)}</Piece>
    {/* the stair room they come out of */}
    <Piece d={rect(-300, 330, 210, 900)} fill="#8FE0D0" /><Piece d={rect(-300, 306, 240, 346)} fill="#2FA88F" flat />
    <Piece d={rect(-30, 470, 160, 898)} fill="#5B3A29" flat />
    {[1690, 1840].map((x, i) => <g key={x}><Piece d={`M${x - 48},905 L${x + 48},905 L${x + 60},820 L${x - 60},820 Z`} fill="#C2542A" flat />{[-34, 0, 34].map((d) => <Line key={d} d={`M${x + d * 0.6},822 Q${x + d},780 ${x + d * 1.4},750`} w={8} c="#178F3A" />)}{[-48, 0, 48].map((d) => <Piece key={d} d={ell(x + d, 742, 20, 20)} fill={i ? '#FFD21F' : '#FF4F6D'} flat marker={false} />)}</g>)}
  </g>
);

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const mk = (i: number, f: number[]) => (L[i].marks ?? f.map((x) => x * L[i].dur)).map((x) => L[i].a + x);
  const CUT = L[1].a + (L[1].cutAt ?? 0.75);              // rewind, in the pause after "ఎందుకు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const PIN0 = CUT + 0.6, PIN1 = L[2].a - 0.05;           // Pinky comes in
  const SN1 = L[3].a + 0.08, G1 = L[4].a + 0.6;           // crayons snatched, the cloud pops up
  const SN2 = L[6].a + 0.08, G2 = L[7].a + 0.25;          // car snatched, the cloud swells
  const BK0 = L[7].a + 1.4, BUMP = L[7].a + 2.2;          // she steps back and bumps the kite, it tips into her hands
  const G3 = L[8].a + 0.7, SN3 = L[8].a + 1.5;            // kite snatched, the cloud turns dark
  const BOLT = L[9].a + 0.05, CRY0 = L[9].a + 0.85, CRY1 = L[9].e + 0.25;
  const BACK0 = L[9].a + 1.7, BACK1 = L[9].e + 0.45;      // he goes back to his toys and sits
  const CROW_IN = L[11].a - 0.9, PERCH = L[11].a - 0.05;
  const PICK = L[11].e - 0.35, WALK0 = L[11].e + 0.1, WALK1 = L[12].a + 1.25, TURN = L[12].a + 0.95;
  const GV1 = L[12].a + 1.95;
  const [GV2, GV3] = mk(13, [0.12, 0.55]);
  const FIX = [GV1 + 0.3, GV2 + 0.4, GV3 + 0.35];
  const [MELT, SMILE] = mk(14, [0.2, 0.58]);
  const RUN2 = L[14].e - 0.45, TERR = L[14].e + 0.3;      // off to the terrace
  const TITLE = L[16].a + 0.3, CARD = L[17].a - 0.3, TAP = L[17].e - 0.5;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, PIN0, PIN1, SN1, G1, SN2, G2, BK0, BUMP, G3, SN3, BOLT, CRY0, CRY1, BACK0, BACK1, CROW_IN, PERCH, PICK, WALK0, WALK1, TURN, GV1, GV2, GV3, FIX, MELT, SMILE, RUN2, TERR, TITLE, CARD, TAP, END};
};

// ---------------------------------------------------------------- the film
export const AngryCloudFilm: React.FC<AngryCloudProps> = ({lines, audio, title = 'కోపం మబ్బు'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const T = actionTimes(L);
  const {CUT, HOLD0, HOLD1, TR0, TR1, PIN0, PIN1, SN1, G1, SN2, G2, BK0, BUMP, G3, SN3, BOLT, CRY0, CRY1, BACK0, BACK1, CROW_IN, PERCH, PICK, WALK0, WALK1, TURN, GV1, GV2, GV3, FIX, MELT, SMILE, RUN2, TERR, TITLE, CARD, TAP, END} = T;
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
  const kick = (amp: number) => (step % 2 ? amp : -amp);
  const blink = step % 40 < 2;
  const hook = t < CUT, terr = t >= TERR;
  const lin = (x: number) => x;

  // ---- Chintu
  const KS = 0.95;
  const cx = terr ? ip(t, TERR, TERR + 0.7, 120, TC, Easing.out(Easing.quad))
    : hook ? CH : kf(t, [[L[8].a - 0.1, CH], [L[8].a + 0.45, CH2], [BACK0, CH2], [BACK1, CH], [WALK0, CH], [WALK1, CH3], [RUN2, CH3], [RUN2 + 0.85, CH3 + 1300]]);
  const cWalk = terr ? t < TERR + 0.7 : !hook && ((t >= L[8].a - 0.1 && t < L[8].a + 0.45) || (t >= BACK0 && t < BACK1) || (t >= WALK0 && t < WALK1) || t >= RUN2);
  const sitU = terr ? 0 : hook ? 1 : kf(t, [[BACK1, 0], [BACK1 + 0.3, 1], [PICK, 1], [PICK + 0.3, 0]]);
  const crouch = 104 * sitU;
  const stomp = t >= SN1 && t < L[3].e || t >= SN2 && t < L[6].e || t >= L[8].a && t < L[8].e;
  const cy = FY - (cWalk ? Math.abs(Math.sin(t * 13)) * 12 : 0) - (stomp && step % 4 < 2 ? 9 : 0);
  const sw = Math.sin(step * 0.55);
  let rL = 8, rR = 8, cM: Mouth = 'smile', cLook: [number, number] = [1, 0.2], cB: Brows = 'normal', cTilt = 0, cHappy = false, tear = 0;
  if (hook) { rL = -14; rR = -14; cM = 'frown'; cB = 'worried'; cLook = [t > L[0].a + 2.2 ? 1 : 0, 0.7]; cTilt = 6; }
  else if (terr) {
    rR = t < TERR + 0.7 ? 40 : 128 + Math.sin(t * 5) * 8; rL = 20; cM = 'grin'; cLook = [1, t > TERR + 1 && !talking('pinky') ? -0.8 : 0.3]; cHappy = t >= L[15].a + 0.6 && !(t > TITLE && blink);
    if (t >= CARD) { rL = 145 + sw * 22; }
  }
  else if (t < SN1) { cM = 'smile'; cLook = [t >= PIN0 + 0.5 ? 1 : 0.6, 0.2]; if (t < PIN1) { rR = 40 + sw * 10; } if (t >= L[2].a + 1.2) { cB = 'cross'; cM = 'frown'; } }
  else if (t < L[4].e) { rL = 118; rR = talking('chintu') ? 70 + (flap ? 14 : 0) : 14; cB = 'cross'; cM = say('chintu', 'frown'); cTilt = talking('chintu') ? 5 : -4; if (t >= G1) cLook = [0, -0.4]; }
  else if (t < SN2) { rL = t < L[4].e + 0.45 ? 70 : 12; cB = 'cross'; cM = 'frown'; cLook = [1, 0.4]; }
  else if (t < L[7].e) { rL = 118; rR = talking('chintu') ? 84 + (flap ? 16 : 0) : 14; cB = 'cross'; cM = say('chintu', 'frown'); cTilt = talking('chintu') ? 7 : -4; }
  else if (t < BACK0) { rL = t >= SN3 ? 118 : 60 + (flap ? 14 : 0); rR = t < L[8].e + 0.2 ? 92 + (flap ? 14 : 0) : 20; cB = t >= BOLT + 0.5 ? 'up' : 'cross'; cM = t >= BOLT + 0.5 ? 'o' : say('chintu', 'strain'); cTilt = 6; }
  else if (t < CROW_IN + 0.4) { rL = t < BACK1 ? 60 : -14; rR = t < BACK1 ? 8 : -14; cB = 'worried'; cM = say('chintu', 'frown', 'worried'); cLook = [t > L[10].a ? 0.2 : 1, 0.8]; cTilt = 6; tear = t >= L[10].a + 0.3 ? ((t - L[10].a) * 0.55) % 1 + 0.01 : 0; }
  else if (t < PICK) { rL = -14; rR = -14; cB = t < PERCH + 1 ? 'up' : 'worried'; cM = t > L[11].a + 2 ? 'smile' : 'o'; cLook = [-1, -0.6]; cTilt = -7; }
  else if (t < GV1) { rL = 62; rR = 72; cB = 'worried'; cM = say('chintu', 'smile'); cLook = [1, 0.2]; cTilt = talking('chintu') ? 4 : 0; }
  else if (t < RUN2) { rL = t < GV3 ? 62 : 14; rR = t < GV1 + 0.5 ? 78 : t < GV3 ? 40 : 70; cM = say('chintu', t > MELT ? 'grin' : 'smile'); cLook = [1, 0.4]; if (t > MELT) { cHappy = t >= MELT + 0.8; cLook = [0.2, t < MELT + 0.8 ? -1 : 0.3]; rL = 110 + sw * 14; } }
  else { cHappy = true; cM = 'grin'; rR = 70; rL = 60; }
  const cHand = (side: -1 | 1, raise: number): number[] => [cx + KS * side * (70 + 125 * Math.sin((raise * Math.PI) / 180)), cy + KS * (-285 + crouch + 125 * Math.cos((raise * Math.PI) / 180))];
  const lh = cHand(-1, rL), rh = cHand(1, rR);

  // ---- Pinky
  const PS = 0.76;
  const px = terr ? ip(t, TERR, TERR + 0.7, 330, TP, Easing.out(Easing.quad))
    : hook ? PC : kf(t, [[PIN0, 2120], [PIN1, PTAB], [SN1, PTAB], [SN1 + 0.3, PTAB + 50], [L[5].a - 0.15, PTAB + 50], [L[5].a + 0.4, PCAR], [SN2, PCAR], [SN2 + 0.25, PCAR + 45], [BK0, PCAR + 45], [BUMP, PBACK], [SN3, PBACK], [SN3 + 0.25, PBACK + 40], [CRY0, PBACK + 40], [CRY1, PC], [RUN2, PC], [RUN2 + 0.85, PC + 1300]]);
  const pWalk = terr ? t < TERR + 0.7 : !hook && ((t >= PIN0 && t < PIN1) || (t >= L[5].a - 0.15 && t < L[5].a + 0.4) || (t >= BK0 && t < BUMP) || (t >= CRY0 && t < CRY1) || t >= RUN2);
  const joy = (t >= SMILE && t < RUN2) || (terr && t >= L[15].e - 0.6 && t < TITLE);
  const py = FY - (pWalk ? Math.abs(Math.sin(t * 15)) * 12 : 0) - (joy ? Math.abs(Math.sin(t * 9)) * 26 : 0);
  let P: PinkyLook = {}, pT = talking('pinky');
  if (hook) P = {back: true, raiseL: 6, raiseR: 10, tilt: 7};
  else if (terr) P = {mouth: say('pinky', 'grin'), raiseL: t >= TERR + 0.7 && t < TITLE ? 62 : 40, raiseR: t >= CARD ? 130 + sw * 16 : 14, happyEyes: !pT || flap, look: [-1, -0.4], tilt: -6};
  else if (t < SN1) P = {mouth: say('pinky', 'smile'), raiseL: t >= L[2].a + 0.5 ? 78 : 14, look: [-1, t < L[2].a + 1 ? -0.4 : 0.2], brows: 'up', tilt: -3};
  else if (t < L[5].a - 0.15) P = {mouth: t < L[4].a ? 'o' : 'frown', raiseL: 24, brows: 'worried', look: t >= G1 && t < G1 + 1 ? [-1, -0.9] : [-1, -0.2], tilt: 4};
  else if (t < SN2) P = {mouth: say('pinky', 'smile'), raiseL: t >= L[5].a + 0.3 ? 82 : 14, look: [-1, 0], brows: 'worried', tilt: -4};
  else if (t < BUMP) P = {hug: true, mouth: t < G2 ? 'o' : 'worried', brows: 'worried', look: [-1, -0.7], tilt: 5};
  else if (t < SN3) P = {raiseL: 62, mouth: t < L[8].a + 0.2 ? 'o' : 'worried', brows: 'worried', look: t < L[8].a ? [-1, 0.8] : [-1, -0.4], tilt: -3};
  else if (t < BOLT + 0.3) P = {hug: true, mouth: 'worried', brows: 'worried', look: [-1, -0.6], tilt: 5};
  else if (t < CRY1) P = {hug: true, mouth: flap ? 'open' : 'worried', brows: 'worried', cry: ((t - BOLT) * 0.9) % 1 + 0.01, tilt: flap ? 5 : -2};
  else if (t < TURN) P = {back: true, raiseL: 6, raiseR: 10, tilt: 7};
  else if (t < GV1 + 0.1) P = {hug: t < GV1 - 0.35, raiseL: 60, mouth: 'worried', brows: 'worried', look: [-1, -0.3], tilt: 3};
  else if (t < MELT) P = {raiseL: t < GV2 - 0.05 ? 66 : t < GV3 ? 20 : 76, mouth: t < FIX[0] + 0.2 ? 'o' : 'smile', brows: t < FIX[1] ? 'up' : 'normal', look: [-1, t >= GV2 && t < GV3 ? 0.9 : 0]};
  else if (t < RUN2) P = {raiseL: 76, mouth: t < SMILE ? 'o' : 'grin', happyEyes: t >= SMILE, brows: 'up', look: [-1, t < SMILE ? -1 : 0], tilt: t >= SMILE ? (flap ? 5 : -5) : 0};
  else P = {raiseL: 76, raiseR: 60, mouth: 'grin', happyEyes: true};
  const ph = (raise = P.raiseL ?? 8): number[] => { const h = pArm(-1, raise); return [px + PS * h[0], py + PS * h[1]]; };

  // ---- the three things
  const arc = (t0: number, d: number, a: number[], b: number[], h = 120) => { const u = Math.min(1, (t - t0) / d); return quad(ease(u), a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h], b); };
  const held = (h: number[], dy = 24): number[] => [h[0], h[1] + dy];
  const FC = [800, 966], FCAR = [660, 966], FK = [1235, 872];
  const PUT1 = L[4].e, PUT2 = L[7].e - 0.1, PUT3 = BACK0 + 0.1;
  let cr: number[], car: number[], kt: number[], kr = 0;
  if (hook) { cr = FC; car = FCAR; kt = FK; kr = 16; }
  else {
    cr = t < SN1 ? [1410, TTOP + 2] : t < SN1 + 0.28 ? arc(SN1, 0.28, [1410, TTOP], held(lh), -200) : t < PUT1 ? held(lh) : t < PUT1 + 0.3 ? arc(PUT1, 0.3, held(lh), FC, 30)
      : t < PICK ? FC : t < PICK + 0.35 ? arc(PICK, 0.35, FC, held(rh), -200) : t < GV1 ? held(rh) : t < GV1 + 0.3 ? arc(GV1, 0.3, held(rh), held(ph()), 70) : t < GV2 - 0.1 ? held(ph()) : t < GV2 + 0.2 ? arc(GV2 - 0.1, 0.3, held(ph(66)), [2600, 968], 20) : [2600, 968];
    car = t < L[5].a + 0.6 ? [1270, TTOP + 2] : t < SN2 ? [1270 + ip(t, L[5].a + 0.6, L[5].a + 1.2, 0, 40), TTOP + 2] : t < SN2 + 0.28 ? arc(SN2, 0.28, [1310, TTOP], held(lh), -200) : t < PUT2 ? held(lh) : t < PUT2 + 0.3 ? arc(PUT2, 0.3, held(lh), FCAR, 30)
      : t < GV2 ? [Math.max(FCAR[0], t >= WALK0 ? cx - 260 : 0), FCAR[1]] : [ip(t, GV2, GV2 + 0.45, CH3 - 260, 2320), 974];
    const bumpU = ip(t, BUMP - 0.1, BUMP + 0.3, 0, 1, Easing.in(Easing.quad));
    if (t < SN3) { const h = ph(62); kt = [1835 + (h[0] - 1835) * bumpU, 800 + (h[1] - 800) * bumpU]; kr = 14 - 22 * bumpU; }
    else if (t < SN3 + 0.28) { kt = arc(SN3, 0.28, ph(62), lh, -100); kr = -8; }
    else if (t < PUT3) { kt = lh; kr = -14; }
    else if (t < PUT3 + 0.35) { kt = arc(PUT3, 0.35, lh, FK, 20); kr = ip(t, PUT3, PUT3 + 0.35, -14, 16); }
    else if (t < PICK) { kt = FK; kr = 16; }
    else if (t < PICK + 0.35) { kt = arc(PICK, 0.35, FK, lh, -160); kr = -10; }
    else if (t < GV3) { kt = lh; kr = -14 + sw * 4; }
    else { const m = [cx + 195, 745]; kt = t < GV3 + 0.35 ? arc(GV3, 0.35, lh, m, -160) : m; kr = t >= SMILE ? sw * 6 : 0; if (t > RUN2) kt = [cx + 195, 745 - Math.abs(Math.sin(t * 13)) * 12]; }
  }
  const kiteFly = ip(t, TERR + 0.5, TERR + 1.7, 0, 1, Easing.out(Easing.quad));

  // ---- the cloud over his head
  const cloudK = hook ? 0.92 : kf(t, [[G1, 0], [G1 + 0.35, 0.42], [G2, 0.42], [G2 + 0.45, 0.68], [G3, 0.68], [G3 + 0.6, 0.95], [FIX[0], 0.95], [FIX[0] + 0.4, 0.66], [FIX[1], 0.66], [FIX[1] + 0.4, 0.46], [FIX[2], 0.46], [FIX[2] + 0.4, 0.3], [MELT, 0.3], [MELT + 0.45, 0.42], [MELT + 0.75, 0]]);
  const pulse = [G1, G2, G3, BOLT].reduce((s, x) => s + (t >= x && t < x + 0.6 ? Math.sin(((t - x) / 0.6) * Math.PI * 2.5) * 0.12 : 0), 0);
  const dark = hook ? 1 : kf(t, [[G3, 0], [G3 + 0.7, 1], [FIX[0], 1], [FIX[0] + 0.4, 0]]);
  const calm = hook ? 0 : kf(t, [[FIX[0], 0], [FIX[0] + 0.4, 0.2], [FIX[1], 0.2], [FIX[1] + 0.4, 0.55], [FIX[2], 0.55], [FIX[2] + 0.4, 0.85], [MELT, 0.85], [MELT + 0.4, 1]]);
  const cloudY = cy - KS * (540 - crouch) - 100 * cloudK - 12 + Math.sin(t * 2.4) * 7 - ip(t, MELT, MELT + 0.75, 0, 70);
  const lonely = hook ? 0.8 : kf(t, [[BOLT + 0.6, 0], [BACK1 + 0.2, 1], [CROW_IN, 1], [L[11].a + 1, 0.4], [FIX[0], 0.3], [FIX[2], 0]]);
  const boltOn = !hook && ((t >= BOLT && t < BOLT + 0.14) || (t >= BOLT + 0.24 && t < BOLT + 0.42));
  const flash = hook ? 0 : Math.max(kf(t, [[BOLT - 0.01, 0], [BOLT, 0.75], [BOLT + 0.2, 0.1], [BOLT + 0.24, 0.5], [BOLT + 0.55, 0]]), 0);

  // ---- Kaaki
  let crow: number[] | null = null, wingFast = false;
  if (terr) crow = [1230, 706];
  else if (!hook && t >= CROW_IN && t < WALK0 + 2.5) { if (t < PERCH) { crow = quad(ease((t - CROW_IN) / (PERCH - CROW_IN)), [230, 90], [300, 420], SILL); wingFast = true; } else crow = SILL; }

  // ---- camera
  let cam = hook
    ? {x: kf(t, [[0, 1060], [L[0].a + 2.0, 1080], [L[0].a + 3.0, 1750], [CUT, 1740]]), y: kf(t, [[0, 640], [L[0].a + 2, 630], [L[0].a + 3, 560]]), z: kf(t, [[0, 1.3], [L[0].a + 2.0, 1.36], [L[0].a + 3.0, 1.0], [CUT, 1.03]])}
    : {
      x: kf(t, [[CUT, 1330], [L[3].a, 1300], [L[4].a, 1260], [BK0, 1290], [BUMP, 1420], [CRY0, 1440], [CRY1 - 0.1, 1700], [CRY1 + 0.7, 960], [CROW_IN - 0.1, 960], [PERCH, 830], [PICK, 830], [WALK1 - 0.1, 2270], [MELT, 2290], [RUN2, 2300]]),
      y: kf(t, [[CUT, 590], [L[7].a, 570], [L[8].a + 0.6, 545], [CRY1, 560], [CRY1 + 0.7, 620], [CROW_IN - 0.1, 620], [PERCH, 560], [PICK, 560], [WALK1 - 0.1, 560], [FIX[1], 580], [MELT, 600]]),
      z: kf(t, [[CUT, 1.18], [L[4].a, 1.22], [L[7].a, 1.14], [L[8].a + 0.6, 1.08], [CRY0, 1.08], [CRY1, 1.05], [CRY1 + 0.7, 1.28], [CROW_IN - 0.1, 1.32], [PERCH, 1.12], [PICK, 1.12], [WALK0 + 0.6, 1.02], [WALK1 - 0.1, 1.1], [FIX[1], 1.18], [MELT, 1.26], [RUN2, 1.22]]),
    };
  if (terr) cam = {x: kf(t, [[TERR, 820], [TERR + 1.8, 900], [L[15].a + 0.2, 900], [L[15].a + 0.9, 720], [L[15].e - 0.1, 720], [TITLE, 960], [CARD - 0.4, 960], [CARD + 0.4, 1270]]),
    y: kf(t, [[TERR, 600], [TERR + 1.8, 550], [L[15].a + 0.2, 550], [L[15].a + 0.9, 630], [L[15].e - 0.1, 630], [TITLE, 530]]),
    z: kf(t, [[TERR, 1.2], [TERR + 1.8, 1.06], [L[15].a + 0.2, 1.06], [L[15].a + 0.9, 1.38], [L[15].e - 0.1, 1.42], [TITLE, 1.02]])};
  const shake = !hook && t >= BOLT && t < BOLT + 0.45 ? (step % 2 ? 14 : -14) * ip(t, BOLT, BOLT + 0.45, 1, 0, lin) : 0;
  const camT = `translate(960,${(540 + shake).toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${KS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} raiseL={rL} raiseR={rR} kick={cWalk ? kick(15) : 0} mouth={cM} look={cLook} brows={cB} crouch={crouch} sit={sitU > 0.5} tear={tear}
        tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} />
    </g>
  );
  const pinkyEl = (
    <g transform={`translate(${px.toFixed(1)},${py.toFixed(1)}) scale(${PS}) ${jitO('pk')}`}>
      <Pinky {...P} kick={pWalk ? kick(17) : 0} tilt={(P.tilt ?? 0) + (pT ? (flap ? 4 : -3) : 0)} />
    </g>
  );
  const crowEl = crow && (
    <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(${terr ? 0.8 : -0.85},${terr ? 0.8 : 0.85}) ${jitO('crow', 2)}`}>
      <Crow wing={wingFast ? (step % 2 ? -40 : 30) : terr ? (t >= TITLE ? (flap ? -50 : -20) : 0) : talking('kaaki') ? (flap ? -26 : 4) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} />
    </g>
  );
  const crayonEl = <g transform={`translate(${cr[0].toFixed(1)},${cr[1].toFixed(1)}) scale(0.95) ${jitO('cr', 0.8)}`}><Crayons /></g>;
  const carEl = <g transform={`translate(${car[0].toFixed(1)},${car[1].toFixed(1)}) ${jitO('car', 0.8)}`}><ToyCar roll={car[0] * 3.2} /></g>;
  const kiteEl = <g transform={`translate(${kt[0].toFixed(1)},${kt[1].toFixed(1)}) scale(0.82) ${jitO('kt', 0.8)}`}><Kite rot={kr} /></g>;
  const hearts = (x: number, y: number, t0: number, d: number) => t >= t0 && t < t0 + d && [0, 1, 2, 3].map((i) => {
    const u = ((t - t0) * 0.6 + i / 4) % 1;
    return <g key={i} transform={`translate(${x + (i - 1.5) * 70},${(y - u * 150).toFixed(1)})`}><Piece d="M0,0 C-20,-24 -44,0 0,30 C44,0 20,-24 0,0 Z" fill="#FF4F6D" flat marker={false} opacity={u < 0.8 ? 1 : (1 - u) * 5} /></g>;
  });
  const chintuFront = !hook && t >= L[8].a - 0.1 && t < BACK1; // passes in front of the table

  const room = (
    <g transform={camT}>
      <Room sunny={kf(t, [[MELT, 0], [MELT + 0.8, 1]])} />
      {!hook && t < BUMP && kiteEl}
      {crowEl}
      {!chintuFront && chintuEl}
      <Table />
      {chintuFront && chintuEl}
      {!hook && t < SN2 && <>{carEl}{crayonEl}</>}
      {t >= WALK0 && t < GV2 && <Line d={`M${lh[0].toFixed(0)},${lh[1].toFixed(0)} Q${(cx - 190).toFixed(0)},940 ${(car[0] + 66).toFixed(0)},${car[1] - 32}`} w={4} c="#FFFFFF" />}
      {pinkyEl}
      {(hook || t >= SN2) && <>{carEl}{crayonEl}</>}
      {(hook || t >= BUMP) && kiteEl}
      {boltOn && <Piece d={`M${cx + 215},${cloudY + 70} l-52,120 l44,0 l-58,150 l148,-190 l-52,0 l50,-80 Z`} fill="#FFE21F" />}
      {cloudK > 0.02 && <g transform={`translate(${cx.toFixed(1)},${cloudY.toFixed(1)}) ${jitO('cl', 3)}`} opacity={ip(t, MELT + 0.45, MELT + 0.75, 1, 0)}>
        <AngryCloud k={cloudK * (1 + pulse)} dark={dark} calm={calm} step={step} t={t} rain={hook || (t >= BACK1 && t < WALK0)} shout={stomp || boltOn} />
      </g>}
      {[G1, G2, G3].map((g, i) => <Burst key={g} t={hook ? -1 : t} t0={g} x={cx} y={cloudY} c={['#FF3B30', '#FF8A1F']} n={8} size={0.8 + i * 0.4} />)}
      {FIX.map((f, j) => <Burst key={f} t={t} t0={f} x={cx} y={cloudY} c={['#FFFFFF', '#FFD21F', '#8FD8FF']} n={9} size={1.1} />)}
      {t >= MELT + 0.4 && t < RUN2 + 0.4 && <g transform={`translate(${CH3},${(cloudY + 10).toFixed(1)}) scale(${(ip(t, MELT + 0.4, MELT + 0.8, 0, 0.72, pop) * ip(t, RUN2, RUN2 + 0.4, 1, 0)).toFixed(3)}) rotate(${(t * 20).toFixed(1)})`}>
        {Array.from({length: 10}).map((_, i) => <g key={i} transform={`rotate(${i * 36})`}><Piece d="M-13,-94 L0,-140 L13,-94 Z" fill="#FFB81C" flat marker={false} /></g>)}
        <Piece d={ell(0, 0, 80, 80)} fill="#FFD21F" />
      </g>}
      <Burst t={t} t0={MELT + 0.45} x={CH3} y={cloudY} c={['#FFFFFF', '#FFD21F', '#FF7FB0', '#8FD8FF']} n={14} size={1.8} />
      {hearts(2310, 560, SMILE, 1.6)}
    </g>
  );
  const hand = cHand(1, rR), kp = [hand[0] + (TKITE[0] - hand[0]) * kiteFly + Math.sin(t * 1.7) * 26 * kiteFly, hand[1] - 40 + (TKITE[1] - hand[1] + 40) * kiteFly + Math.sin(t * 2.3) * 18 * kiteFly];
  const terrace = (
    <g transform={camT}>
      <Terrace t={t} />
      {crowEl}
      <Line d={`M${hand[0].toFixed(1)},${hand[1].toFixed(1)} Q${((hand[0] + kp[0]) / 2 + 40).toFixed(1)},${((hand[1] + kp[1]) / 2 + 90 * kiteFly).toFixed(1)} ${kp[0].toFixed(1)},${(kp[1] + 10).toFixed(1)}`} w={4} c="#FFFFFF" />
      <g transform={`translate(${kp[0].toFixed(1)},${kp[1].toFixed(1)}) scale(${(0.85 + 0.5 * kiteFly).toFixed(3)}) ${jitO('kt', 1.5)}`}><Kite rot={18 + Math.sin(t * 2) * 9} /></g>
      {chintuEl}
      {pinkyEl}
      {hearts(610, 455, L[15].a + 0.5, L[15].dur + 0.3)}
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
          {terr ? terrace : room}
        </g>
        {lonely > 0 && <rect width={W} height={H} fill="#3E4A5A" opacity={0.2 * lonely} />}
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
