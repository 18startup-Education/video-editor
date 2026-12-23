// "అన్నీ నావే!" (All Mine!) - Chintu episode 2, paper cut-out style of LieBalloon.tsx (same filters, palette, stop motion on twos).
// Timing is driven by props.lines (speaker, text, duration, pause before): every action time is derived from the line times,
// so swapping estimated durations for the measured ElevenLabs lengths retimes the whole film.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {ChannelName, NAME_PAUSE, PausedAudio, storyTime} from './channelName';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'chinni' | 'kaaki';
export type ChintuLine = {who: Who; text: string; dur: number; pre?: number; at?: number; split?: number; cutAt?: number};
export type ChintuProps = {
  lines: ChintuLine[];
  tail?: number;
  title?: string;
  captions?: boolean;
  audio: {src: string; at: number; volume?: number; dur?: number}[];
};

export const timeLines = (lines: ChintuLine[]) => {
  let t = 0;
  return lines.map((l) => {
    const a = l.at ?? t + (l.pre ?? 0.15);
    t = a + l.dur;
    return {...l, a, e: a + l.dur};
  });
};
export const chintuDuration = (p: ChintuProps) => {
  const L = timeLines(p.lines);
  return L[L.length - 1].e + (p.tail ?? 0.8) + NAME_PAUSE;
};

const W = 1920, H = 1080, GY = 915;
const ease = Easing.inOut(Easing.cubic);
const pop = Easing.out(Easing.back(2.2));
const ip = (t: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  t <= a ? v0 : t >= b ? v1 : v0 + (v1 - v0) * e((t - a) / (b - a));
export const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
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
const zoom = (k: number, cx: number, cy: number) => `translate(${cx},${cy}) scale(${k.toFixed(4)}) translate(${-cx},${-cy})`;

export const Piece: React.FC<{d: string; fill: string; flat?: boolean; marker?: boolean; opacity?: number; children?: React.ReactNode}> = ({d, fill, flat, marker = true, opacity, children}) => (
  <g filter={`url(#${flat ? 'flat' : 'cut'})`} opacity={opacity}>
    <path d={d} fill={fill} />
    {marker && <path d={d} fill="url(#mk)" />}
    {children}
  </g>
);
export const Line: React.FC<{d: string; w?: number; c?: string}> = ({d, w = 7, c = '#1E1A1A'}) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

export const Defs = () => (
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
type Mouth = 'smile' | 'open' | 'o' | 'worried' | 'grin' | 'frown' | 'strain' | 'laugh';
const mouthEl = (m: Mouth, y: number, k = 1) => {
  switch (m) {
    case 'open': return <Piece d={ell(0, y + 4, 17 * k, 21 * k)} fill="#7A1E2A" flat marker={false}><path d={ell(0, y + 16 * k, 10 * k, 6 * k)} fill="#E86A7A" /></Piece>;
    // a big open laugh: wide half-moon, top teeth, tongue (used by ChintuAvatar)
    case 'laugh': {
      const m = `M${-40 * k},${y - 12} Q0,${y + 62 * k} ${40 * k},${y - 12} Z`;
      return (
        <Piece d={m} fill="#7A1E2A" flat marker={false}>
          <clipPath id={`laugh${y}${k}`}><path d={m} /></clipPath>
          <g clipPath={`url(#laugh${y}${k})`}>
            <path d={`M${-29 * k},${y - 8} L${29 * k},${y - 8} L${26 * k},${y + 3} Q0,${y + 6} ${-26 * k},${y + 3} Z`} fill="#FFF" />
            <path d={ell(0, y + 20 * k, 18 * k, 9 * k)} fill="#E86A7A" />
          </g>
        </Piece>
      );
    }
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
// heap of mangoes on top of the basket; level 1..5 adds rows (local coords, rim at y=-210)
const HEAP: [number, number][][] = [
  [[-132, -222], [-66, -230], [0, -226], [66, -232], [132, -222]],
  [[-100, -270], [-34, -276], [34, -272], [100, -268]],
  [[-66, -316], [0, -322], [66, -314]],
  [[-34, -360], [34, -358]],
  [[0, -400]],
];
const Basket: React.FC<{level: number; handle?: boolean}> = ({level, handle = true}) => {
  const hw = (y: number) => 130 + 45 * (-y / 200) - 14;
  return (
    <g>
      {handle && <Line d="M-162,-212 C-170,-470 170,-470 162,-212" w={20} c="#8E5A26" />}
      {HEAP.slice(0, Math.max(1, Math.round(level))).flat().map(([x, y], i) => (
        <Mango key={i} x={x} y={y} rot={(i * 37) % 50 - 25} />
      ))}
      <Piece d="M-130,0 L130,0 L175,-200 L-175,-200 Z" fill="#C98A3E">
        {[-50, -100, -150].map((y) => <path key={y} d={`M${-hw(y)},${y} L${hw(y)},${y}`} stroke="#8E5A26" strokeWidth={6} />)}
        {[-0.66, -0.33, 0, 0.33, 0.66].map((f) => <path key={f} d={`M${f * 112},-12 L${f * 150},-188`} stroke="#A46A2C" strokeWidth={5} />)}
      </Piece>
      <Piece d={rect(-190, -224, 190, -196)} fill="#A86E30" flat />
    </g>
  );
};

// ---------------------------------------------------------------- kids (feet at (0,0), head top near y=-520)
type KidLook = {
  raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number]; brows?: Brows; tilt?: number;
  happyEyes?: boolean; smileEyes?: boolean; armLen?: number; holdL?: boolean; holdR?: boolean; bite?: boolean; back?: boolean; sweat?: number;
};
type KidStyle = {skin: string; shirt: string; shorts?: string; frock?: string; star?: boolean; girl?: boolean};
export const CHINTU: KidStyle = {skin: '#D9955F', shirt: '#FF3B30', shorts: '#2E6BF0', star: true};
const CHINNI: KidStyle = {skin: '#C98252', shirt: '#FFC21F', frock: '#FFC21F', girl: true};
const KID_A: KidStyle = {skin: '#B87447', shirt: '#12B76A', shorts: '#7A4FD6'};
const KID_B: KidStyle = {skin: '#D9955F', shirt: '#FF7FB0', frock: '#FF7FB0', girl: true};

export const Kid: React.FC<KidLook & {s: KidStyle}> = ({s, raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0,
  happyEyes, smileEyes, armLen = 125, holdL, holdR, bite, back, sweat = 0}) => {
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
          <Piece d={ell(sd * 40, -12, 30, 14)} fill={s.girl ? '#C2185B' : '#5B3A29'} flat marker={false} />
        </g>
      ))}
      {!s.girl && <Piece d="M-78,-188 L78,-188 L86,-110 L10,-110 L0,-132 L-10,-110 L-86,-110 Z" fill={s.shorts!} />}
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
              ) : smileEyes ? (
                // open but squeezed up by the cheeks: an arched eye, the lower lid curving up, pupil peeking
                <g key={ex}>
                  <clipPath id={`se${ex}`}><path d={`M${ex - 20},${-380} Q${ex},${-428} ${ex + 20},${-380} Q${ex},${-386} ${ex - 20},${-380} Z`} /></clipPath>
                  <Piece d={`M${ex - 20},${-380} Q${ex},${-428} ${ex + 20},${-380} Q${ex},${-386} ${ex - 20},${-380} Z`} fill="#FFFDF4" flat marker={false}>
                    <g clipPath={`url(#se${ex})`}>
                      <path d={ell(ex + look[0] * 5, -392, 10, 12)} fill="#1E1A1A" />
                      <path d={ell(ex + look[0] * 5 - 3, -397, 3.5, 3.5)} fill="#FFF" />
                    </g>
                  </Piece>
                  <Line d={`M${ex - 22},${-379} Q${ex},${-430} ${ex + 22},${-379}`} w={6} />
                </g>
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
export const Cloud: React.FC<{x: number; y: number; k: number; c?: string}> = ({x, y, k, c = '#FFFFFF'}) => (
  <Piece fill={c} d={`M${x},${y} C${x - 10},${y - 60 * k} ${x + 70 * k},${y - 90 * k} ${x + 110 * k},${y - 50 * k} C${x + 140 * k},${y - 110 * k} ${x + 240 * k},${y - 90 * k} ${x + 240 * k},${y - 30 * k} C${x + 300 * k},${y - 40 * k} ${x + 310 * k},${y + 20 * k} ${x + 260 * k},${y + 30 * k} L${x + 10},${y + 30 * k} C${x - 40 * k},${y + 30 * k} ${x - 40 * k},${y} ${x},${y} Z`} />
);
const TREE_MANGOES: [number, number][] = [[150, 400], [250, 300], [420, 260], [520, 400], [330, 420], [210, 200], [470, 170], [600, 300], [90, 300], [380, 120]];
const Yard: React.FC<{t: number; dusk: number; treeMangoes: number}> = ({t, dusk, treeMangoes}) => (
  <g>
    <rect width={W} height={H} fill="url(#sky)" />
    <rect width={W} height={H} fill="url(#dusk)" opacity={dusk * 0.75} />
    <rect width={W} height={H} fill="url(#mkbg)" />
    <Piece d={ell(1700, 150 + dusk * 260, 80, 80)} fill={dusk > 0.5 ? '#FF8A2A' : '#FFD21F'} />
    <Cloud x={700 + ((t * 20) % 500)} y={180} k={0.7} />
    <Cloud x={1250 - ((t * 14) % 400)} y={300} k={0.55} c="#F4FBFF" />
    {/* far hills + hut */}
    <Piece d={`M-20,760 C300,600 600,640 900,720 C1200,620 1600,600 1940,700 L1940,900 L-20,900 Z`} fill="#7ED957" flat />
    <Piece d={rect(1560, 560, 1840, 790)} fill="#FFC79A" flat>
      <path d={rect(1660, 650, 1740, 790)} fill="#6B4226" />
    </Piece>
    <Piece d="M1530,575 L1700,440 L1870,575 Z" fill="#D8A13A" flat />
    {/* ground */}
    <Piece d={`M-20,860 ${zig(-20, 1940, 860, 18, 44)} L1940,1100 L-20,1100 Z`} fill="#45CC5C" />
    <Piece d={ell(1000, 975, 760, 70)} fill="#E0A15C" flat />
    {/* mango tree */}
    <Piece d="M280,930 C300,720 280,580 240,470 L300,462 C330,560 360,500 390,430 L436,444 C392,540 372,720 392,930 Z" fill="#8A5A36" />
    {[[330, 330, 290, 200, '#178F3A'], [160, 380, 160, 120, '#1FAE45'], [520, 370, 170, 130, '#1FAE45'], [340, 190, 200, 130, '#2EC458']].map(([x, y, rx, ry, c], i) => (
      <Piece key={i} d={ell(x as number, y as number, rx as number, ry as number)} fill={c as string} />
    ))}
    {TREE_MANGOES.slice(0, treeMangoes).map(([x, y], i) => (
      <g key={i}>
        <path d={`M${x},${y - 46} L${x},${y - 26}`} stroke="#5B3A29" strokeWidth={4} />
        <Mango x={x} y={y} k={0.8} rot={95} />
      </g>
    ))}
    {/* little flowers */}
    {[[700, 905], [1300, 1040], [1650, 920], [120, 1000]].map(([x, y], i) => (
      <Piece key={i} d={ell(x, y, 14, 14)} fill={['#FF4F6D', '#FFD21F', '#FFFFFF', '#FF8A2A'][i]} flat marker={false} />
    ))}
  </g>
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

// ---------------------------------------------------------------- captions: one cue per line, long lines split at `split`
export const captionCues = (lines: ChintuLine[]) => {
  const out: {a: number; b: number; text: string}[] = [];
  timeLines(lines).forEach((l) => {
    if (l.split) {
      const words = l.text.split(' ');
      const cut = l.text.search(/[?.!,]\s/) + 1;
      const first = l.text.slice(0, cut).trim(), rest = l.text.slice(cut).trim();
      const m = l.a + l.dur * l.split;
      if (cut > 0 && words.length > 1) {
        out.push({a: l.a, b: m, text: first});
        out.push({a: m, b: l.e + 0.15, text: rest});
        return;
      }
    }
    out.push({a: l.a, b: l.e + 0.15, text: l.text});
  });
  return out;
};

// ---------------------------------------------------------------- the film
export const Chintu: React.FC<ChintuProps> = ({lines, audio, title = 'అన్నీ నావే!', captions = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  const F = timeLines(lines)[1].a + (timeLines(lines)[1].cutAt ?? timeLines(lines)[1].dur * 0.45); // clouds closed: the story stops here for the channel name
  const t = storyTime(tReal, F);
  const tc = frame / fps; // captions follow real time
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
  const CUT1 = L[1].a + (L[1].cutAt ?? L[1].dur * 0.45); // hook -> "ఇదంతా…" flashback (inside the narrator's pause)
  const HOLD0 = CUT1 - 0.25, HOLD1 = CUT1 + 0.25;  // clouds fully closed for 0.5 s (inside the narrator's pause)
  const TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;    // clouds gather in / drift away
  const DROP = [L[2].a + 0.2, L[2].a + 0.8];      // two mangoes drop into his basket
  const CHINNI_IN = L[2].e - 0.2;                 // she skips in
  const GROW1 = L[4].e - 0.15;                    // 1st "అన్నీ నావే" -> basket grows
  const SAG = L[5].a + L[5].dur * 0.55;           // heavier
  const GROW2 = L[7].e - 0.15;                    // 2nd -> huge, thumps to the ground
  const PULL = GROW2 + 0.5;                       // tries to drag it
  const LEAVE = L[9].a;                           // Chinni turns and walks off
  const LONELY = L[9].a + L[9].dur * 0.42;        // "ఇప్పుడు చింటూ ఒక్కడే"
  const CROW_IN = L[10].a - 1.1;
  const BACK = L[11].a + 0.2;                     // Chinni runs back
  const GIVE = [L[11].e - 0.55, L[12].a + 0.75, L[13].a + 0.55, L[13].a + 0.75];
  const KIDS_IN = L[13].a - 0.7;
  const LIFT = L[13].e + 0.1;                     // light now: up over his head
  const EAT = L[14].a - 0.2;
  const TITLE = L[16].a + 0.3;
  const CARD = L[17].a - 0.3, TAP = L[17].e - 0.5;
  const END = L[L.length - 1].e + 1;

  // ---- basket: size, heap and where it is
  const sz = t < GROW1 ? 1 : t < GROW2 ? 1 + 0.45 * ip(t, GROW1, GROW1 + 0.5, 0, 1, pop)
    : t < GIVE[0] + 0.35 ? 1.45 + 2.05 * ip(t, GROW2, GROW2 + 0.6, 0, 1, pop)
    : 3.5 - 0.75 * ip(t, GIVE[0] + 0.35, GIVE[0] + 0.75, 0, 1, pop) - 0.75 * ip(t, GIVE[1] + 0.35, GIVE[1] + 0.75, 0, 1, pop)
      - 0.8 * ip(t, GIVE[3] + 0.35, GIVE[3] + 0.75, 0, 1, pop);
  const level = t < DROP[0] + 0.3 ? 1 : t < DROP[1] + 0.3 ? 2 : t < GROW1 ? 3 : t < GROW2 ? 4 : t < GIVE[0] + 0.35 ? 5 : t < GIVE[1] + 0.35 ? 4 : t < GIVE[3] + 0.35 ? 3 : 2;
  const KX = 1020; // Chintu
  const KS = 0.8;
  const held = [KX, 930 - KS * 70], ground = [640, GY + 15], over = [KX, 930 - KS * 530], side = [800, GY + 30];
  const bs0 = KS * 0.5; // basket scale when sz = 1
  let bpos = held, bs = bs0 * sz, inArms = true, overhead = false;
  if (t < CUT1) { bpos = ground; bs = bs0 * 3.5; inArms = false; }
  else if (t >= GROW2 && t < LIFT) {
    const f = ip(t, GROW2, GROW2 + 0.35, 0, 1, Easing.in(Easing.quad));
    bpos = [held[0] + (ground[0] - held[0]) * f, held[1] + (ground[1] - held[1]) * f]; inArms = false;
  } else if (t >= LIFT && t < EAT) {
    const f = ip(t, LIFT, LIFT + 0.45, 0, 1);
    bpos = quad(f, ground, [830, 300], over); bs = bs0 * ip(t, LIFT, LIFT + 0.45, 1.2, 1.0); inArms = false; overhead = f > 0.6;
  } else if (t >= EAT) {
    const f = ip(t, EAT, EAT + 0.4, 0, 1);
    bpos = quad(f, over, [880, 400], side); bs = bs0; inArms = false; overhead = f < 0.4;
  }
  const basketTop = bpos[1] - bs * 330;

  // ---- camera + dusk
  const hook = t < CUT1;
  const dusk = hook ? 0.55 : ip(t, LONELY - 0.3, LONELY + 0.9, 0, 0.55) * (1 - ip(t, BACK, BACK + 1.2, 0, 1));
  let cam = zoom(1.0, 960, 540);
  if (hook) cam = zoom(ip(t, 0, CUT1, 1.32, 1.42, Easing.linear), 840, 640);
  else if (t < L[3].a) cam = zoom(ip(t, CUT1, L[3].a, 1.0, 1.06, Easing.linear), 760, 560);
  else if (t < LONELY) cam = zoom(ip(t, L[3].a, L[3].a + 0.8, 1.06, 1.14) + ip(t, GROW2, GROW2 + 0.25, 0, 0.04) - ip(t, GROW2 + 0.25, GROW2 + 0.6, 0, 0.04), 1080, 620);
  else if (t < BACK) cam = zoom(ip(t, LONELY, LONELY + 1.2, 1.14, 0.98) + ip(t, CROW_IN + 0.6, CROW_IN + 1.6, 0, 0.18), 860, 560);
  else if (t < CARD) cam = zoom(ip(t, BACK, BACK + 0.8, 1.16, 1.0) + ip(t, EAT, CARD, 0, 0.05, Easing.linear), 960, 600);

  // ---- Chintu
  const pulling = hook || (t >= PULL && t < GIVE[0]);
  const lean = pulling ? 9 + (step % 3) : t >= SAG && t < GROW2 ? 3 : 0;
  const ownIt = t >= L[4].a && t < GROW2 + 0.2; // hugs the basket, turns from Chinni
  const lonely = !hook && t >= LONELY && t < CROW_IN + 1.2;
  const relieved = t >= LIFT;
  let cRaiseL = 26, cRaiseR = 26, cArm = 125, cHoldR = false;
  if (inArms) { cRaiseL = ownIt ? 14 : 8; cRaiseR = ownIt ? 14 : 8; }
  if (pulling) { cRaiseL = 92 + (step % 2) * 4; cRaiseR = -70; }
  else if (t >= GIVE[0] - 0.4 && t < LIFT) {
    // hands out mangoes: right arm to Chinni, left to the crow and the kids
    const g = GIVE.find((x) => t >= x - 0.4 && t < x + 0.5);
    cRaiseR = g !== undefined && (g === GIVE[0] || g === GIVE[3]) ? 75 : 20;
    cRaiseL = g !== undefined && (g === GIVE[1] || g === GIVE[2]) ? 70 : 20;
  }
  if (overhead) { cRaiseL = 168; cRaiseR = 168; cArm = 205; }
  if (t >= EAT + 0.3) { cRaiseL = 20; cRaiseR = 150; cHoldR = true; }
  const cMouth: Mouth = hook ? say('chintu', 'strain') : pulling ? say('chintu', 'strain', 'open')
    : t >= EAT + 0.3 ? say('chintu', flap ? 'grin' : 'smile') : relieved ? say('chintu', 'grin')
    : lonely ? 'frown' : ownIt ? say('chintu', t >= SAG ? 'worried' : 'grin') : say('chintu', t < L[3].a ? 'grin' : 'smile');
  const cLook: [number, number] = pulling ? [-1, 0.2] : t < L[3].a && t >= CUT1 ? [-0.6, -1] : ownIt ? [-1, 0] : lonely ? [0, 1]
    : t >= CROW_IN && t < BACK ? [-1, -0.8] : [1, 0];
  const kidY = 930 + (t >= SAG && t < GROW2 ? 14 : 0) + (overhead ? 0 : 0);

  // ---- Chinni: skips in, asks, walks off (back view), runs back, gets a mango, eats
  const NX = 1480;
  let nx = NX, nBack = false, nWalk = false;
  if (t < CHINNI_IN) nx = 2300;
  else if (t < CHINNI_IN + 1.0) { nx = ip(t, CHINNI_IN, CHINNI_IN + 1.0, 2300, NX); nWalk = true; }
  else if (t >= LEAVE && t < BACK) { nBack = true; nx = ip(t, LEAVE + 0.3, LEAVE + 2.4, NX, 2350, Easing.in(Easing.quad)); nWalk = nx < 2300; }
  else if (t >= BACK && t < BACK + 0.9) { nx = ip(t, BACK, BACK + 0.9, 2350, NX); nWalk = true; }
  const nGot = t >= GIVE[0] + 0.4;
  const nMouth: Mouth = t >= LEAVE && t < BACK ? 'frown' : t >= EAT + 0.3 ? say('chinni', 'grin') : nGot ? say('chinni', 'grin')
    : t >= GROW1 && t < BACK ? say('chinni', 'worried') : say('chinni', 'smile');
  const nRaiseL = t >= EAT + 0.3 ? 150 : t >= GIVE[0] - 0.5 && t < GIVE[0] + 0.6 ? 62 : (talking('chinni') && t < LEAVE) ? 58 : 18;

  // ---- other kids run in
  const aX = ip(t, KIDS_IN, KIDS_IN + 0.9, -250, 380);
  const bX = ip(t, KIDS_IN, KIDS_IN + 0.9, 2250, 1760);
  const kidsRun = t >= KIDS_IN && t < KIDS_IN + 0.9;

  // ---- crow
  const perchBasket = [ground[0] + 20, ground[1] - KS * 0.5 * 3.5 * 330 - 52];
  const branch = [560, 300];
  let crow: number[] | null = null, flying = false;
  const crowGot = t >= GIVE[1] + 0.4;
  if (t >= CROW_IN && t < CROW_IN + 1.0) { crow = quad(ease((t - CROW_IN) / 1.0), [-200, -100], [300, -60], perchBasket); flying = true; }
  else if (t >= CROW_IN + 1.0 && t < GIVE[1] + 0.7) crow = [perchBasket[0], ground[1] - bs * 330 - 52];
  else if (t >= GIVE[1] + 0.7 && t < GIVE[1] + 1.5) { crow = quad(ease((t - GIVE[1] - 0.7) / 0.8), [perchBasket[0], ground[1] - bs * 330 - 52], [500, 160], branch); flying = true; }
  else if (t >= GIVE[1] + 1.5) crow = branch;

  // ---- mangoes in flight (from the heap to each receiver's hand)
  const hand = (x: number, side: -1 | 1, raise: number, k = KS) => {
    const r = (raise * Math.PI) / 180;
    return [x + k * side * (70 + 125 * Math.sin(r)), 930 + k * (-285 + 125 * Math.cos(r))];
  };
  const targets = [hand(NX, -1, 62), [(crow ?? perchBasket)[0] + 124, (crow ?? perchBasket)[1] - 20], hand(380, 1, 60), hand(1760, -1, 60)];
  const flights = GIVE.map((g, i) => {
    if (t < g || t >= g + 0.45) return null;
    const p = quad(ip(t, g, g + 0.45, 0, 1, Easing.inOut(Easing.quad)), [ground[0], basketTop], [(ground[0] + targets[i][0]) / 2, Math.min(basketTop, targets[i][1]) - 260], targets[i]);
    return <Mango key={i} x={p[0]} y={p[1]} k={0.75} rot={(t - g) * 600} />;
  });

  const basketEl = (
    <g transform={`translate(${bpos[0].toFixed(1)},${bpos[1].toFixed(1)}) scale(${bs.toFixed(3)}) ${jit('bk', 1)}`}>
      <Basket level={level} handle={!inArms} />
    </g>
  );

  const scene = (
    <g transform={cam}>
      <Yard t={t} dusk={dusk} treeMangoes={hook ? 3 : t < DROP[0] ? 10 : t < DROP[1] ? 9 : 8} />
      {/* mangoes dropping from the tree into his basket */}
      {!hook && DROP.map((d, i) => t >= d && t < d + 0.45 && (
        <Mango key={i} x={ip(t, d, d + 0.45, TREE_MANGOES[i][0], held[0] - 20 + i * 40, Easing.linear)} y={ip(t, d, d + 0.45, TREE_MANGOES[i][1], held[1] - 60, Easing.in(Easing.quad))} k={0.8} rot={95 + (t - d) * 400} />
      ))}
      {!inArms && !overhead && basketEl}
      {/* other kids */}
      {t >= KIDS_IN && (
        <>
          <g transform={`translate(${aX.toFixed(1)},${(930 - (kidsRun ? Math.abs(Math.sin(t * 14)) * 18 : 0)).toFixed(1)}) scale(${KS}) ${jit('ka', 1.3)}`}>
            <Kid s={KID_A} kick={kidsRun ? kick(18) : 0} raiseR={t >= EAT + 0.3 ? 150 : t >= GIVE[2] - 0.4 && t < GIVE[2] + 0.6 ? 60 : 14} holdR={t >= GIVE[2] + 0.4}
              mouth={t >= EAT + 0.3 ? (flap ? 'grin' : 'smile') : 'grin'} look={[1, 0]} happyEyes={t >= EAT + 0.6} bite={t >= EAT + 0.8} />
          </g>
          <g transform={`translate(${bX.toFixed(1)},${(930 - (kidsRun ? Math.abs(Math.sin(t * 14 + 1)) * 18 : 0)).toFixed(1)}) scale(${KS}) ${jit('kb', 1.3)}`}>
            <Kid s={KID_B} kick={kidsRun ? kick(18) : 0} raiseL={t >= EAT + 0.3 ? 150 : t >= GIVE[3] - 0.4 && t < GIVE[3] + 0.6 ? 60 : 14} holdL={t >= GIVE[3] + 0.4}
              mouth={t >= EAT + 0.3 ? (flap ? 'smile' : 'grin') : 'grin'} look={[-1, 0]} happyEyes={t >= EAT + 0.9} bite={t >= EAT + 1.0} />
          </g>
        </>
      )}
      {/* Chinni */}
      {nx < 2280 && (
        <g transform={`translate(${nx.toFixed(1)},${(930 - (nWalk ? Math.abs(Math.sin(t * 10)) * 14 : 0)).toFixed(1)}) scale(${KS}) ${jit('nn', 1.3)}`}>
          <Kid s={CHINNI} back={nBack} kick={nWalk ? kick(14) : 0} raiseL={nRaiseL} raiseR={nBack ? 6 : 14} holdL={nGot} bite={t >= EAT + 0.8}
            mouth={nMouth} brows={t >= GROW1 && t < BACK && !nGot ? 'worried' : 'normal'} look={t >= GROW2 && t < LEAVE ? [-1, 0.5] : [-1, 0]}
            happyEyes={t >= L[14].e && t < EAT + 2.5 ? false : t >= EAT + 0.3 && !talking('chinni')} tilt={talking('chinni') ? (flap ? -3 : 3) : 0} />
        </g>
      )}
      {/* Chintu */}
      <g transform={`translate(${KX},${kidY}) rotate(${lean} 0 0) scale(${KS}) ${jit('kid', 1.2)}`}>
        <Kid s={CHINTU} raiseL={cRaiseL} raiseR={cRaiseR} armLen={cArm} holdR={cHoldR} bite={t >= EAT + 1.2}
          kick={pulling ? (step % 4 < 2 ? 8 : -4) : 0} mouth={cMouth} look={cLook}
          brows={pulling ? 'worried' : lonely ? 'worried' : ownIt && t < SAG ? 'cross' : ownIt ? 'worried' : 'normal'}
          happyEyes={t >= EAT + 0.6 && !talking('chintu') && t < CARD} tilt={talking('chintu') ? (flap ? 3 : -3) : lonely ? -6 : 0}
          sweat={pulling || (t >= SAG && t < GROW2) ? (step % 6) / 6 : 0} />
        {inArms && (
          <g transform={`translate(0,-70) scale(${(0.45 * sz).toFixed(3)})`}>
            <Basket level={Math.min(level, 3)} handle={false} />
          </g>
        )}
      </g>
      {overhead && basketEl}
      {flights}
      {crow && (
        <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) scale(-0.9,0.9) ${jit('crow', 2)}`}>
          <Crow wing={flying ? (step % 2 ? -40 : 30) : talking('kaaki') ? 6 : 0} beakOpen={talking('kaaki') && flap} mango={crowGot} />
        </g>
      )}
      {/* pops: growth and shrink bursts */}
      {[GROW1, GROW2, GIVE[0] + 0.35, GIVE[1] + 0.35, GIVE[3] + 0.35].map((p, j) => t >= p && t < p + 0.5 && [0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2, d = ip(t, p, p + 0.5, 40, 150 + j * 10);
        const c = j < 2 ? ['#FF4F6D', '#FFD21F'] : ['#FFFFFF', '#8FD8FF'];
        const cx = j < 1 ? KX : ground[0], cy = j < 1 ? held[1] - 60 : basketTop;
        return <Piece key={`${j}${i}`} d={ell(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, 10, 10)} fill={c[i % 2]} flat marker={false} opacity={ip(t, p + 0.25, p + 0.5, 1, 0)} />;
      }))}
    </g>
  );

  // ---- 'going back in time': paper clouds gather from the edges, cover the frame for 0.5 s, then drift away onto the past
  const trOn = t >= TR0 && t < TR1;
  const k = t < HOLD0 ? ip(t, TR0, HOLD0, 0, 1) : t < HOLD1 ? 1 : ip(t, HOLD1, TR1, 1, 0);
  const ripple = 60 * k;
  const memoryTint = t >= CUT1 ? ip(t, HOLD1, HOLD1 + 2.0, 0.22, 0) : 0;
  const drift = (t - TR0) * 14;
  const CLOUDS: [number, number, number][] = [
    [-0.9, -0.75, 1.5], [0, -0.95, 1.7], [0.9, -0.75, 1.5], [-1, 0, 1.6], [1, 0, 1.6], [-0.9, 0.75, 1.5], [0, 0.95, 1.7], [0.9, 0.75, 1.5],
    [-0.45, -0.4, 1.9], [0.45, -0.4, 1.9], [-0.45, 0.4, 1.9], [0.45, 0.4, 1.9], [0, 0, 2.1],
  ];
  const transition = trOn ? (
    <g>
      <rect width={W} height={H} fill="#FFF6DC" opacity={ip(k, 0.55, 1, 0, 1)} />
      {CLOUDS.map(([dx, dy, sc], i) => {
        // closed: each cloud sits near its spot over the frame; open: pushed far out along its direction
        const out = 1 - k, dir = Math.hypot(dx, dy) || 1;
        const cx = 960 + dx * 700 + (dx / dir || (i % 2 ? 1 : -1)) * out * 1500 + Math.sin(drift * 0.1 + i) * 10;
        const cy = 540 + dy * 430 + (dy / dir) * out * 1000;
        return <Cloud key={i} x={cx - 150 * (sc + 0.3)} y={cy + 10 * sc} k={sc + 0.3} c={i % 3 === 0 ? '#EAF6FF' : '#FFFFFF'} />;
      })}
      {Array.from({length: 14}).map((_, i) => {
        const a = random(`sp${i}`) * Math.PI * 2 + drift * 0.02, d = 160 + random(`sd${i}`) * 420;
        return <Piece key={`s${i}`} d={ell(960 + Math.cos(a) * d * 1.4, 540 + Math.sin(a) * d * 0.8, 8, 8)} fill={['#FFD21F', '#FF7FB0', '#8FD8FF'][i % 3]} flat marker={false} opacity={ip(k, 0.6, 1, 0, 0.9)} />;
      })}
    </g>
  ) : null;

  const capCues = captions ? captionCues(lines) : [];
  const cue = capCues.find((c) => tc >= c.a && tc < c.b);

  return (
    <AbsoluteFill style={{backgroundColor: '#6EC1E8'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g transform={jit('all', 0.6)} filter={ripple > 1 ? 'url(#dream)' : undefined}>{scene}</g>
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
      {cue && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center'}}>
          <div style={{fontFamily: telugu, fontWeight: 700, fontSize: 54, lineHeight: 1.25, color: '#2B2350', background: '#FFF6DC',
            padding: '10px 34px 2px', borderRadius: 22, boxShadow: '6px 8px 0 rgba(27,42,58,0.28)', maxWidth: 1500, textAlign: 'center'}}>
            {cue.text}
          </div>
        </div>
      )}
      <PausedAudio audio={audio} F={F} lines={timeLines(lines)} />
    </AbsoluteFill>
  );
};
