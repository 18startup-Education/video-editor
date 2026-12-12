// Stick-figure characters (Ads / Perfect Product Building Trap, Dec 2026; reference: the user's 3-figure sheet -
// explaining / hand on chin / "aha!" with a bulb bubble). Thick round black ink on white, big round head, oval dot eyes
// that blink, curved brows, open-mouth smile that lip-syncs while talking, articulated arms with hands/fingers,
// oval shoes, a soft grey ground shadow, idle breathing bob, three-tick motion lines and spring pop-in bubbles.
// Local box: feet on y = 0, centre x = 0, head top ~ y -310 (about 150 x 320).
import React from 'react';
import {C, Ink} from './Illustrations';

type Pt = [number, number];
export type StickPose = 'explain' | 'think' | 'aha' | 'point' | 'run' | 'carry' | 'scratch' | 'shrug' | 'stop' | 'idle';
export type StickBubble = {kind: 'bulb' | 'q' | 'rupee' | 'pain' | 'heart' | 'box'; at: number; side?: 1 | -1};
export type StickProps = {
  x: number; y: number; s?: number; at: number; t: number;
  pose?: StickPose; flip?: boolean;
  talk?: [number, number][]; // output-second windows where the mouth moves
  mood?: 'happy' | 'calm' | 'worried';
  ticks?: number; // time the three motion ticks pop beside the head (side = bubble side, else right)
  bubble?: StickBubble;
  seed?: number;
};

const W = 7; // ink width in local units (~3.5 px on the reel at the usual scales)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// damped spring 0 -> 1 with a small overshoot (pop-ins)
const spring = (t: number, at: number) => {
  const d = t - at;
  if (d <= 0) return 0;
  return 1 - Math.exp(-7 * d) * Math.cos(15 * d);
};
const line = (...p: Pt[]) => 'M' + p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L');
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;

// Hand shapes (drawn at the wrist point, pointing along the forearm direction where it matters)
const handPath = (kind: 'fist' | 'palmUp' | 'finger' | 'point' | 'open' | 'hip', [hx, hy]: Pt, dir = 1) => {
  switch (kind) {
    case 'palmUp': // cupped open palm facing up, 3 fingers
      return `M${hx},${hy} C${hx + 6 * dir},${hy + 12} ${hx + 26 * dir},${hy + 12} ${hx + 34 * dir},${hy - 2} M${hx + 34 * dir},${hy - 2} L${hx + 42 * dir},${hy - 10} M${hx + 30 * dir},${hy + 2} L${hx + 40 * dir},${hy - 2} M${hx + 2 * dir},${hy + 2} L${hx - 2 * dir},${hy - 10}`;
    case 'finger': // fist + index finger straight up
      return `${circ(hx, hy, 10)} M${hx + 2},${hy - 10} L${hx + 2},${hy - 42}`;
    case 'point': // fist + index finger along +x
      return `${circ(hx, hy, 10)} M${hx + 10 * dir},${hy - 2} L${hx + 40 * dir},${hy - 4}`;
    case 'open': // open hand, fingers spread upward
      return `M${hx},${hy} L${hx - 12},${hy - 26} M${hx},${hy} L${hx - 3},${hy - 32} M${hx},${hy} L${hx + 8},${hy - 31} M${hx},${hy} L${hx + 17},${hy - 22} M${hx},${hy} L${hx - 20},${hy - 8}`;
    case 'hip': // small knuckle curve resting on the hip
      return `M${hx - 8 * dir},${hy - 8} C${hx},${hy - 12} ${hx + 6 * dir},${hy - 4} ${hx + 4 * dir},${hy + 6}`;
    default:
      return circ(hx, hy, 10);
  }
};

type Arm = {e: Pt; h: Pt; hand: 'fist' | 'palmUp' | 'finger' | 'point' | 'open' | 'hip'; dir?: number};
// poses: [right arm (viewer's right), left arm]; legs: [right, left] as knee + foot
const SH: Pt = [0, -192];
const pose = (p: StickPose, t: number): {r: Arm; l: Arm; legs?: [Pt, Pt, Pt, Pt]} => {
  const hipR: Arm = {e: [46, -152], h: [14, -116], hand: 'hip', dir: 1};
  const hipL: Arm = {e: [-46, -152], h: [-14, -116], hand: 'hip', dir: -1};
  switch (p) {
    case 'explain': {
      const g = Math.sin(t * 5.2) * 6; // gesturing hand bobs while explaining
      return {r: {e: [52, -162], h: [98, -176 + g], hand: 'palmUp', dir: 1}, l: hipL};
    }
    case 'think':
      return {r: {e: [46, -150], h: [16, -212], hand: 'fist'}, l: hipL};
    case 'aha':
      return {l: {e: [-56, -206], h: [-62, -262], hand: 'finger'}, r: hipR};
    case 'point':
      return {r: {e: [62, -200], h: [116, -206], hand: 'point', dir: 1}, l: hipL};
    case 'stop':
      return {r: {e: [58, -210], h: [70, -268], hand: 'open'}, l: hipL};
    case 'scratch':
      return {r: {e: [62, -238], h: [34, -306], hand: 'fist'}, l: hipL};
    case 'shrug':
      return {r: {e: [46, -168], h: [84, -208], hand: 'palmUp', dir: 1}, l: {e: [-46, -168], h: [-84, -208], hand: 'palmUp', dir: -1}};
    case 'carry':
      return {r: {e: [40, -150], h: [80, -160], hand: 'fist'}, l: {e: [22, -146], h: [64, -150], hand: 'fist'}};
    case 'run': {
      const k = Math.sin(t * 12);
      return {
        r: {e: [30 + 8 * k, -158], h: [58 + 10 * k, -186 + 6 * k], hand: 'fist'},
        l: {e: [-30 - 8 * k, -150], h: [-56 - 10 * k, -168 - 6 * k], hand: 'fist'},
        legs: [[34 + 10 * k, -66], [58 + 12 * k, -14 + 8 * Math.max(0, k)], [-18 - 10 * k, -60], [-58 - 12 * k, -34 - 8 * Math.max(0, -k)]],
      };
    }
    default:
      return {r: {e: [30, -146], h: [40, -100], hand: 'fist'}, l: {e: [-30, -146], h: [-40, -100], hand: 'fist'}};
  }
};

const Bubble: React.FC<{b: StickBubble; t: number; side: number}> = ({b, t, side}) => {
  if (t < b.at) return null;
  const k = spring(t, b.at);
  const cx = 104 * side, cy = -420;
  const glow = 0.35 + 0.25 * Math.sin((t - b.at) * 6);
  const rays = clamp01((t - b.at - 0.25) / 0.15);
  return (
    <g transform={`translate(${cx},${cy}) scale(${k}) translate(${-cx},${-cy})`}>
      <path d={`${circ(cx, cy, 66)}`} fill={C.white} stroke={C.black} strokeWidth={W} />
      {/* tail towards the head */}
      <path d={`M${cx - 30 * side},${cy + 54} L${cx - 58 * side},${cy + 104} L${cx - 4 * side},${cy + 64}`} fill={C.white} stroke={C.black} strokeWidth={W} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M${cx - 26 * side},${cy + 56} L${cx - 6 * side},${cy + 62}`} stroke={C.white} strokeWidth={W + 2} />
      {b.kind === 'bulb' && (
        <g>
          <circle cx={cx} cy={cy - 8} r={40} fill={C.yellow} opacity={glow} />
          <path d={`M${cx - 20},${cy + 12} C${cx - 40},${cy - 6} ${cx - 30},${cy - 42} ${cx},${cy - 42} C${cx + 30},${cy - 42} ${cx + 40},${cy - 6} ${cx + 20},${cy + 12} Z`} fill={C.yellow} stroke={C.black} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M${cx - 8},${cy + 10} L${cx - 8},${cy - 10} L${cx},${cy - 2} L${cx + 8},${cy - 10} L${cx + 8},${cy + 10}`} fill="none" stroke={C.black} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          <path d={`M${cx - 16},${cy + 14} H${cx + 16} V${cy + 30} H${cx - 16} Z M${cx - 16},${cy + 22} H${cx + 16}`} fill={C.white} stroke={C.black} strokeWidth={4} strokeLinejoin="round" />
          {/* radiating motion lines round the bubble */}
          <g opacity={rays} stroke={C.black} strokeWidth={W - 1} strokeLinecap="round">
            {[-50, -90, -130].map((a, i) => {
              const r = (a * Math.PI) / 180, r1 = 80, r2 = 80 + 22 * rays;
              return <line key={i} x1={cx + Math.cos(r) * r1} y1={cy + Math.sin(r) * r1} x2={cx + Math.cos(r) * r2} y2={cy + Math.sin(r) * r2} />;
            })}
          </g>
        </g>
      )}
      {b.kind === 'q' && <text x={cx} y={cy + 30} textAnchor="middle" fontFamily="Lato, sans-serif" fontWeight={900} fontSize={92} fill={C.orange}>?</text>}
      {b.kind === 'rupee' && <text x={cx} y={cy + 30} textAnchor="middle" fontFamily="Lato, sans-serif" fontWeight={900} fontSize={86} fill={C.orange}>₹</text>}
      {b.kind === 'pain' && <path d={`M${cx + 8},${cy - 44} L${cx - 22},${cy + 4} L${cx + 2},${cy + 4} L${cx - 10},${cy + 44} L${cx + 26},${cy - 10} L${cx + 2},${cy - 10} Z`} fill={C.orange} stroke={C.black} strokeWidth={4} strokeLinejoin="round" />}
      {b.kind === 'heart' && <path d={`M${cx},${cy + 34} C${cx - 52},${cy} ${cx - 34},${cy - 46} ${cx},${cy - 20} C${cx + 34},${cy - 46} ${cx + 52},${cy} ${cx},${cy + 34} Z`} fill={C.orange} stroke={C.black} strokeWidth={4} />}
      {b.kind === 'box' && (
        <g stroke={C.black} strokeWidth={4} strokeLinejoin="round">
          <path d={`M${cx - 30},${cy - 10} L${cx},${cy - 24} L${cx + 30},${cy - 10} L${cx},${cy + 4} Z`} fill={C.yellow} />
          <path d={`M${cx - 30},${cy - 10} V${cy + 24} L${cx},${cy + 38} V${cy + 4} Z M${cx + 30},${cy - 10} V${cy + 24} L${cx},${cy + 38} V${cy + 4} Z`} fill={C.white} />
        </g>
      )}
    </g>
  );
};

export const Stick: React.FC<StickProps> = ({x, y, s = 1, at, t, pose: p = 'idle', flip, talk = [], mood = 'happy', ticks, bubble, seed = 0}) => {
  if (t < at - 0.01) return null;
  const a = (k: number) => at + k;
  const live = t - at;
  const run = p === 'run';
  const bob = run ? -Math.abs(Math.sin(t * 12)) * 8 : Math.sin(t * 2.3 + seed * 1.7) * 3.2; // breathing / running bounce
  const P = pose(p, t);
  // head: nod while thinking, small tilt on aha
  const nod = p === 'think' ? Math.sin(t * 3 + seed) * 4 : p === 'aha' && bubble && t > bubble.at ? -4 * clamp01((t - bubble.at) / 0.2) : 0;
  const talking = talk.some(([u, v]) => t >= u && t <= v);
  const mOpen = talking ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13 + seed)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : mood === 'happy' ? 0.55 : 0.3;
  // blink: 0.13 s every ~3.4 s (seeded)
  const bp = (t + seed * 1.3) % 3.4;
  const eyeRy = bp < 0.13 ? 1.5 : 8;
  const faceOn = clamp01((live - 0.45) / 0.12);
  const hx = 0, hy = -262; // head centre
  const browLift = p === 'aha' && bubble && t > bubble.at ? -6 : mood === 'worried' ? 3 : 0;
  const side = bubble?.side ?? (flip ? -1 : 1);
  const legs = P.legs ?? [[16, -60], [30, -8], [-16, -60], [-30, -8]];
  const hip: Pt = [0, -110 + (run ? bob : 0)];
  const arm = (A: Arm, k: number) => (
    <>
      <Ink t={t} at={a(0.32 + k)} dur={0.25} w={W} d={line(SH, A.e, A.h)} />
      <Ink t={t} at={a(0.5 + k)} dur={0.15} w={W - 1.5} d={handPath(A.hand, A.h, A.dir ?? 1)} />
    </>
  );
  const mouthY = hy + 16;
  const mw = 18;
  const mouth = mood === 'worried'
    ? `M${-mw},${mouthY + 6} Q${-mw / 2},${mouthY - 2} 0,${mouthY + 4} Q${mw / 2},${mouthY + 10} ${mw},${mouthY + 2}`
    : `M${-mw},${mouthY} Q0,${mouthY + 2} ${mw},${mouthY} Q${mw - 2},${mouthY + 26 * mOpen} 0,${mouthY + 28 * mOpen} Q${-mw + 2},${mouthY + 26 * mOpen} ${-mw},${mouthY} Z`;
  const tk = ticks !== undefined && t >= ticks ? clamp01((t - ticks) / 0.12) : 0;
  return (
    <g transform={`translate(${x},${y}) scale(${(flip ? -1 : 1) * s},${s})`}>
      {/* ground shadow */}
      <ellipse cx={0} cy={4} rx={72} ry={11} fill={C.grey} opacity={0.13 * clamp01(live / 0.3)} />
      {/* legs + shoes (planted) */}
      <Ink t={t} at={a(0.22)} dur={0.22} w={W} d={line(hip, legs[0], legs[1])} />
      <Ink t={t} at={a(0.26)} dur={0.22} w={W} d={line(hip, legs[2], legs[3])} />
      {live > 0.42 && <ellipse cx={legs[1][0] + 10} cy={legs[1][1] + 2} rx={20} ry={9} fill={C.black} opacity={clamp01((live - 0.42) / 0.1)} />}
      {live > 0.42 && <ellipse cx={legs[3][0] - 10} cy={legs[3][1] + 2} rx={20} ry={9} fill={C.black} opacity={clamp01((live - 0.42) / 0.1)} />}
      {/* upper body breathes */}
      <g transform={`translate(0,${bob})`}>
        <Ink t={t} at={a(0.12)} dur={0.18} w={W} d={line([0, -214], [0, run ? -110 : -110 - bob])} />
        {arm(P.l, 0)}
        {arm(P.r, 0.06)}
        <g transform={`rotate(${nod},0,-214)`}>
          <Ink t={t} at={a(0)} dur={0.3} w={W} fill={C.white} d={circ(hx, hy, 48)} />
          <g opacity={faceOn}>
            <ellipse cx={-16} cy={hy - 8} rx={5} ry={eyeRy} fill={C.black} />
            <ellipse cx={16} cy={hy - 8} rx={5} ry={eyeRy} fill={C.black} />
            <path d={`M-27,${hy - 25 + browLift} Q-17,${hy - 32 + browLift} -7,${hy - 26 + browLift} M7,${hy - 26 + browLift} Q17,${hy - 32 + browLift} 27,${hy - 25 + browLift}`} fill="none" stroke={C.black} strokeWidth={4.5} strokeLinecap="round" />
            <path d={mouth} fill={mood === 'worried' ? 'none' : C.black} stroke={C.black} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
          </g>
        </g>
        {/* three motion ticks beside the head */}
        {tk > 0 && (
          <g stroke={C.black} strokeWidth={W - 1.5} strokeLinecap="round" opacity={tk}>
            {[-35, -60, -85].map((deg, i) => {
              const r = (deg * Math.PI) / 180, r1 = 62, r2 = 62 + 22 * tk;
              const sx = side * (flip ? -1 : 1);
              return <line key={i} x1={hx + sx * Math.cos(r) * r1} y1={hy + Math.sin(r) * r1} x2={hx + sx * Math.cos(r) * r2} y2={hy + Math.sin(r) * r2} />;
            })}
          </g>
        )}
        {run && live > 0.5 && (
          <g stroke={C.black} strokeWidth={W - 2} strokeLinecap="round" opacity={0.8}>
            <line x1={-80} y1={-230} x2={-130} y2={-230} /><line x1={-90} y1={-190} x2={-150} y2={-190} /><line x1={-80} y1={-150} x2={-125} y2={-150} />
          </g>
        )}
        {bubble && <g transform={flip ? 'scale(-1,1)' : undefined}><Bubble b={bubble} t={t} side={side} /></g>}
      </g>
    </g>
  );
};

// "Perfect product" box (local ~200 x 200): isometric gift-like box, yellow top, orange ribbon; sparkles twinkle when
// `shine`; `basic` = plain cardboard box with a scribbled 'v1' tag instead (basic version / MVP).
export const ProductBox: React.FC<{x: number; y: number; s?: number; at: number; t: number; basic?: boolean}> = ({x, y, s = 1, at, t, basic}) => {
  if (t < at) return null;
  const tw = (k: number) => 0.6 + 0.4 * Math.sin((t - at) * 5 + k * 2);
  const sp = clamp01((t - at - 0.6) / 0.15);
  const star = (cx: number, cy: number, r: number) => `M${cx},${cy - r} Q${cx},${cy} ${cx + r},${cy} Q${cx},${cy} ${cx},${cy + r} Q${cx},${cy} ${cx - r},${cy} Q${cx},${cy} ${cx},${cy - r} Z`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={100} cy={196} rx={90} ry={12} fill={C.grey} opacity={0.13} />
      <Ink t={t} at={at} dur={0.3} w={W} fill={basic ? C.white : C.yellow} d="M10,60 L100,20 L190,60 L100,100 Z" />
      <Ink t={t} at={at + 0.15} dur={0.3} w={W} fill={C.white} d="M10,60 V150 L100,192 V100 Z" />
      <Ink t={t} at={at + 0.2} dur={0.3} w={W} fill={C.white} d="M190,60 V150 L100,192 V100 Z" />
      {!basic && <Ink t={t} at={at + 0.4} w={W - 1} color={C.orange} d="M55,40 L145,80 V172 M145,80 L55,120 V40" />}
      {basic && <Ink t={t} at={at + 0.4} w={W - 2} d="M40,110 L52,140 L64,110 M80,112 L88,106 V146" />}
      {!basic && sp > 0 && (
        <g fill={C.yellow} stroke={C.black} strokeWidth={3.5} strokeLinejoin="round">
          <path d={star(210, 10, 22 * sp * tw(0))} /><path d={star(-14, 30, 16 * sp * tw(1))} /><path d={star(170, -30, 13 * sp * tw(2))} />
        </g>
      )}
    </g>
  );
};

// Skateboard (local ~220 x 66): orange deck, trucks, two wheels. MVP stage 1 / ride for a stick figure (deck top at y 14).
export const Skateboard: React.FC<{x: number; y: number; s?: number; at: number; t: number}> = ({x, y, s = 1, at, t}) => (
  t < at ? null : <g transform={`translate(${x},${y}) scale(${s})`}>
    <Ink t={t} at={at} dur={0.3} w={W} fill={C.orange} d="M16,14 H204 Q218,14 216,24 Q214,30 204,30 H16 Q6,30 4,24 Q2,14 16,14 Z" />
    <Ink t={t} at={at + 0.2} w={W - 1} d="M52,30 V40 M168,30 V40" />
    <Ink t={t} at={at + 0.3} w={W - 1} fill={C.white} d={`${circ(52, 52, 12)} ${circ(168, 52, 12)}`} />
  </g>
);

// Bicycle (local ~240 x 150): two wheels, orange frame, seat and handlebar. MVP stage 3.
export const Bicycle: React.FC<{x: number; y: number; s?: number; at: number; t: number}> = ({x, y, s = 1, at, t}) => (
  t < at ? null : <g transform={`translate(${x},${y}) scale(${s})`}>
    <Ink t={t} at={at} dur={0.35} w={W} fill={C.white} d={`${circ(55, 105, 42)} ${circ(185, 105, 42)}`} />
    <Ink t={t} at={at + 0.25} w={W} color={C.orange} d="M55,105 L100,52 H165 L185,105 M100,52 L120,105 L165,52 M120,105 H55" />
    <Ink t={t} at={at + 0.45} w={W} d="M100,52 L94,36 M82,34 H108 M165,52 L160,30 H184" />
  </g>
);
