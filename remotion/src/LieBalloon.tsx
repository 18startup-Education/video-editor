// "అబద్ధాల బెలూన్" (The Lie Balloon) - 60 s paper cut-out sample for the Telugu kids channel.
// Same look as PaperTale: SVG paper pieces, marker texture, drop shadows, stop motion on twos with jitter.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';

const {fontFamily: telugu} = loadFont();

type Who = 'nar' | 'chintu' | 'amma' | 'kaaki';
export type Sub = {a: number; b: number; who: Who; text: string};
export type LieBalloonProps = {
  audio: {src: string; at: number; volume?: number; dur?: number}[];
  subs?: Sub[];
  hugArm?: 'behind' | 'front'; // ending: Amma's arm around his back, or her hand on top of his head
};

export const DEFAULT_SUBS: Sub[] = [
  // 60 s version: ElevenLabs voices (NMB, Vandana, Punnamaraju, Sesha B); b = line end + 0.2 s
  {a: 0.10, b: 1.63, who: 'chintu', text: 'అమ్మా! కాపాడు!'},
  {a: 1.50, b: 6.58, who: 'nar', text: 'చింటూ గాల్లో ఎందుకు ఎగురుతున్నాడు? ఇదంతా ఒక చిన్న అబద్ధంతో మొదలైంది.'},
  {a: 6.50, b: 8.61, who: 'amma', text: 'చింటూ, పళ్ళు తోముకున్నావా?'},
  {a: 8.52, b: 10.20, who: 'chintu', text: 'ఆఁ, తోముకున్నా!'},
  {a: 10.12, b: 11.84, who: 'amma', text: 'సరే, ఈ పాలు తాగు.'},
  {a: 11.75, b: 14.10, who: 'chintu', text: 'ఇదేంటి? ఎర్ర బెలూన్!'},
  {a: 14.00, b: 20.70, who: 'nar', text: 'ఆ బెలూన్ చింటూకి మాత్రమే కనిపించింది. దాన్నే చూస్తూ ఉంటే… చేయి తగిలి పాల గ్లాసు కింద పడింది!'},
  {a: 20.65, b: 22.47, who: 'amma', text: 'పాలు ఎవరు ఒలకబోశారు?'},
  {a: 22.40, b: 22.94, who: 'chintu', text: 'పిల్లి!'},
  {a: 22.85, b: 25.29, who: 'nar', text: 'ప్రతి అబద్ధానికీ బెలూన్ పెరిగింది.'},
  {a: 25.30, b: 27.91, who: 'amma', text: 'చింటూ! నీ కాళ్ళు నేల మీద లేవే!'},
  {a: 27.82, b: 29.54, who: 'chintu', text: 'అది నా మ్యాజిక్!'},
  {a: 29.45, b: 31.44, who: 'chintu', text: 'అయ్యో! ఆగు, ఆగు!'},
  {a: 31.35, b: 32.29, who: 'amma', text: 'చింటూ!'},
  {a: 34.00, b: 37.39, who: 'chintu', text: 'ఇంత పైకి వచ్చేశా… అమ్మ కనిపించట్లేదు.'},
  {a: 38.10, b: 41.89, who: 'kaaki', text: 'ఈ బెలూన్ నిండా నీ అబద్ధాలే. నిజం చెప్పు, అది తగ్గుతుంది.'},
  {a: 41.80, b: 44.11, who: 'chintu', text: 'అమ్మా! పాలు నేనే ఒలకబోశా!'},
  {a: 44.15, b: 45.79, who: 'chintu', text: 'అది మ్యాజిక్ కాదు!'},
  {a: 45.80, b: 48.02, who: 'chintu', text: 'పళ్ళు కూడా తోముకోలేదు!'},
  {a: 49.70, b: 52.44, who: 'amma', text: 'నిజం చెప్పావు. అదే నాకు సంతోషం.'},
  {a: 52.40, b: 56.74, who: 'nar', text: 'అబద్ధం మనల్ని దూరం చేస్తుంది. నిజం మళ్ళీ దగ్గరికి తెస్తుంది.'},
  {a: 56.80, b: 60.01, who: 'nar', text: 'ఇలాంటి మంచి నీతి కథల కోసం, ఇప్పుడే ఫాలో చేయండి!'},
];

const W = 1920, H = 1080;
// flashback: the clouds close at FREEZE s; the story then pauses NAME_PAUSE s for the channel name (everything after moves later)
export const FREEZE = 3.35, NAME_PAUSE = 0.95;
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
const zoom = (k: number, cx: number, cy: number) => `translate(${cx},${cy}) scale(${k.toFixed(4)}) translate(${-cx},${-cy})`;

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
    <filter id="fibre" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.06" numOctaves={4} seed={21} result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2.2 -1.0" />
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
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.72" stopColor="#13202E" stopOpacity="0" /><stop offset="1" stopColor="#13202E" stopOpacity="0.16" />
    </radialGradient>
  </defs>
);

// ---------------------------------------------------------------- characters
type Mouth = 'smile' | 'open' | 'o' | 'worried' | 'grin' | 'frown';
const mouthEl = (m: Mouth, y: number, k = 1) => {
  switch (m) {
    case 'open': return <Piece d={ell(0, y + 4, 17 * k, 21 * k)} fill="#7A1E2A" flat marker={false}><path d={ell(0, y + 16 * k, 10 * k, 6 * k)} fill="#E86A7A" /></Piece>;
    case 'o': return <Piece d={ell(0, y + 2, 10 * k, 11 * k)} fill="#7A1E2A" flat marker={false} />;
    case 'grin': return <Piece d={`M${-30 * k},${y - 6} Q0,${y + 36 * k} ${30 * k},${y - 6} Z`} fill="#7A1E2A" flat marker={false}><path d={`M${-26 * k},${y - 4} L${26 * k},${y - 4} L${22 * k},${y + 4} L${-22 * k},${y + 4} Z`} fill="#FFF" /></Piece>;
    case 'worried': return <Line d={`M${-20 * k},${y + 6} Q0,${y - 10} ${20 * k},${y + 6}`} />;
    case 'frown': return <Line d={`M${-18 * k},${y + 6} Q0,${y - 2} ${18 * k},${y + 6}`} />;
    default: return <Line d={`M${-24 * k},${y - 4} Q0,${y + 20 * k} ${24 * k},${y - 4}`} />;
  }
};
const browsEl = (kind: 'normal' | 'worried' | 'up' | 'cross', ex: number, y: number) => {
  const up = kind === 'up' ? -12 : 0;
  const tilt = kind === 'worried' ? 8 : kind === 'cross' ? -8 : 0;
  return (
    <>
      <Line d={`M${-ex - 18},${y + up} L${-ex + 16},${y + up - tilt}`} w={7} />
      <Line d={`M${ex + 18},${y + up} L${ex - 16},${y + up - tilt}`} w={7} />
    </>
  );
};

const CSKIN = '#D9955F', RED = '#FF3B30';
type KidProps = {
  raiseL?: number; raiseR?: number; kick?: number; mouth?: Mouth; look?: [number, number];
  brows?: 'normal' | 'worried' | 'up'; tilt?: number; happyEyes?: boolean;
  balloon?: {r: number; mode: 'wrist' | 'hang'; wob?: number};
};
// local coords: feet at (0,0), head top near y=-520
const kidHand = (side: -1 | 1, raise: number, len = 125) => {
  const r = (raise * Math.PI) / 180;
  return [side * (70 + len * Math.sin(r)), -285 + len * Math.cos(r)];
};
const Balloon: React.FC<{cx: number; cy: number; r: number}> = ({cx, cy, r}) => (
  <g>
    <Piece d={`M${cx - 12},${cy + r + 16} L${cx},${cy + r - 4} L${cx + 12},${cy + r + 16} Z`} fill="#B8242B" flat marker={false} />
    <Piece d={ell(cx, cy, r * 0.86, r)} fill="#FF2D3F">
      <path d={ell(cx - r * 0.36, cy - r * 0.42, r * 0.15, r * 0.27, 25)} fill="#FFF" opacity={0.55} />
      <path d={ell(cx - r * 0.18, cy - r * 0.72, r * 0.05, r * 0.06)} fill="#FFF" opacity={0.55} />
    </Piece>
  </g>
);
const Chintu: React.FC<KidProps> = ({raiseL = 8, raiseR = 8, kick = 0, mouth = 'smile', look = [0, 0], brows = 'normal', tilt = 0, happyEyes, balloon}) => {
  // hanging from the balloon, the arms stretch up past the head so the hands grip the strings above it
  const L = balloon?.mode === 'hang' ? 205 : 125;
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 70} -285)`}>
      <Piece d={rect(side * 70 - 14, -285, side * 70 + 14, -285 + L - 8)} fill={CSKIN} />
      <Piece d={ell(side * 70, -285 + L, 22, 22)} fill={CSKIN} flat marker={false} />
      <Piece d={rect(side * 70 - 21, -294, side * 70 + 21, -238)} fill={RED} flat />
    </g>
  );
  let strings: React.ReactNode = null, bal: React.ReactNode = null;
  if (balloon) {
    const wob = balloon.wob ?? 0;
    if (balloon.mode === 'hang') {
      const knot = [wob, -640], hl = kidHand(-1, raiseL, L), hr = kidHand(1, raiseR, L);
      strings = <><Line d={`M${hl[0]},${hl[1]} L${knot[0]},${knot[1]}`} w={4} c="#FFF6DC" /><Line d={`M${hr[0]},${hr[1]} L${knot[0]},${knot[1]}`} w={4} c="#FFF6DC" /></>;
      bal = <Balloon cx={knot[0]} cy={knot[1] - 16 - balloon.r} r={balloon.r} />;
    } else {
      const h = kidHand(-1, raiseL), len = 170 + balloon.r * 0.5;
      const knot = [h[0] - 40 + wob, h[1] - len];
      strings = <Line d={`M${h[0]},${h[1]} Q${h[0] - 30},${h[1] - len * 0.5} ${knot[0]},${knot[1]}`} w={4} c="#FFF6DC" />;
      bal = <Balloon cx={knot[0]} cy={knot[1] - 16 - balloon.r} r={balloon.r} />;
    }
  }
  return (
    <g>
      {strings}
      {bal}
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${(kick * sd).toFixed(1)} ${sd * 32} -125)`}>
          <Piece d={rect(sd * 32 - 16, -125, sd * 32 + 16, -20)} fill={CSKIN} />
          <Piece d={ell(sd * 40, -12, 30, 14)} fill="#5B3A29" flat marker={false} />
        </g>
      ))}
      <Piece d="M-78,-188 L78,-188 L86,-110 L10,-110 L0,-132 L-10,-110 L-86,-110 Z" fill="#2E6BF0" />
      {arm(-1, raiseL)}
      {arm(1, raiseR)}
      <Piece d="M-70,-302 Q0,-318 70,-302 L84,-176 L-84,-176 Z" fill={RED}>
        <path d="M-50,-262 L-41,-246 L-24,-244 L-37,-232 L-33,-214 L-50,-224 L-67,-214 L-63,-232 L-76,-244 L-59,-246 Z" fill="#FFD54A" />
      </Piece>
      <Piece d={rect(-18, -322, 18, -296)} fill={CSKIN} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -320)`}>
        <Piece d={ell(-88, -392, 16, 22)} fill={CSKIN} flat marker={false} />
        <Piece d={ell(88, -392, 16, 22)} fill={CSKIN} flat marker={false} />
        <Piece d={ell(0, -398, 88, 92)} fill={CSKIN} />
        <Piece d="M-94,-394 C-104,-505 104,-515 96,-394 L84,-430 L66,-404 L44,-440 L16,-412 L-12,-446 L-38,-412 L-64,-438 L-80,-406 Z" fill="#1E1A1A" />
        <Piece d="M-44,-474 L-34,-522 L-12,-482 L2,-532 L22,-484 L46,-518 L52,-472 Z" fill="#1E1A1A" flat marker={false} />
        {[-32, 32].map((ex) =>
          happyEyes ? (
            <Line key={ex} d={`M${ex - 18},${-386} Q${ex},${-408} ${ex + 18},${-386}`} w={7} />
          ) : (
            <Piece key={ex} d={ell(ex, -392, 19, 23)} fill="#FFFDF4" flat marker={false}>
              <path d={ell(ex + look[0] * 7, -390 + look[1] * 9, 10, 12)} fill="#1E1A1A" />
              <path d={ell(ex + look[0] * 7 - 3, -394 + look[1] * 9, 3.5, 3.5)} fill="#FFF" />
            </Piece>
          ),
        )}
        {browsEl(brows, 32, -428)}
        <path d={ell(-56, -360, 14, 9)} fill="#E8737A" opacity={0.55} />
        <path d={ell(56, -360, 14, 9)} fill="#E8737A" opacity={0.55} />
        {mouthEl(mouth, -350)}
      </g>
    </g>
  );
};

const ASKIN = '#C98252', SAREE = '#12B76A', BORDER = '#FF8A1F';
type AmmaProps = {raiseL?: number; raiseR?: number; mouth?: Mouth; brows?: 'normal' | 'worried' | 'up' | 'cross'; look?: [number, number]; happyEyes?: boolean; brush?: boolean; tilt?: number; back?: boolean};
const Amma: React.FC<AmmaProps> = ({raiseL = 10, raiseR = 10, mouth = 'smile', brows = 'normal', look = [0, 0], happyEyes, brush, tilt = 0, back}) => {
  const arm = (side: -1 | 1, raise: number) => (
    <g transform={`rotate(${side < 0 ? raise : -raise} ${side * 72} -350)`}>
      <Piece d={rect(side * 72 - 15, -350, side * 72 + 15, -220)} fill={ASKIN} />
      <Piece d={ell(side * 72, -210, 22, 24)} fill={ASKIN} flat marker={false} />
      {[-226, -240].map((y) => <path key={y} d={rect(side * 72 - 17, y, side * 72 + 17, y + 6)} fill="#E8B83A" />)}
      <Piece d={rect(side * 72 - 22, -358, side * 72 + 22, -306)} fill={BORDER} flat />
      {brush && side > 0 && (
        <g>
          <Piece d={rect(side * 72 - 6, -214, side * 72 + 6, -128)} fill="#3B82D6" flat marker={false} />
          <Piece d={rect(side * 72 - 6, -142, side * 72 + 18, -118)} fill="#FFFFFF" flat marker={false} />
        </g>
      )}
    </g>
  );
  return (
    <g>
      <Piece d={ell(-40, -4, 28, 11)} fill={ASKIN} flat marker={false} />
      <Piece d={ell(40, -4, 28, 11)} fill={ASKIN} flat marker={false} />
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
      <Piece d={rect(-17, -390, 17, -362)} fill={ASKIN} flat marker={false} />
      <g transform={`rotate(${tilt.toFixed(1)} 0 -380)`}>
        <Piece d={ell(72, -506, 42, 38)} fill="#1E1A1A" flat />
        {[[44, -532], [70, -546], [98, -530], [108, -504]].map(([x, y], i) => <Piece key={i} d={ell(x, y, 9, 9)} fill="#FFFDF4" flat marker={false} />)}
        <Piece d={ell(0, -446, 76, 84)} fill={back ? '#1E1A1A' : ASKIN} />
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
        <path d={ell(-48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        <path d={ell(48, -416, 12, 8)} fill="#D86A6A" opacity={0.45} />
        {mouthEl(mouth, -404, 0.85)}
        </>)}
      </g>
    </g>
  );
};

// crow faces left, centre of body at (0,0)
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

// cat faces left, sitting, origin on the floor under its body
const Cat: React.FC<{lick: boolean; up: boolean; tail: number}> = ({lick, up, tail}) => (
  <g>
    <g transform={`rotate(${tail.toFixed(1)} 60 -30)`}>
      <Piece d="M56,-30 C130,-30 140,-110 110,-150 L124,-156 C160,-110 150,-14 60,-12 Z" fill="#E8902E" />
    </g>
    <Piece d={ell(10, -72, 72, 66)} fill="#F0A23C">
      <path d="M-10,-130 L-2,-100 M20,-134 L22,-102 M48,-120 L40,-94" stroke="#C9721F" strokeWidth={8} strokeLinecap="round" />
    </Piece>
    <Piece d={rect(-44, -60, -24, -4)} fill="#F0A23C" flat />
    <Piece d={rect(-14, -60, 6, -4)} fill="#F0A23C" flat />
    <g transform={lick ? 'translate(-18,46) rotate(-14 -60 -120)' : up ? 'rotate(10 -60 -120)' : ''}>
      <Piece d="M-100,-150 L-96,-196 L-70,-164 Z M-40,-160 L-30,-204 L-16,-156 Z" fill="#E8902E" flat />
      <Piece d={ell(-60, -130, 50, 44)} fill="#F0A23C" />
      {lick ? (
        <>
          <Line d="M-92,-134 Q-82,-126 -72,-134" w={5} />
          <Line d="M-50,-134 Q-40,-126 -30,-134" w={5} />
          <Piece d={ell(-74, -92, 8, 12)} fill="#E86A7A" flat marker={false} />
        </>
      ) : (
        <>
          <Piece d={ell(-82, -134, 10, 12)} fill="#FFFDF4" flat marker={false}><path d={ell(-84, -136, 5, 7)} fill="#1E1A1A" /></Piece>
          <Piece d={ell(-42, -134, 10, 12)} fill="#FFFDF4" flat marker={false}><path d={ell(-44, -136, 5, 7)} fill="#1E1A1A" /></Piece>
        </>
      )}
      <path d={ell(-64, -112, 7, 5)} fill="#D9576A" />
      <Line d="M-108,-112 L-140,-118 M-108,-104 L-140,-100 M-22,-112 L8,-118 M-22,-104 L8,-100" w={3} c="#5B3A29" />
    </g>
  </g>
);

// ---------------------------------------------------------------- scenery
const House: React.FC<{x: number; y: number; w: number; h: number; wall: string; roof: string}> = ({x, y, w, h, wall, roof}) => (
  <g>
    <Piece d={rect(x, y - h, x + w, y)} fill={wall} flat>
      <path d={rect(x + w * 0.3, y - h * 0.62, x + w * 0.55, y - h * 0.3)} fill="#4A6C8A" />
    </Piece>
    <Piece d={`M${x - 14},${y - h} L${x + w / 2},${y - h - h * 0.6} L${x + w + 14},${y - h} Z`} fill={roof} flat />
  </g>
);
const Palm: React.FC<{x: number; y: number; k: number; sway: number}> = ({x, y, k, sway}) => (
  <g>
    <Piece d={`M${x - 10 * k},${y} C${x - 6 * k},${y - 160 * k} ${x + 30 * k},${y - 260 * k} ${x + 40 * k},${y - 330 * k} L${x + 56 * k},${y - 326 * k} C${x + 46 * k},${y - 250 * k} ${x + 14 * k},${y - 160 * k} ${x + 12 * k},${y} Z`} fill="#8A5A36" />
    <g transform={`rotate(${sway.toFixed(1)} ${x + 48 * k} ${y - 330 * k})`}>
      {[-150, -110, -60, -20, 20, 200].map((a, i) => {
        const r = (a * Math.PI) / 180, L = 130 * k, cx = x + 48 * k, cy = y - 330 * k;
        const ex = cx + Math.cos(r) * L, ey = cy + Math.sin(r) * L + 30 * k;
        return <Piece key={i} d={`M${cx},${cy} Q${(cx + ex) / 2},${(cy + ey) / 2 - 50 * k} ${ex},${ey} Q${(cx + ex) / 2},${(cy + ey) / 2 - 10 * k} ${cx},${cy + 8 * k} Z`} fill={i % 2 ? '#3FD15A' : '#1FAE45'} flat />;
      })}
    </g>
  </g>
);
const Cloud: React.FC<{x: number; y: number; k: number; c?: string}> = ({x, y, k, c = '#FFFFFF'}) => (
  <Piece fill={c} d={`M${x},${y} C${x - 10},${y - 60 * k} ${x + 70 * k},${y - 90 * k} ${x + 110 * k},${y - 50 * k} C${x + 140 * k},${y - 110 * k} ${x + 240 * k},${y - 90 * k} ${x + 240 * k},${y - 30 * k} C${x + 300 * k},${y - 40 * k} ${x + 310 * k},${y + 20 * k} ${x + 260 * k},${y + 30 * k} L${x + 10},${y + 30 * k} C${x - 40 * k},${y + 30 * k} ${x - 40 * k},${y} ${x},${y} Z`} />
);

const Sky: React.FC<{t: number; roofY: number; townK?: number}> = ({t, roofY, townK = 1}) => (
  <g>
    <rect width={W} height={H} fill="url(#sky)" /><rect width={W} height={H} fill="url(#mkbg)" />
    <Piece d={ell(1640, 170, 86, 86)} fill="#FFD21F" />
    <Cloud x={180 + ((t * 30) % 2400) - 300} y={220} k={0.9} />
    <Cloud x={1200 - ((t * 22) % 2400) + 600} y={420} k={0.7} c="#F4FBFF" />
    <Cloud x={700 + Math.sin(t * 0.4) * 40} y={130} k={0.5} c="#EEF8FF" />
    <g transform={`translate(0,${roofY.toFixed(1)}) ${zoom(townK, 960, 1110)}`}>
      {Array.from({length: 11}).map((_, i) => (
        <House key={i} x={-40 + i * 190} y={1110 + (i % 3) * 18} w={150} h={110 + (i % 2) * 30}
          wall={['#FFEBB8', '#FFC79A', '#E6D4FF', '#BFF2CC'][i % 4]} roof={['#FF5A2E', '#F2413A', '#FF8A2A'][i % 3]} />
      ))}
      <Palm x={330} y={1120} k={0.7} sway={Math.sin(t * 2) * 3} />
      <Palm x={1500} y={1130} k={0.8} sway={Math.sin(t * 2 + 1) * 3} />
    </g>
  </g>
);

const Kitchen: React.FC<{t: number; step: number}> = ({t, step}) => (
  <g>
    <rect width={W} height={H} fill="#FFE47A" /><rect width={W} height={H} fill="url(#mkbg)" />
    <Piece d={rect(-20, -20, 1940, 120)} fill="#FFCC4D" flat />
    {/* window with curtains */}
    <Piece d={rect(780, 170, 1140, 450)} fill="#8A5A36">
      <path d={rect(800, 190, 1120, 430)} fill="#9AD8F2" />
      <path d="M800,430 L860,360 L920,410 L990,340 L1060,400 L1120,350 L1120,430 Z" fill="#5AAE6A" />
      <path d={rect(956, 190, 964, 430)} fill="#8A5A36" />
    </Piece>
    <Piece d={`M760,150 L870,150 C860,260 840,380 790,470 L760,470 Z`} fill="#FF4F6D" />
    <Piece d={`M1160,150 L1050,150 C1060,260 1080,380 1130,470 L1160,470 Z`} fill="#FF4F6D" />
    <Piece d={rect(740, 136, 1180, 154)} fill="#6B4226" flat marker={false} />
    {/* shelf with steel pots */}
    <Piece d={rect(110, 330, 520, 350)} fill="#8A5A36" flat />
    {[[170, 46], [270, 38], [360, 52], [460, 34]].map(([x, r], i) => (
      <Piece key={i} d={`M${x - r},330 L${x - r},${330 - r * 1.1} Q${x},${330 - r * 1.3} ${x + r},${330 - r * 1.1} L${x + r},330 Z`} fill={i % 2 ? '#B8C2CC' : '#CFD7DE'} flat />
    ))}
    {/* counter + stove + pot with steam */}
    <Piece d={rect(-20, 600, 400, 880)} fill="#D9813F">
      <path d={rect(-20, 600, 400, 626)} fill="#7C4A28" />
      <path d={rect(40, 670, 180, 840)} fill="#8E552F" /><path d={rect(220, 670, 360, 840)} fill="#8E552F" />
    </Piece>
    <Piece d={rect(90, 572, 330, 604)} fill="#3B3B44" flat />
    <Piece d="M140,572 L140,500 Q210,480 280,500 L280,572 Z" fill="#B8C2CC" />
    {[0, 1, 2].map((i) => {
      const y = 470 - ((t * 40 + i * 35) % 100);
      return <Piece key={i} d={ell(190 + i * 30 + Math.sin(step * 0.5 + i) * 6, y, 14, 18)} fill="#FFFFFF" flat marker={false} opacity={0.6} />;
    })}
    {/* floor */}
    <Piece d={rect(-20, 860, 1940, 1100)} fill="#F0A458">
      {Array.from({length: 9}).map((_, i) => <path key={i} d={`M${i * 240 - 60},860 L${i * 300 - 340},1100`} stroke="#B07640" strokeWidth={6} />)}
      <path d="M-20,950 L1940,950" stroke="#B07640" strokeWidth={6} />
    </Piece>
    <Piece d={ell(1300, 1000, 380, 50)} fill="#14A8F0" flat />
  </g>
);

const Outside: React.FC<{t: number; camY: number; far?: boolean; ammaWin?: React.ReactNode; winDark?: boolean}> = ({t, camY, far, ammaWin}) => {
  const k = far ? 0.62 : 1;
  const hx = 960, gy = far ? 820 : 1010;
  const X = (v: number) => hx + (v - hx) * k;
  const Y = (v: number) => gy - (1010 - v) * k;
  return (
    <g>
      <rect width={W} height={H} fill="url(#sky)" /><rect width={W} height={H} fill="url(#mkbg)" />
      <Piece d={ell(1660, 160 + camY * 0.3, 80, 80)} fill="#FFD54A" />
      <Cloud x={200 + ((t * 25) % 600)} y={200 + camY * 0.5} k={0.8} />
      <Cloud x={1250 - ((t * 18) % 500)} y={330 + camY * 0.5} k={0.6} c="#F4FBFF" />
      <Cloud x={600} y={-250 + camY * 0.5} k={0.7} />
      <g transform={`translate(0,${camY})`}>
        <Palm x={far ? 300 : 220} y={gy + 10} k={far ? 1.0 : 1.4} sway={Math.sin(t * 2) * 3} />
        <Palm x={far ? 1650 : 1720} y={gy + 10} k={far ? 0.9 : 1.3} sway={Math.sin(t * 2 + 1) * 3} />
        <Piece d={rect(X(560), Y(390), X(1360), Y(1010))} fill="#FFEBB8">
          <path d={rect(X(560), Y(940), X(1360), Y(1010))} fill="#D9C39C" />
        </Piece>
        <Piece d={`M${X(490)},${Y(400)} L${X(700)},${Y(180)} L${X(1220)},${Y(180)} L${X(1430)},${Y(400)} Z`} fill="#FF5A2E" />
        <Piece d={rect(X(800), Y(470), X(1120), Y(740))} fill="#8A5A36">
          <path d={rect(X(818), Y(488), X(1102), Y(722))} fill="#4A3328" />
        </Piece>
        {ammaWin && (
          <g>
            <clipPath id="winclip"><path d={rect(X(818), Y(488), X(1102), Y(722))} /></clipPath>
            <g clipPath="url(#winclip)">{ammaWin}</g>
          </g>
        )}
        <Piece d={`M${X(800)},${Y(470)} L${X(700)},${Y(450)} L${X(700)},${Y(760)} L${X(800)},${Y(740)} Z`} fill="#1FBF6A" />
        <Piece d={`M${X(1120)},${Y(470)} L${X(1220)},${Y(450)} L${X(1220)},${Y(760)} L${X(1120)},${Y(740)} Z`} fill="#1FBF6A" />
        <Piece d={rect(X(1200), Y(620), X(1320), Y(1010))} fill="#7C4A28" flat />
        <Piece d={`M-20,${gy} ${zig(-20, 1940, gy, 22, 40)} L1940,1500 L-20,1500 Z`} fill="#45CC5C" />
        {far && (
          <g>
            <Piece d="M420,1000 L520,1000 L510,1080 L430,1080 Z" fill="#D8693A" />
            <Piece d="M470,1000 C430,940 440,900 470,880 C500,900 510,940 470,1000 Z" fill="#2F7A3C" flat />
          </g>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- props for the 60 s cut
const Table: React.FC = () => (
  <g>
    <Piece d={rect(1150, 790, 1330, 810)} fill="#B9733A" />
    <Piece d={rect(1166, 806, 1184, 935)} fill="#8E552F" flat />
    <Piece d={rect(1296, 806, 1314, 935)} fill="#8E552F" flat />
  </g>
);
// glass of milk, bottom centre at (0,0)
const Glass: React.FC = () => (
  <g>
    <Piece d="M-22,-74 L22,-74 L18,0 L-18,0 Z" fill="#D8F1FF" flat />
    <path d="M-19,-54 L19,-54 L17,-3 L-17,-3 Z" fill="#FFFFFF" />
  </g>
);
// paper hand pointing up-left, fingertip at (0,0)
const Hand: React.FC = () => (
  <g transform="rotate(-38)">
    <Piece d={rect(-14, 0, 14, 90)} fill={CSKIN} />
    <Piece d={ell(0, 120, 46, 50)} fill={CSKIN} />
    {[-30, -10, 10].map((x) => <Piece key={x} d={ell(x + 16, 96, 12, 16)} fill="#C98252" flat marker={false} />)}
    <Piece d={ell(-40, 112, 14, 26, -30)} fill={CSKIN} flat marker={false} />
    <Piece d={rect(-56, 150, 56, 260)} fill="#2E6BF0" />
  </g>
);
const FollowCard: React.FC<{t: number; t0: number; tap: number; step: number}> = ({t, t0, tap, step}) => {
  const k = ip(t, t0 + 0.1, t0 + 0.55, 0, 1, Easing.out(Easing.back(2)));
  const pressed = t >= tap && t < tap + 0.16;
  const done = t >= tap + 0.08;
  const hx = ip(t, tap - 0.6, tap - 0.05, 1560, 1010) + ip(t, tap + 0.5, tap + 0.9, 0, 560);
  const hy = ip(t, tap - 0.6, tap - 0.05, 1250, 800) + (pressed ? 14 : 0) + ip(t, tap + 0.5, tap + 0.9, 0, 480);
  return (
    <g>
      <rect width={W} height={H} fill="#10202E" opacity={ip(t, t0, t0 + 0.4, 0, 0.35)} />
      {k > 0.01 && (
        <g transform={`translate(960,780) scale(${(k * (pressed ? 0.9 : 1)).toFixed(3)}) rotate(${(Math.sin(step * 0.7) * 0.6).toFixed(2)})`}>
          <Piece d="M-330,-80 L330,-80 Q360,-80 360,-50 L360,50 Q360,80 330,80 L-330,80 Q-360,80 -360,50 L-360,-50 Q-360,-80 -330,-80 Z" fill={done ? '#22B84F' : '#FF2D3F'}>
            <path d="M-330,-66 L330,-66 Q346,-66 346,-50 L346,-30 L-346,-30 L-346,-50 Q-346,-66 -330,-66 Z" fill="#FFFFFF" opacity={0.18} />
          </Piece>
          <text x={0} y={30} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={92} fill="#FFFFFF" filter="url(#flat)">{done ? 'FOLLOWING ✓' : 'FOLLOW NOW'}</text>
        </g>
      )}
      {done && t < tap + 0.7 && Array.from({length: 10}).map((_, i) => {
        const a = (i / 10) * Math.PI * 2, d = ip(t, tap, tap + 0.6, 60, 420);
        return <Piece key={i} d={ell(960 + Math.cos(a) * d * 1.3, 780 + Math.sin(a) * d * 0.6, 12, 12)} fill={['#FFD21F', '#FF4F6D', '#2FB4FF'][i % 3]} flat marker={false} opacity={ip(t, tap + 0.3, tap + 0.7, 1, 0)} />;
      })}
      {t >= tap - 0.6 && <g transform={`translate(${hx.toFixed(1)},${hy.toFixed(1)})`}><Hand /></g>}
    </g>
  );
};

// ---------------------------------------------------------------- the film
export const LieBalloon: React.FC<LieBalloonProps> = ({audio, subs = DEFAULT_SUBS, hugArm = 'front'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2);
  const tReal = (step * 2) / fps;
  // the story clock stops while the clouds are closed and the channel name shows (NAME_PAUSE s, see the transition below)
  const t = tReal < FREEZE ? tReal : tReal < FREEZE + NAME_PAUSE ? FREEZE : tReal - NAME_PAUSE;
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };
  const talking = (who: Who) => subs.some((s) => s.who === who && t >= s.a && t < s.b - 0.25);
  const flap = Math.floor(step / 2) % 2 === 0;
  const say = (who: Who, rest: Mouth, loud: Mouth = 'open'): Mouth => (talking(who) ? (flap ? loud : 'o') : rest);
  const kick = (amp: number) => (step % 2 ? amp : -amp);

  let scene: React.ReactNode;
  // scene cuts (seconds)
  const K0 = 3.6, O0 = 29.9, S0 = 33.6, T9 = 48.3, CARD = 56.6, TAP = 59.0;
  const PUFF = [43.95, 45.65, 47.85];
  if (t < K0) {
    // 1 · hook: dangling over the rooftops
    const sway = Math.sin(t * 1.6) * 22;
    scene = (
      <g transform={zoom(ip(t, 0, K0, 1, 1.12, Easing.linear), 960, 560)}>
        <Sky t={t} roofY={0} />
        <g transform={`translate(${(960 + sway).toFixed(1)},960) rotate(${(Math.sin(t * 1.6 + 0.6) * 3).toFixed(2)} 0 -700) scale(0.78) ${jit('c1', 1.5)}`}>
          <Chintu raiseL={168} raiseR={168} kick={kick(16)} mouth={say('chintu', 'worried')} brows="worried" look={[0, 0.9]}
            balloon={{r: 250, mode: 'hang', wob: Math.sin(t * 2) * 10}} />
        </g>
      </g>
    );
  } else if (t < O0) {
    // 2-4 · kitchen: the teeth lie, the milk, the cat lie, the magic lie
    const POP1 = 9.9, GLASS = 10.5, KNOCK = 19.0, TURN_A = 11.6, TURN_B = 20.2, POINT = 22.35;
    const GROW2 = 23.3, LIFT = 24.6, GROW3 = 28.6, YANK = 29.35;
    const r = t < POP1 ? 0 : t < GROW2 ? ip(t, POP1, POP1 + 0.35, 0, 42, pop)
      : t < GROW3 ? 42 + 108 * ip(t, GROW2, GROW2 + 0.9, 0, 1, pop) : 150 + 100 * ip(t, GROW3, GROW3 + 0.7, 0, 1, pop);
    const lift = ip(t, LIFT, LIFT + 0.8, 0, -46) + ip(t, GROW3 + 0.2, YANK, 0, -50) + ip(t, YANK, O0, 0, -1400, Easing.in(Easing.quad))
      + (t > LIFT + 0.8 && t < YANK ? Math.sin(t * 6) * 5 : 0);
    // Amma: faces us, walks to the stove with her back to us, comes back when the glass falls
    const atStove = ip(t, TURN_A, TURN_A + 0.5, 0, 1) * (1 - ip(t, TURN_B, TURN_B + 0.4, 0, 1));
    const back = t >= TURN_A + 0.25 && t < TURN_B + 0.2;
    const ammaX = 620 - 250 * atStove;
    const surprised = t >= LIFT + 0.3;
    const amMouth: Mouth = t >= YANK ? 'open' : surprised ? say('amma', 'o') : t >= TURN_B ? say('amma', 'frown') : say('amma', 'smile');
    // Chintu
    const staring = t >= POP1 + 0.3 && t < KNOCK + 0.1;
    const oops = t >= KNOCK + 0.1 && t < 20.65;
    const pointing = t >= POINT && t < LIFT;
    const boast = t >= 27.82 && t < YANK;
    const raiseR = boast ? ip(t, 27.82, 28.1, 8, 150) : pointing ? ip(t, POINT, POINT + 0.2, 8, 78) : ip(t, KNOCK - 0.1, KNOCK + 0.1, 8, 50) - ip(t, KNOCK + 0.5, KNOCK + 0.9, 0, 42);
    const raiseL = t >= GROW2 ? ip(t, GROW2, GROW2 + 0.8, 22, 120) + ip(t, GROW3, GROW3 + 0.5, 0, 48) : 22;
    const cm: Mouth = t >= YANK ? say('chintu', 'worried') : boast ? say('chintu', 'grin') : oops ? 'o'
      : t >= GROW2 + 0.9 ? say('chintu', 'worried') : t >= POINT ? say('chintu', 'grin') : staring ? say('chintu', 'o') : say('chintu', t > 8.4 ? 'grin' : 'smile');
    const look: [number, number] = oops ? [1, 0.6] : staring ? [-0.8, -0.9] : pointing && t < GROW2 + 0.6 ? [1, 0.4]
      : t >= GROW2 + 0.6 ? [-0.8, -0.9] : [-1, 0];
    // glass: appears on the table, tips over at the knock, lies on the floor
    const tip = ip(t, KNOCK, KNOCK + 0.3, 0, 100);
    const fall = ip(t, KNOCK + 0.3, KNOCK + 0.5, 0, 1, Easing.in(Easing.quad));
    const spill = ip(t, KNOCK + 0.45, KNOCK + 0.9, 0, 1);
    const catX = ip(t, 19.9, 20.7, 2150, 1600);
    scene = (
      <g transform={zoom(ip(t, K0, O0, 1.0, 1.08, Easing.linear), 960, 620)}>
        <Kitchen t={t} step={step} />
        <Table />
        {spill > 0 && (
          <g transform={`translate(1400,925) scale(${spill.toFixed(3)}) translate(-1400,-925)`}>
            <Piece d="M1290,915 C1340,890 1460,895 1520,915 C1560,930 1500,950 1430,948 C1360,955 1250,940 1290,915 Z" fill="#FFFFFF" flat />
          </g>
        )}
        {t >= GLASS && (
          <g transform={`translate(${(1200 + 90 * fall).toFixed(1)},${(790 + 128 * fall).toFixed(1)}) rotate(${tip.toFixed(1)} 22 0) scale(${ip(t, GLASS, GLASS + 0.3, 0.2, 1, pop).toFixed(3)})`}>
            <Glass />
          </g>
        )}
        {t >= 19.9 && (
          <g transform={`translate(${catX.toFixed(1)},935) scale(0.9) ${jit('cat', 2)}`}>
            <Cat lick={t < 22.8 && catX < 1610} up={t >= 22.8} tail={Math.sin(t * 3) * 8} />
          </g>
        )}
        {t >= 22.85 && t < 23.85 && (
          <text x={1520} y={760 + ip(t, 22.85, 23.05, 30, 0, pop)} fontFamily={telugu} fontSize={90} fontWeight={800} fill="#2B2350" filter="url(#flat)">?</text>
        )}
        <g transform={`translate(${ammaX.toFixed(1)},930) ${back ? 'scale(-1.05,1.05)' : 'scale(1.05)'} ${jit('amma', 1.2)}`}>
          <Amma back={back}
            raiseR={t < 10.0 ? ip(t, 6.5, 6.9, 10, 150) : back ? 40 + Math.sin(t * 5) * 8 : t < TURN_A ? ip(t, 10.0, 10.4, 150, 72) : t >= YANK ? ip(t, YANK, YANK + 0.3, 26, 160) : 26}
            raiseL={back ? 40 - Math.sin(t * 5) * 8 : t >= YANK ? ip(t, YANK, YANK + 0.3, 26, 160) : t >= TURN_B ? 26 : 10}
            brush={t < 10.0} mouth={amMouth} brows={surprised ? 'up' : t >= TURN_B ? 'cross' : 'normal'}
            look={surprised ? [1, t >= YANK ? -1 : 0.2] : [1, 0]} tilt={talking('amma') ? Math.sin(step) * 2 : 0} />
        </g>
        <g transform={`translate(1060,${(930 + lift).toFixed(1)}) scale(0.85) ${jit('kid', 1.2)}`}>
          <Chintu raiseL={raiseL} raiseR={raiseR} mouth={cm} brows={oops || t >= GROW2 + 0.9 && !boast ? 'up' : 'normal'}
            look={look} tilt={talking('chintu') ? (flap ? 3 : -3) : 0} kick={lift < -10 ? kick(t >= YANK ? 20 : 6) : 0}
            balloon={r > 1 ? {r, mode: 'wrist', wob: Math.sin(t * 2.4) * 10} : undefined} />
        </g>
        {t >= POP1 && t < POP1 + 0.5 && [0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2, d = ip(t, POP1, POP1 + 0.5, 10, 70);
          return <Piece key={i} d={ell(886 + Math.cos(a) * d, 440 + Math.sin(a) * d, 8, 8)} fill="#FFD21F" flat marker={false} opacity={ip(t, POP1 + 0.2, POP1 + 0.5, 1, 0)} />;
        })}
        {t >= GLASS && t < GLASS + 0.45 && [0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.6, d = ip(t, GLASS, GLASS + 0.45, 10, 50);
          return <Piece key={i} d={ell(1200 + Math.cos(a) * d, 750 + Math.sin(a) * d, 6, 6)} fill="#FFD21F" flat marker={false} opacity={ip(t, GLASS + 0.2, GLASS + 0.45, 1, 0)} />;
        })}
      </g>
    );
  } else if (t < S0) {
    // 5 · out of the window, Amma calls from it, camera tilts up with him
    const u = t - O0;
    const camY = ip(u, 0.3, S0 - O0, 0, 520, Easing.inOut(Easing.quad));
    const kidY = 780 - ip(u, 0, S0 - O0, 0, 1320, Easing.linear) + camY;
    const ammaUp = ip(u, 0.9, 1.4, 160, 0, pop);
    scene = (
      <g transform={jit('s4', 0.8)}>
        <Outside t={t} camY={camY} ammaWin={
          u > 0.8 ? (
            <g transform={`translate(960,${(1010 + ammaUp).toFixed(1)}) scale(0.95)`}>
              <Amma raiseL={ip(u, 1.1, 1.5, 20, 160)} raiseR={ip(u, 1.1, 1.5, 20, 160)} mouth={say('amma', 'open')} brows="worried" look={[0, -1]} />
            </g>
          ) : null
        } />
        <g transform={`translate(${(960 + Math.sin(u * 2) * 30).toFixed(1)},${kidY.toFixed(1)}) scale(0.72) ${jit('kid4', 1.5)}`}>
          <Chintu raiseL={168} raiseR={168} kick={kick(22)} mouth={say('chintu', 'worried')} brows="worried" look={[0, 1]}
            balloon={{r: 250, mode: 'hang', wob: Math.sin(t * 2) * 10}} />
        </g>
      </g>
    );
  } else if (t < T9) {
    // 6-8 · alone up high, the crow, three truths and three puffs down
    const CROW_IN = 37.1, CROW_OUT = 47.95;
    const r = 250 - ip(t, PUFF[0], PUFF[0] + 0.4, 0, 55, pop) - ip(t, PUFF[1], PUFF[1] + 0.4, 0, 50, pop) - ip(t, PUFF[2], PUFF[2] + 0.4, 0, 45, pop);
    const down = PUFF.reduce((acc, p) => acc + ip(t, p, p + 0.9, 0, 1 / 3), 0);
    const townK = 0.3 + 0.7 * down;
    const ky = 990 + 30 * down;
    const knotY = ky + 0.72 * -640;
    const perch = [970, knotY - 0.72 * (16 + 2 * r) - 30];
    let crow: number[] | null = perch, flying = false, flip = false;
    if (t < CROW_IN) crow = null;
    else if (t < CROW_IN + 0.9) { crow = quad(ease((t - CROW_IN) / 0.9), [2100, 150], [1500, -40], perch); flying = true; }
    else if (t >= CROW_OUT) { crow = quad(Easing.in(Easing.quad)(Math.min(1, (t - CROW_OUT) / 1.2)), perch, [1300, -100], [2200, -150]); flying = true; flip = true; }
    const lonely = t < CROW_IN;
    const truths = t >= 41.8;
    const relieved = t >= PUFF[2] + 0.2;
    scene = (
      <g transform={zoom(ip(t, S0, CROW_IN, 1.12, 1.0), 960, 600)}>
        <Sky t={t} roofY={160 * down} townK={townK} />
        <g transform={`translate(${(960 + Math.sin(t * 1.4) * 14).toFixed(1)},${ky.toFixed(1)}) scale(0.72) ${jit('kid5', 1.3)}`}>
          <Chintu raiseL={168} raiseR={168} kick={talking('chintu') && truths ? kick(8) : 0}
            mouth={relieved ? 'grin' : say('chintu', lonely ? 'frown' : truths ? 'smile' : 'worried')}
            brows={lonely ? 'worried' : truths ? 'up' : 'worried'} look={lonely || truths ? [0, 1] : [0.6, -1]}
            balloon={{r, mode: 'hang', wob: Math.sin(t * 2) * 6}} />
        </g>
        {PUFF.map((p) => t >= p && t < p + 0.9 && (
          <g key={p} opacity={ip(t, p + 0.3, p + 0.9, 1, 0)}>
            {[0, 1, 2].map((i) => (
              <Piece key={i} d={ell(960 + 70 + i * 50 * ip(t, p, p + 0.9, 0.4, 1.6), knotY - 40 - i * 34, 26 + i * 8, 20 + i * 6)} fill="#FFFFFF" flat marker={false} />
            ))}
          </g>
        ))}
        {crow && (
          <g transform={`translate(${crow[0].toFixed(1)},${crow[1].toFixed(1)}) ${flip ? 'scale(-1,1)' : ''} scale(0.9) ${jit('crow', 2)}`}>
            <Crow wing={flying ? (step % 2 ? -40 : 30) : talking('kaaki') ? 6 : 0} beakOpen={talking('kaaki') && flap} look={truths ? 1 : 0} />
          </g>
        )}
      </g>
    );
  } else {
    // 9 · down beside Amma, her hand on his head, pop, moral, title; 10 · FOLLOW NOW card
    const u = t - T9;
    const land = ip(u, 0, 1.3, 0, 1, Easing.out(Easing.quad));
    const ky = -320 + (1000 + 320) * land;
    const kx = 1080 + (1 - land) * 40 * Math.sin(t * 3);
    const POPT = 52.3;
    const popped = t >= POPT;
    const hug = u >= 1.3;
    const balloonC = [kx, ky + 0.72 * (-640 - 16 - 100)];
    const pat = hug ? (hugArm === 'front' ? 100 : 50) : ip(u, 0, 0.6, 40, 125);
    const wave = 125 + (popped ? Math.sin(t * 9) * 12 : 0);
    const ammaEl = (
      <g transform={`translate(900,1000) scale(1.0) ${jit('amma6', 1.2)}`}>
        <Amma raiseL={hug ? 10 : 40} raiseR={pat} mouth={hug ? say('amma', 'grin', 'open') : 'open'} happyEyes={hug && !talking('amma')}
          look={hug ? [1, 0.4] : [1, -1]} brows="up" tilt={hug ? 5 : 0} />
      </g>
    );
    scene = (
      <g>
        <g transform={zoom(ip(t, T9 + 1, CARD, 1, 1.05, Easing.linear), 1000, 600)}>
          <Outside t={t} camY={0} far />
          {hugArm === 'behind' && ammaEl}
          <g transform={`translate(${kx.toFixed(1)},${ky.toFixed(1)}) scale(0.72) ${jit('kid6', 1.3)}`}>
            <Chintu raiseL={popped ? 70 : 168} raiseR={popped ? wave : 168} kick={hug ? 0 : kick(6)}
              mouth={popped ? 'grin' : 'smile'} happyEyes={popped} brows="up" look={[-1, -0.6]} tilt={hug ? -5 : 0}
              balloon={popped ? undefined : {r: 100, mode: 'hang', wob: 0}} />
          </g>
          {hugArm === 'front' && ammaEl}
          {popped && Array.from({length: 26}).map((_, i) => {
            const dt = t - POPT, a = (random(`ca${i}`) - 0.5) * Math.PI * 2, v = 380 + random(`cv${i}`) * 520;
            const x = balloonC[0] + Math.cos(a) * v * dt, y = balloonC[1] + Math.sin(a) * v * dt + 520 * dt * dt;
            const cols = ['#FF2D3F', '#FFD21F', '#FF7FB0', '#3FE0C8', '#FFFFFF'];
            if (y > 1100) return null;
            return <g key={i} transform={`rotate(${(dt * 320 * (i % 2 ? 1 : -1)).toFixed(0)} ${x} ${y})`}><Piece d={rect(x - 12, y - 7, x + 12, y + 7)} fill={cols[i % 5]} flat marker={false} /></g>;
          })}
        </g>
        {t >= CARD && <FollowCard t={t} t0={CARD} tap={TAP} step={step} />}
        {t >= 52.6 && (
          <g transform={`translate(0,${ip(t, 52.6, 53.1, -260, 0, Easing.out(Easing.back(1.6))).toFixed(1)}) ${jit('title', 1.5)}`}>
            <Piece d="M560,50 L1360,50 L1384,82 L1360,114 L1384,146 L1360,178 L560,178 L536,146 L560,114 L536,82 Z" fill="#FFF6DC" />
            <text x={960} y={150} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={84} fill="#E8262F" filter="url(#flat)">అబద్ధాల బెలూన్</text>
          </g>
        )}
      </g>
    );
  }

  // ---- 'going back in time' (same as Chintu): paper clouds gather from the edges and close in the narrator's pause,
  // the channel name forms out of the clouds and stays 1 s, then puffs away with the clouds onto the kitchen.
  // Real time here (tReal): the story clock is frozen while the clouds are closed.
  const HOLD0 = FREEZE, HOLD1 = FREEZE + 0.5 + NAME_PAUSE, TR0 = HOLD0 - 0.65, TR1 = HOLD1 + 0.75;
  const tt = tReal;
  const trOn = tt >= TR0 && tt < TR1;
  const k = tt < HOLD0 ? ip(tt, TR0, HOLD0, 0, 1) : tt < HOLD1 ? 1 : ip(tt, HOLD1, TR1, 1, 0);
  const ripple = trOn ? 60 * k : 0;
  const memoryTint = t >= K0 ? ip(tt, HOLD1, HOLD1 + 2.0, 0.22, 0) : 0;
  const drift = (tt - TR0) * 14;
  // channel name: forms 0.5 s after the clouds close, holds 0.75 s, then puffs apart as the clouds open
  const N0 = HOLD0 + 0.05, N1 = N0 + 0.55, N2 = N1 + 0.75, N3 = N2 + 0.45;
  const nameOn = tt >= N0 && tt < N3;
  const nIn = ip(tt, N0, N1, 0, 1, Easing.out(Easing.cubic));
  const nOut = ip(tt, N2, N3, 0, 1, Easing.in(Easing.quad));
  const nScale = (0.82 + 0.18 * ip(tt, N0, N1, 0, 1, Easing.out(Easing.back(1.8)))) * (1 + 0.12 * nOut);
  const nBlur = 14 * (1 - nIn) + 12 * nOut;
  const nOpacity = nIn * (1 - nOut);
  const bob = Math.sin((tt - N0) * 3) * 6 - 30 * nOut;
  const wisp = ip(tt, N0, N1 + 0.1, 0, 1, Easing.out(Easing.quad)); // wisps in front of the name slide apart to reveal it
  const channelName = nameOn ? (
    <g>
      <filter id="nameBlur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation={nBlur.toFixed(2)} /></filter>
      <g opacity={nOpacity} filter={nBlur > 0.3 ? 'url(#nameBlur)' : undefined}
        transform={`translate(960,${(560 + bob).toFixed(1)}) scale(${nScale.toFixed(3)}) ${jit('chname', 1.2)}`}>
        {/* soft cloud-underside shadow, puffy white outline, then the red letters */}
        <text x={0} y={22} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#9CC6E8" stroke="#9CC6E8" strokeWidth={34} strokeLinejoin="round" opacity={0.55}>చింటూ కథలు</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={34} strokeLinejoin="round">చింటూ కథలు</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#E8262F" filter="url(#flat)">చింటూ కథలు</text>
        {/* little cloud puffs hugging both ends, so the name sits inside the clouds */}
        <Cloud x={-560} y={70} k={0.75} c="#FFFFFF" />
        <Cloud x={330} y={80} k={0.7} c="#EAF6FF" />
      </g>
      {/* reveal wisps: cover the name, then part left and right */}
      {wisp < 1 && [[-1, -40, 1.5], [1, 30, 1.6], [-1, 90, 1.3]].map(([dir, dy, sc], i) => (
        <g key={`w${i}`} opacity={1 - wisp * 0.6}>
          <Cloud x={960 - 160 * sc + dir * (wisp * 900 - 120)} y={540 + dy} k={sc} c={i % 2 ? '#EAF6FF' : '#FFFFFF'} />
        </g>
      ))}
      {/* twinkles round the name while it holds */}
      {Array.from({length: 8}).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.4, tw = Math.max(0, Math.sin((tt - N0) * 7 + i * 1.7));
        const x = 960 + Math.cos(a) * 640, y = 540 + Math.sin(a) * 200;
        const s = 6 + 10 * tw;
        return <Piece key={`tw${i}`} d={`M${x},${y - s * 2} L${x + s * 0.5},${y - s * 0.5} L${x + s * 2},${y} L${x + s * 0.5},${y + s * 0.5} L${x},${y + s * 2} L${x - s * 0.5},${y + s * 0.5} L${x - s * 2},${y} L${x - s * 0.5},${y - s * 0.5} Z`}
          fill={['#FFD21F', '#FF7FB0', '#8FD8FF'][i % 3]} flat marker={false} opacity={nOpacity * (0.4 + 0.6 * tw)} />;
      })}
    </g>
  ) : null;
  const CLOUDS: [number, number, number][] = [
    [-0.9, -0.75, 1.5], [0, -0.95, 1.7], [0.9, -0.75, 1.5], [-1, 0, 1.6], [1, 0, 1.6], [-0.9, 0.75, 1.5], [0, 0.95, 1.7], [0.9, 0.75, 1.5],
    [-0.45, -0.4, 1.9], [0.45, -0.4, 1.9], [-0.45, 0.4, 1.9], [0.45, 0.4, 1.9], [0, 0, 2.1],
  ];
  const transition = trOn ? (
    <g>
      <rect width={W} height={H} fill="#FFF6DC" opacity={ip(k, 0.55, 1, 0, 1)} />
      {CLOUDS.map(([dx, dy, sc], i) => {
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

  return (
    <AbsoluteFill style={{backgroundColor: '#6EC1E8'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{filter: 'saturate(1.12) brightness(1.04)'}}>
        <Defs />
        <filter id="dream" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves={2} seed={Math.floor(step / 2) % 40} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <g filter={ripple > 1 ? 'url(#dream)' : undefined}>{scene}</g>
        {memoryTint > 0 && <rect width={W} height={H} fill="#FFD9A0" opacity={memoryTint} />}
        {transition}
        {channelName}
        <rect width={W} height={H} filter="url(#paper)" />
        <rect width={W} height={H} fill="url(#vig)" />
      </svg>
      {audio.map((a, i) => (
        <Sequence key={i} from={Math.round(a.at * fps)} durationInFrames={a.dur ? Math.round(a.dur * fps) : undefined}>
          <Audio src={staticFile(a.src)} volume={a.volume ?? 1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
