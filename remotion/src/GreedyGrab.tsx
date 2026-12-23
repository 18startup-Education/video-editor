// "అత్యాశ కోతి" (The Greedy Grab) - daily story 2026-12-15, paper cut-out style of CopyCloud.tsx / Chintu.tsx / LieBalloon.tsx.
// Timing is driven by props.lines: every action time comes from actionTimes(), mirrored in
// projects/DailyStories/2026-12-15/work/times.py (keep in sync), so swapping line durations retimes the whole film.
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'kothi' | 'kaaki';
export type GrabLine = {who: Who; text: string; dur: number; pre?: number; at?: number; cutAt?: number};
export type GreedyGrabProps = {
  lines: GrabLine[];
  tail?: number;
  title?: string;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: GrabLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const greedyGrabDuration = (p: GreedyGrabProps) => {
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
type Hold = {x: number; y: number};
/** both arms bent in front of the body, hands at (+-x, y) */
const HoldHands: React.FC<{h: Hold; hand: string}> = ({h, hand}) => <>{[-1, 1].map((sd) => <Piece key={sd} d={ell(sd * h.x, h.y, 20, 18)} fill={hand} flat marker={false} />)}</>;
const HoldArms: React.FC<{h: Hold; sx: number; sy: number; skin: string; hand: string; sleeve?: string}> = ({h, sx, sy, skin, hand, sleeve}) => (
  <>
    {[-1, 1].map((sd) => {
      const ex = sd * (Math.max(sx, h.x) + 26), ey = Math.max((sy + h.y) / 2 + 26, h.y - 10);
      return (
        <g key={sd}>
          <g filter="url(#flat)"><path d={`M${sd * sx},${sy} L${ex},${ey} L${sd * h.x},${h.y}`} fill="none" stroke={skin} strokeWidth={27} strokeLinejoin="round" strokeLinecap="round" /></g>
          {sleeve && <g filter="url(#flat)"><path d={`M${sd * sx},${sy} L${sd * sx + (ex - sd * sx) * 0.5},${sy + (ey - sy) * 0.5}`} stroke={sleeve} strokeWidth={42} strokeLinecap="butt" /></g>}
        </g>
      );
    })}
    <HoldHands h={h} hand={hand} />
  </>
);
type KidLook = {
  raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number;
  happyEyes?: boolean; armLen?: number;  back?: boolean; sweat?: number;
  crouch?: number; tear?: number; hold?: Hold; front?: React.ReactNode; over?: React.ReactNode;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean; part?: boolean};
const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};

const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, armLen = 125, back, sweat = 0, crouch = 0, tear = 0, hold, front, over}) => {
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
      {!hold && arm(-1, raiseL)}
      {!hold && arm(1, raiseR)}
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
      {front}
      {hold && !over && <HoldArms h={hold} sx={70} sy={-280} skin={s.skin} hand={s.skin} sleeve={s.shirt} />}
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
      {hold && over && <><HoldArms h={hold} sx={70} sy={-280} skin={s.skin} hand={s.skin} sleeve={s.shirt} />{over}<HoldHands h={hold} hand={s.skin} /></>}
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
// ---------------------------------------------------------------- mangoes
const mangoD = (x: number, y: number, r: number, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number) => `${(x + (u * c - v * s) * r).toFixed(1)},${(y + (u * s + v * c) * r).toFixed(1)}`;
  return `M${p(-0.1, -1.15)} C${p(0.8, -1.3)} ${p(1.15, -0.3)} ${p(0.75, 0.45)} C${p(0.5, 1)} ${p(-0.1, 1.35)} ${p(-0.5, 1.3)} C${p(-0.45, 1.05)} ${p(-1.05, 0.6)} ${p(-1, -0.1)} C${p(-0.95, -0.8)} ${p(-0.6, -1.1)} ${p(-0.1, -1.15)} Z`;
};
/** many mangoes under one filter (cheap to render) */
type M = {x: number; y: number; r: number; a?: number};
const Mangoes: React.FC<{m: M[]}> = ({m}) => m.length === 0 ? null : (
  <g filter="url(#flat)">
    {m.map(({x, y, r, a = 0}, i) => (
      <g key={i}>
        <path d={mangoD(x, y, r, a)} fill="#FFC81E" stroke="#D98A12" strokeWidth={2.5} />
        <path d={mangoD(x + r * (0.25 * Math.cos(a) + 0.4 * Math.sin(a)), y + r * (0.25 * Math.sin(a) - 0.4 * Math.cos(a)), r * 0.52, a)} fill="#FF6A3A" opacity={0.6} />
        <path d={ell(x - r * 0.3 * Math.cos(a) + r * 0.35 * Math.sin(a), y - r * 0.3 * Math.sin(a) - r * 0.35 * Math.cos(a), r * 0.2, r * 0.13)} fill="#FFF1B8" />
        <path d={`M${x + Math.sin(a) * r * 1.1},${y - Math.cos(a) * r * 1.1} l${9 * Math.sin(a)},${-9 * Math.cos(a)}`} stroke="#6B4226" strokeWidth={4} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

// ---------------------------------------------------------------- Kothi the monkey: feet at (0,0), head top near y=-385
const FUR = '#9A5B2C', FACE = '#FFC2B0';
type KothiProps = {raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number; happyEyes?: boolean;
  crouch?: number; tail?: number; tear?: number; hold?: Hold; front?: React.ReactNode};
const Kothi: React.FC<KothiProps> = ({raiseL = 12, raiseR = 12, kick = 0, mouth = 'grin', look = [0, 0], brows = 'normal', tilt = 0, happyEyes, crouch = 0, tail = 0, tear = 0, hold, front}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 48} -205)`}>
      <Piece d={rect(side * 48 - 13, -210, side * 48 + 13, -92)} fill={FUR} />
      <Piece d={ell(side * 48, -86, 20, 20)} fill={FACE} flat marker={false} />
    </g>
  );
  return (
    <g>
      <g filter="url(#cut)" transform={`rotate(${tail.toFixed(1)} -40 ${-90 + crouch})`}>
        <path d={`M-40,${-90 + crouch} C-150,${-60 + crouch} -190,${-150 + crouch} -165,${-235 + crouch} C-150,${-300 + crouch} -75,${-290 + crouch} -88,${-240 + crouch} C-96,${-212 + crouch} -132,${-222 + crouch} -124,${-248 + crouch}`} fill="none" stroke={FUR} strokeWidth={20} strokeLinecap="round" />
      </g>
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 30} ${-90 + crouch})`}>
          <Piece d={rect(sd * 30 - 16, Math.min(-90 + crouch, -34), sd * 30 + 16, -14)} fill={FUR} />
          <Piece d={ell(sd * 38, -11, 32, 14)} fill={FACE} flat marker={false} />
        </g>
      ))}
      <g transform={`translate(0,${crouch.toFixed(1)})`}>
        {!hold && arm(-1, raiseL)}{!hold && arm(1, raiseR)}
        <Piece d={ell(0, -148, 64, 84)} fill={FUR} />
        <Piece d={ell(0, -138, 42, 60)} fill="#F2CFA4" flat />
        {front}
        {hold && <HoldArms h={hold} sx={48} sy={-200} skin={FUR} hand={FACE} />}
        <g transform={`rotate(${tilt.toFixed(1)} 0 -225)`}>
          {[-1, 1].map((sd) => <g key={sd}><Piece d={ell(sd * 86, -300, 30, 32)} fill={FUR} /><Piece d={ell(sd * 86, -298, 17, 19)} fill={FACE} flat marker={false} /></g>)}
          <Piece d={ell(0, -300, 82, 76)} fill={FUR} />
          <Piece d="M-26,-368 L-22,-402 L-4,-378 L6,-410 L16,-376 L34,-396 L30,-364 Z" fill={FUR} flat marker={false} />
          <Piece d={`${ell(-28, -312, 34, 36)} ${ell(28, -312, 34, 36)} ${ell(0, -272, 54, 38)}`} fill={FACE} flat />
          {[-28, 28].map((ex) => happyEyes ? <Line key={ex} d={`M${ex - 16},-306 Q${ex},-328 ${ex + 16},-306`} w={7} /> : (
            <Piece key={ex} d={ell(ex, -314, 17, 20)} fill="#FFFDF4" flat marker={false}>
              <path d={ell(ex + look[0] * 6, -312 + look[1] * 7, 9, 11)} fill="#1E1A1A" /><path d={ell(ex + look[0] * 6 - 3, -316 + look[1] * 7, 3, 3)} fill="#FFF" />
            </Piece>
          ))}
          {browsEl(brows, 28, -346)}
          <path d={`${ell(-8, -286, 4, 3)} ${ell(8, -286, 4, 3)}`} fill="#8A4A3A" />
          {mouthEl(mouth, -264, 0.85)}
          {tear > 0 && [-34, 34].map((ex) => <Piece key={ex} d={`M${ex},${(-296 + tear * 50).toFixed(1)} q-8,14 0,21 q8,-7 0,-21 Z`} fill="#8FD8FF" flat marker={false} opacity={1 - tear * 0.6} />)}
        </g>
      </g>
    </g>
  );
};

// a small green parakeet, centre at (0,0), faces left
const Parrot: React.FC<{wing: number; peck: number}> = ({wing, peck}) => (
  <g transform={`rotate(${(-peck * 32).toFixed(1)} 10 20)`}>
    <Piece d="M24,8 L92,44 L84,58 L14,26 Z" fill="#1E9E4A" flat />
    <Piece d={ell(0, 6, 34, 25, 24)} fill="#35C95B" />
    <Piece d={ell(-24, -20, 22, 21)} fill="#35C95B" flat />
    <path d="M-40,-6 Q-24,6 -6,-8" stroke="#FF3B5C" strokeWidth={6} fill="none" />
    <Piece d="M-42,-28 Q-62,-24 -52,-6 L-40,-12 Z" fill="#FF3B30" flat marker={false} />
    <path d={ell(-28, -25, 5, 6)} fill="#1E1A1A" />
    <g transform={`rotate(${wing.toFixed(1)} 4 -4)`}><Piece d={ell(16, 4, 30, 14, 24)} fill="#1E9E4A" flat /></g>
  </g>
);

// ---------------------------------------------------------------- the grove and the stream
const EDGE = 1400;
const BANK = 'M-500,872 L1290,872 Q1392,880 1384,950 Q1370,1080 1270,1180 L1200,1600 L-500,1600 Z';
const Grove: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect x={-500} y={-500} width={3500} height={1600} fill="url(#sky)" />
    <rect x={-500} y={-500} width={3500} height={1600} fill="url(#mkbg)" />
    <Piece d={ell(1780, 170, 82, 82)} fill="#FFD21F" />
    {[[1330, 200, 0.8], [2050, 260, 0.7], [-120, 170, 0.8]].map(([x, y, k], i) => <Cloud key={i} x={x + t * 6} y={y} k={k} />)}
    <Piece d="M-500,780 C-100,600 380,640 800,720 C1200,590 1700,600 2100,690 C2400,640 2700,650 3000,700 L3000,900 L-500,900 Z" fill="#7ED957" flat />
    {[[1500, 720, 0.8], [1700, 700, 1], [2140, 710, 0.9], [60, 760, 1.1]].map(([x, y, k], i) => (
      <g key={i}><Piece d={rect(x - 12 * k, y, x + 12 * k, y + 110 * k)} fill="#8A5A36" flat /><Piece d={ell(x, y - 40 * k, 92 * k, 80 * k)} fill={i % 2 ? '#1FAE45' : '#2FBF55'} flat /></g>
    ))}
    {/* far bank, then the water */}
    <Piece d={`M1100,846 ${zig(1100, 3000, 846, 14, 50)} L3000,920 L1100,920 Z`} fill="#38B850" />
    <Piece d="M1100,884 L3000,884 L3000,1600 L1100,1600 Z" fill="#2F9BEF" />
    {Array.from({length: 22}).map((_, i) => {
      const y = 915 + (i % 8) * 34 + random(`wy${i}`) * 12, x = 1420 + ((random(`wx${i}`) * 1500 + t * (46 + (i % 4) * 9)) % 1500), w = 60 + random(`ww${i}`) * 70;
      return <path key={i} d={`M${x},${y} q${w / 4},-10 ${w / 2},0 t${w / 2},0`} stroke={i % 3 ? '#9BDCFF' : '#FFFFFF'} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.75} />;
    })}
    <Piece d={BANK} fill="#45CC5C" />
    <path d="M1290,876 Q1384,884 1376,950 Q1362,1080 1262,1180" stroke="#C98A4A" strokeWidth={16} fill="none" strokeLinecap="round" />
    {Array.from({length: 16}).map((_, i) => { const x = -200 + i * 98 + random(`gx${i}`) * 50, y = 940 + random(`gy${i}`) * 110; return x < 1250 ? <path key={i} d={`M${x},${y} l-8,-22 M${x},${y} l2,-28 M${x},${y} l11,-20`} stroke="#239E3C" strokeWidth={6} strokeLinecap="round" /> : null; })}
    <Piece d={ell(1452, 1010, 44, 24)} fill="#B9C2CC" flat /><Piece d={ell(1900, 920, 52, 22)} fill="#AAB4BF" flat />
  </g>
);
const Tree: React.FC = () => (
  <g>
    <Piece d="M455,930 C500,760 490,560 470,330 L640,330 C628,430 640,462 690,470 L1392,430 L1400,452 L700,520 C632,530 606,560 600,640 C598,760 612,850 660,930 Z" fill="#8A5A36" />
    <Piece d={ell(250, 250, 230, 175)} fill="#1FAE45" /><Piece d={ell(980, 270, 260, 165)} fill="#1FAE45" /><Piece d={ell(1230, 330, 170, 110)} fill="#2FBF55" />
    <Piece d={ell(600, 110, 420, 270)} fill="#178F3A" /><Piece d={ell(700, 330, 210, 105)} fill="#1FAE45" flat />
    <Mangoes m={[[200, 330], [120, 220], [330, 260], [430, 150], [560, 250], [690, 130], [620, 350], [780, 300], [840, 190], [910, 300], [1000, 200], [1090, 290], [1160, 350], [500, 30], [760, 390]].map(([x, y], i) => ({x, y, r: 21, a: (i % 5) * 0.2 - 0.4}))} />
  </g>
);

// ---------------------------------------------------------------- piles: rows from the bottom up
const pyr = (rows: number[], y0: number): [number, number, number][] => rows.flatMap((n, k) => Array.from({length: n}, (_, i) => [(i - (n - 1) / 2) * 33, y0 - k * 26, k] as [number, number, number]));
const PC = [pyr([1], -172), pyr([3, 2], -172), pyr([7, 6, 5, 4, 3], -166)];
const PK = [pyr([2, 1], -112), pyr([4, 3, 2, 1], -112)];

// ---------------------------------------------------------------- action times (mirror in work/times.py)
export const actionTimes = (L: ReturnType<typeof timeLines>) => {
  const CUT = L[1].a + (L[1].cutAt ?? 0.77);                       // rewind inside the pause after "ఎందుకు?"
  const HOLD0 = CUT - 0.25, HOLD1 = CUT + 0.25, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const WALK1 = L[2].a - 0.05, PICK = L[2].a + L[2].dur * 0.74;    // Chintu walks up and picks one
  const SW0 = L[3].a - 0.4, SW1 = L[3].a + 0.25;                   // Kothi swings down with three
  const G5 = L[4].a + L[4].dur * 0.5, G10 = L[5].a + L[5].dur * 0.35, G25 = L[6].a + 0.1, G25E = L[6].e - 0.35;
  const WOB = L[6].e - 0.1, CRASH = L[7].a + (L[7].cutAt ?? L[7].dur * 0.45);
  const SIT0 = L[7].e - 0.35, SIT1 = L[8].a + 0.75;
  const CROW0 = L[10].a - 0.95, CROW1 = L[10].a - 0.1;
  const UP = L[11].a - 0.1, PICK2 = L[11].a + L[11].dur * 0.7, KPICK = L[12].a + L[12].dur * 0.45;
  const BIRD0 = L[13].a - 0.2, BIRD1 = L[13].a + 0.75;
  const EAT0 = L[14].a - 0.1, BITE = [L[14].a + 0.35, L[14].a + 1.15], LAUGH = L[14].a + 1.6;
  const HUG = L[15].a + 0.3, TITLE = L[16].a + 0.3, CARD = L[17].a - 0.3, TAP = L[17].e - 0.5, FILL0 = CARD - 0.45;
  const END = L[L.length - 1].e + 1;
  return {CUT, HOLD0, HOLD1, TR0, TR1, WALK1, PICK, SW0, SW1, G5, G10, G25, G25E, WOB, CRASH, SIT0, SIT1, CROW0, CROW1, UP, PICK2, KPICK, BIRD0, BIRD1, EAT0, BITE, LAUGH, HUG, TITLE, CARD, TAP, FILL0, END};
};

// ---------------------------------------------------------------- the film
const KS = 0.8, G = 920, CX0 = 1080, KX0 = 770, CXS = 1200, KXS = 975;
const HANG = {a: [1192, 536], b: [1312, 536], k: [855, 540], bird: [690, 582]};
export const GreedyGrab: React.FC<GreedyGrabProps> = ({lines, audio, title = 'అత్యాశ కోతి'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const L = timeLines(lines);
  const {CUT, HOLD0, HOLD1, TR0, TR1, WALK1, PICK, SW0, SW1, G5, G10, G25, G25E, WOB, CRASH, SIT0, SIT1, CROW0, CROW1, UP, PICK2, KPICK, BIRD0, BIRD1, EAT0, BITE, LAUGH, HUG, TITLE, CARD, TAP, FILL0, END} = actionTimes(L);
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
  const hook = t < CUT;
  const HK = CRASH + 9;                                            // in the hook the mangoes float as they do 9 s after the crash

  // ---- Chintu
  const cx = hook ? CXS : kf(t, [[CUT, 330], [WALK1, CX0], [SIT0, CX0], [SIT1 - 0.25, CXS], [HUG, CXS], [HUG + 0.4, CXS - 24]]);
  const cWalk = !hook && (t < WALK1 || (t >= SIT0 && t < SIT1 - 0.25));
  const crouch = hook ? 78 : kf(t, [[SIT1 - 0.3, 0], [SIT1, 78], [UP - 0.1, 78], [UP + 0.2, 0], [EAT0, 0], [EAT0 + 0.3, 78], [TITLE - 0.1, 78], [TITLE + 0.2, 0]]);
  const cyb = G - (cWalk ? Math.abs(Math.sin(t * 9)) * 10 : 0);
  let rL = 8, rR = 8, cM: Mouth = 'smile', cLook: [number, number] = [0, 0], cB: Brows = 'normal', cTilt = 0, cHappy = false, sweat = 0, tear = 0;
  const wobA = ip(t, G25 + 0.4, CRASH, 0, 1, Easing.in(Easing.quad));
  const wob = t >= G25 && t < CRASH ? Math.sin(t * 7) * wobA : 0;
  if (hook) { cM = 'worried'; cB = 'worried'; rL = 48 + sw * 4; rR = 48 - sw * 4; cLook = t < 1.7 ? [0, 0.9] : [1, 0.5]; cTilt = sw * 2; }
  else if (t < PICK) { cM = say('chintu', 'grin'); cLook = [0.2, t > TR1 ? -1 : 0]; cB = 'up'; rR = t >= PICK - 0.35 ? 160 : 30; rL = t > WALK1 && t < PICK - 0.35 ? 120 + sw * 12 : 20; }
  else if (t < L[4].a) { cM = t < SW0 ? say('chintu', 'grin') : 'o'; cB = t < SW0 ? 'normal' : 'up'; cHappy = t < SW0 && !talking('chintu'); cLook = t < SW0 ? [0, 0.4] : [-1, 0.2]; }
  else if (t < G25) { cM = say('chintu', t < L[5].a ? 'grin' : 'frown'); cB = 'cross'; cLook = t < L[5].a ? [-0.7, 0] : [-1, 0.2]; }
  else if (t < CRASH) { cM = say('chintu', 'strain', 'strain'); cB = t < WOB ? 'cross' : 'worried'; sweat = (step % 10) / 10 + 0.05; cLook = t < WOB ? [0, 0.8] : [sw > 0 ? 1 : -1, 0.6]; cTilt = wob * 7; }
  else if (t < SIT0) { cM = t < CRASH + 0.5 ? 'o' : 'worried'; cB = 'worried'; cLook = [1, 0.7]; const u = t - CRASH; rL = u < 0.7 ? 110 : 30; rR = u < 1.6 ? 90 + sw * 10 : 40; }
  else if (t < CROW0 + 0.4) { cB = 'worried'; cM = say('chintu', 'frown'); cLook = t < L[9].a ? [0.7, 0.8] : [0, 1]; cTilt = 6; const h = t >= L[9].a - 0.1; rL = h ? 46 : 14; rR = h ? 46 : 14; if (h) tear = ((t - L[9].a) * 0.5) % 1 + 0.01; }
  else if (t < UP) { cLook = [-0.4, -1]; cB = 'up'; cM = t < L[10].e - 0.8 ? 'o' : 'smile'; cTilt = -4; }
  else if (t < PICK2) { cM = say('chintu', 'grin'); cLook = [0.4, -1]; rR = t >= PICK2 - 0.4 ? 160 : 40; }
  else if (t < EAT0) { cM = say('chintu', 'smile'); cLook = t < BIRD0 ? [-1, -0.2] : [-0.7, -0.9]; }
  else if (t < TITLE) { cHappy = t < HUG && !blink; cM = t < LAUGH ? 'smile' : say('chintu', 'grin'); cLook = [-1, 0]; cTilt = t >= LAUGH && t < HUG ? sw * 5 : t >= HUG ? -6 : 0; }
  else { cHappy = !blink; cM = 'grin'; rR = 145 + sw * 20; rL = 20; }

  // ---- Kothi
  let kx = KX0, ky = G, kWalk = false, kRot = 0;
  if (hook) kx = KXS;
  else if (t < SW1) { const u = ip(t, SW0, SW1, 0, 1, Easing.in(Easing.quad)); const q = quad(u, [430, 480], [560, 1010], [KX0, G]); kx = q[0]; ky = q[1]; kRot = (1 - u) * 34; }
  else { kx = kf(t, [[SIT0 + 0.1, KX0], [SIT1 - 0.15, KXS], [HUG, KXS], [HUG + 0.4, KXS + 14]]); kWalk = t >= SIT0 + 0.1 && t < SIT1 - 0.15; }
  if (kWalk) ky -= Math.abs(Math.sin(t * 9 + 1)) * 10;
  if (t >= KPICK - 0.35 && t < KPICK + 0.35) ky -= Math.sin(((t - KPICK + 0.35) / 0.7) * Math.PI) * 125;
  const kcr = hook ? 48 : kf(t, [[SW1, 0], [SW1 + 0.1, 26], [SW1 + 0.3, 0], [SIT1 - 0.2, 0], [SIT1 + 0.1, 48], [L[12].a - 0.25, 48], [L[12].a, 0], [EAT0, 0], [EAT0 + 0.3, 48], [TITLE - 0.1, 48], [TITLE + 0.2, 0]]);
  let vL = 14, vR = 14, vM: Mouth = say('kothi', 'grin'), vLook: [number, number] = [1, 0], vB: Brows = 'normal', vHappy = false, vTilt = 0, vTear = 0;
  const kFall = CRASH + 0.22;
  if (hook) { vM = 'frown'; vB = 'worried'; vLook = [1, 0.6]; vTilt = 5; }
  else if (t < L[4].a) { vTilt = sw * 4; }
  else if (t < G25) { vB = t >= L[5].a - 0.1 ? 'cross' : 'up'; if (t < L[5].a - 0.1) vM = 'o'; }
  else if (t < CRASH) { vM = t < WOB ? 'o' : 'worried'; vB = t < WOB ? 'up' : 'worried'; vLook = [1, -0.2]; }
  else if (t < SIT0) { vM = 'o'; vB = 'worried'; vLook = [1, 0.7]; vL = t < CRASH + 0.9 ? 130 : 24; vR = 90 - sw * 10; }
  else if (t < CROW0 + 0.4) { vM = 'frown'; vB = 'worried'; vLook = t < L[9].a ? [0.6, 0.9] : [1, 0]; vTilt = 6; }
  else if (t < UP) { vLook = [0.5, -1]; vB = 'up'; vM = t < L[10].e - 0.8 ? 'o' : 'smile'; }
  else if (t < KPICK) { vM = say('kothi', 'smile'); vLook = t < L[12].a ? [1, -0.3] : [-0.3, -1]; vL = t >= KPICK - 0.35 ? 138 : 14; }
  else if (t < EAT0) { vM = say('kothi', 'grin'); vHappy = t < BIRD0 && !talking('kothi'); vLook = [0.6, -0.8]; }
  else if (t < TITLE) { vHappy = !blink; vM = 'grin'; vTilt = t >= LAUGH ? -sw * 5 : 0; if (t >= HUG) vTilt = 6; }
  else { vHappy = !blink; vL = 118 + sw * 16; vR = 20; }

  // ---- piles in the arms (local coordinates, so they move with the puppets)
  const pile = (stages: [number, number, number][][], births: number[][], fly: [number, number]) => {
    const out: M[] = [];
    stages[stages.length - 1].forEach((_, i) => {
      const st = stages.findIndex((s) => i < s.length), b = births[st][0] + (i - (st ? stages[st - 1].length : 0)) * births[st][1];
      if (t < b) return;
      let [x, y, row] = stages[st][i];
      for (let j = st + 1; j < stages.length; j++) { const u = ip(t, births[j][0], births[j][0] + 0.35, 0, 1); x += (stages[j][i][0] - x) * u; y += (stages[j][i][1] - y) * u; row = u > 0.5 ? stages[j][i][2] : row; }
      const f = ip(t, b, b + 0.32, 0, 1, Easing.linear);
      if (f < 1 && !(births[st][1] === 0)) { const q = quad(f, fly, [fly[0] * 0.6, y - 330], [x, y]); x = q[0]; y = q[1]; }
      out.push({x, y, r: 18, a: random(`pa${i}`) * 1.2 - 0.6});
      out[out.length - 1].x += wob * Math.pow(row, 1.35) * 7;
    });
    return out;
  };
  const dN = (G25E - G25 - 0.3) / 19;
  const cPileOn = !hook && t >= PICK && t < CRASH, kPileOn = !hook && t >= SW0 && t < kFall;
  const cPile = cPileOn ? pile(PC, [[PICK, 0], [G5, 0.08], [G25, dN]], [150, -640]) : [];
  const kPile = kPileOn ? pile(PK, [[SW0, 0], [G10, 0.07]], [-60, -620]) : [];
  // one mango each at the end
  const cOne = t >= PICK2 && t < TITLE + 0.05, kOne = t >= KPICK && t < TITLE + 0.05;
  const biteU = Math.max(0, ...BITE.map((b) => (t >= b - 0.25 && t < b + 0.3 ? Math.sin(((t - b + 0.25) / 0.55) * Math.PI) : 0)));
  const cOneY = -205 - 120 * biteU, kOneY = -135 - 105 * biteU;
  const bites = BITE.filter((b) => t >= b + 0.05).length;
  const oneMango = (y: number, fill: string) => (
    <g><Mangoes m={[{x: 0, y, r: 27}]} />{Array.from({length: bites}).map((_, i) => <path key={i} d={`${ell(-14 + i * 24, y - 24, 14, 12)}`} fill={fill} />)}</g>
  );

  // ---- mangoes that fell: drop, roll down the bank, plop, drift
  const tf = hook ? HK + t : t;
  const water: M[] = [], rolling: M[] = [], splash: [number, number, number][] = [];
  const spill = (pl: [number, number, number][], ox: number, t0: number, id: string) => pl.forEach(([lx, ly], i) => {
    if (tf < t0) return;
    const x0 = ox + lx * KS, y0 = G + ly * KS, d0 = t0 + (pl.length - i) * 0.012, fall = 0.38, xl = x0 + (random(`${id}l${i}`) - 0.25) * 150, yl = G + 8 + random(`${id}y${i}`) * 70;
    const roll = 0.6 + random(`${id}r${i}`) * 1.0 + (EDGE - xl) / 1400, xe = EDGE - (yl - G) * 0.25;
    const tw = d0 + fall + roll, wx = xe + 70 + random(`${id}w${i}`) * 430, wy = 950 + random(`${id}v${i}`) * 120;
    if (tf < d0 + fall) { const u = Math.max(0, (tf - d0) / fall); rolling.push({x: x0 + (xl - x0) * u, y: y0 + (yl - y0) * u * u - Math.sin(u * Math.PI) * 40, r: 15, a: u * 4}); }
    else if (tf < tw) { const u = (tf - d0 - fall) / roll, v = u ** 1.4, x = xl + (xe - xl) * v; rolling.push({x, y: yl - Math.abs(Math.sin(u * 9)) * 12 * (1 - u), r: 15, a: (x - xl) / 15}); }
    else if (tf < tw + 0.28) { const u = (tf - tw) / 0.28; water.push({x: xe + (wx - xe) * u, y: yl + (wy - yl) * u - Math.sin(u * Math.PI) * 46, r: 15, a: u * 3}); }
    else { const s = tf - tw - 0.28; if (s < 0.45) splash.push([wx, wy, s / 0.45]); water.push({x: wx + s * (16 + random(`${id}d${i}`) * 34), y: wy + Math.sin(tf * 2.6 + i) * 6, r: 16, a: Math.sin(tf * 1.7 + i * 2) * 0.4}); }
  });
  spill(PC[2], CX0, CRASH, 'c'); spill(PK[1], KX0, kFall, 'k');

  // ---- hanging mangoes, the bird, the crow
  const hang: M[] = [];
  const dang = (p: number[], i: number) => hang.push({x: p[0] + Math.sin(t * 1.5 + i) * 3, y: p[1], r: 22});
  if (hook || t >= PICK) { /* picked */ } else dang(HANG.a, 0);
  if (hook || t < PICK2) dang(HANG.b, 1);
  if (hook || t < KPICK) dang(HANG.k, 2);
  dang(HANG.bird, 3);
  let crow: number[] | null = null, fast = false;
  if (!hook && t >= CROW0) { if (t < CROW1) { crow = quad(ease((t - CROW0) / (CROW1 - CROW0)), [1980, 120], [1500, 520], [1372, 388]); fast = true; } else crow = [1372, 388]; }
  let bird: number[] | null = null;
  if (!hook && t >= BIRD0) bird = t < BIRD1 ? quad(ease((t - BIRD0) / (BIRD1 - BIRD0)), [200, 700], [560, 640], [742, 556]) : [742, 556];
  const pecks = t >= BIRD1 + 0.1 && t < TITLE ? Math.max(0, Math.sin((t - BIRD1) * 9)) : 0;

  // ---- camera
  const cam = hook
    ? {x: ip(t, 0, CUT, 1470, 1420), y: ip(t, 0, CUT, 690, 680), z: ip(t, 0, CUT, 1.25, 1.38)}
    : {x: kf(t, [[CUT, 760], [WALK1, 1000], [SW0, 1010], [SW1, 860], [L[4].a - 0.1, 880], [L[4].a + 0.4, 990], [L[5].a - 0.1, 990], [L[5].a + 0.35, 900], [G25 - 0.1, 900], [G25 + 0.4, 1060], [CRASH, 1060], [CRASH + 0.9, 1290], [SIT0, 1330], [SIT1, 1190], [L[9].a, 1190], [L[9].a + 0.6, 1215], [CROW0, 1215], [CROW1, 1190], [UP, 1160], [BIRD0, 1060], [BIRD1, 960], [EAT0 - 0.1, 960], [EAT0 + 0.4, 1070], [TITLE - 0.3, 1070], [TITLE + 0.5, 1140]]),
      y: kf(t, [[CUT, 590], [SW1, 640], [G25, 640], [G25 + 0.5, 680], [CRASH, 680], [CRASH + 0.7, 680], [SIT0, 690], [SIT1, 690], [L[9].a + 0.6, 710], [CROW0, 710], [CROW1, 610], [BIRD0, 610], [BIRD1, 600], [EAT0 - 0.1, 600], [EAT0 + 0.4, 730], [TITLE - 0.3, 730], [TITLE + 0.5, 545]]),
      z: kf(t, [[CUT, 1.18], [WALK1, 1.2], [SW1, 1.34], [G25, 1.34], [G25 + 0.5, 1.5], [WOB, 1.5], [CRASH, 1.38], [CRASH + 0.7, 1.2], [SIT1, 1.32], [L[9].a, 1.32], [L[9].a + 0.6, 1.6], [CROW0, 1.6], [CROW1, 1.24], [BIRD0, 1.28], [BIRD1, 1.36], [EAT0 - 0.1, 1.36], [EAT0 + 0.4, 1.6], [TITLE - 0.3, 1.6], [TITLE + 0.5, 1.03]])};
  const shake = !hook && t >= CRASH && t < CRASH + 0.4 ? Math.sin((t - CRASH) * 60) * 12 * (1 - (t - CRASH) / 0.4) : 0;
  const camT = `translate(960,${(540 + shake).toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(1)},${(-cam.y).toFixed(1)})`;

  const cHold: Hold | undefined = cPileOn ? (t < G5 ? {x: 30, y: -160} : t < G25 ? {x: 52, y: -152} : {x: 88, y: -146}) : cOne ? {x: 24, y: cOneY + 18} : undefined;
  const kHold: Hold | undefined = kPileOn ? {x: t < G10 ? 40 : 62, y: -94} : kOne && t >= KPICK + 0.2 ? {x: 22, y: kOneY + 18} : undefined;
  const chintuEl = (
    <g transform={`translate(${cx.toFixed(1)},${cyb.toFixed(1)}) scale(${KS}) ${jitO('kid')}`}>
      <Kid s={CHINTU} armLen={rR === 160 ? 205 : 125} raiseL={rL} raiseR={rR} kick={cWalk ? kick(14) : 0} mouth={biteU > 0.35 ? 'open' : cM} look={cLook} brows={cB} crouch={crouch} tear={tear} sweat={sweat}
        tilt={cTilt + (talking('chintu') ? (flap ? 3 : -3) : 0)} happyEyes={cHappy} hold={cHold} front={cPileOn ? <Mangoes m={cPile} /> : undefined}
        over={cOne ? oneMango(cOneY, '#FFE9A0') : undefined} />
    </g>
  );
  const showK = hook || t >= SW0;
  const kothiEl = showK && (
    <g transform={`translate(${kx.toFixed(1)},${ky.toFixed(1)}) rotate(${kRot.toFixed(1)}) scale(${KS + 0.12}) ${jitO('kothi')}`}>
      <Kothi raiseL={vL} raiseR={vR} kick={kWalk ? kick(16) : 0} mouth={biteU > 0.35 ? 'open' : vM} look={vLook} brows={vB} happyEyes={vHappy} crouch={kcr} tear={vTear}
        tilt={vTilt + (talking('kothi') ? (flap ? 4 : -4) : 0)} tail={Math.sin(t * 3) * 7} hold={kHold} front={kPileOn ? <Mangoes m={kPile} /> : undefined} />
      {kOne && t >= KPICK + 0.2 && <g transform={`translate(0,${kcr})`}>{oneMango(kOneY, '#FFE9A0')}<HoldHands h={kHold!} hand={FACE} /></g>}
      {t >= KPICK && t < KPICK + 0.2 && <Mangoes m={[{x: -130, y: -306, r: 25}]} />}
    </g>
  );

  const world = (
    <g transform={camT}>
      <Grove t={t} />
      {splash.map(([x, y, u], i) => <path key={i} d={ell(x, y + 10, 18 + u * 46, 6 + u * 13)} fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={1 - u} />)}
      <Mangoes m={water} />
      <Tree />
      {hang.map((h, i) => <path key={i} d={`M${h.x},${h.y - 20} L${h.x},${460}`} stroke="#4E8F3A" strokeWidth={5} />)}
      <Mangoes m={hang} />
      {crow && <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(0.85) ${jitO('crow', 2)}`}><Crow wing={fast ? (step % 2 ? -40 : 30) : t >= TITLE ? (flap ? -50 : -20) : talking('kaaki') ? (flap ? -14 : 4) : 0} beakOpen={talking('kaaki') && flap} look={-0.5} /></g>}
      {bird && <g transform={`translate(${bird[0].toFixed(1)},${bird[1].toFixed(1)}) ${jitO('bird', 2)}`}><Parrot wing={t < BIRD1 ? (step % 2 ? -70 : 30) : 0} peck={pecks} /></g>}
      {kothiEl}
      {chintuEl}
      <Mangoes m={rolling} />
      <Burst t={t} t0={PICK} x={1192} y={536} c={['#FFD21F', '#FFFFFF']} n={8} size={0.6} />
      <Burst t={t} t0={CRASH} x={CX0 + 20} y={G - 20} c={['#FFB21F', '#FF6A3A', '#FFFFFF']} n={12} size={1.3} up />
      <Burst t={t} t0={PICK2} x={1312} y={536} c={['#FFD21F', '#FFFFFF', '#8FE388']} n={9} size={0.8} />
      <Burst t={t} t0={KPICK} x={855} y={540} c={['#FFD21F', '#FFFFFF', '#8FE388']} n={9} size={0.8} />
    </g>
  );
  const lonely = hook ? 0 : kf(t, [[SIT0, 0], [SIT1, 1], [CROW1, 1], [L[10].a + 1, 0]]);

  // ---- the bird's mango grows and becomes the end card
  const fill = ip(t, FILL0, CARD + 0.05, 0, 1, Easing.in(Easing.quad));
  const s0 = [960 + (HANG.bird[0] - cam.x) * cam.z, 540 + (HANG.bird[1] - cam.y) * cam.z];
  const endCard = t >= FILL0 && (
    <g>
      {fill < 1 ? <Piece d={mangoD(s0[0] + (960 - s0[0]) * fill, s0[1] + (560 - s0[1]) * fill, 24 + 2000 * fill)} fill="#FFC21F" flat /> : (
        <g>
          <rect width={W} height={H} fill="#FFC21F" />
          <g transform={`rotate(${(t * 5).toFixed(1)} 960 420)`}>{Array.from({length: 12}).map((_, i) => <path key={i} transform={`rotate(${i * 30} 960 420)`} d="M960,420 L790,-1000 L1130,-1000 Z" fill="#FFD95A" />)}</g>
          <rect width={W} height={H} fill="url(#mkbg)" />
          <g transform={`translate(960,360) scale(${ip(t, CARD + 0.05, CARD + 0.4, 0.7, 1, pop).toFixed(3)}) rotate(${(Math.sin(t * 2) * 4).toFixed(1)})`}>
            <Piece d="M-30,-196 C10,-300 130,-320 200,-270 C150,-200 60,-176 -30,-196 Z" fill="#35B84F" />
            <Piece d={mangoD(0, 0, 215)} fill="#FF8A1F"><path d={mangoD(66, 20, 118)} fill="#FF5A2E" opacity={0.45} /></Piece>
            <Line d="M-68,-30 Q-48,-58 -28,-30 M28,-30 Q48,-58 68,-30" w={11} /><Line d="M-54,24 Q0,86 54,24" w={11} />
          </g>
          <g transform={`translate(330,${(1070 - Math.abs(Math.sin(t * 5)) * 24).toFixed(1)}) scale(1.05) ${jitO('e0')}`}><Kid s={CHINTU} raiseL={20} raiseR={148 + sw * 16} mouth="grin" happyEyes={!blink} /></g>
          <g transform={`translate(1600,${(1070 - Math.abs(Math.sin(t * 5 + 1)) * 24).toFixed(1)}) scale(1.25) ${jitO('e1')}`}><Kothi raiseL={20} raiseR={140 + sw * 16} mouth="grin" happyEyes={!blink} tail={sw * 6} /></g>
        </g>
      )}
    </g>
  );

  // ---- 'going back in time': paper clouds gather, cover the frame for 0.5 s, drift away onto the past
  const trOn = t >= TR0 && t < TR1;
  const k = t < HOLD0 ? ip(t, TR0, HOLD0, 0, 1) : t < HOLD1 ? 1 : ip(t, HOLD1, TR1, 1, 0);
  const ripple = 60 * k;
  const memoryTint = t >= CUT && t < SW0 ? ip(t, HOLD1, HOLD1 + 2.0, 0.22, 0) : 0;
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
          {world}
        </g>
        {(hook || lonely > 0) && <rect width={W} height={H} fill="#3E4A5A" opacity={hook ? 0.1 : 0.17 * lonely} />}
        {memoryTint > 0 && <rect width={W} height={H} fill="#FFD9A0" opacity={memoryTint} />}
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
