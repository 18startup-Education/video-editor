// Assets added for "Orientation" (Nov 2026), same marker style as Illustrations.tsx.
import React from 'react';
import {Easing} from 'remotion';
import {C, Ink} from './Illustrations';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;

// Rupee money bag (local ~170 x 190): yellow sack, tied neck, orange rupee sign.
export const MoneyBag: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.yellow} d="M58,52 C20,80 6,120 14,150 C22,180 60,188 86,188 C112,188 150,180 158,150 C166,120 150,80 112,52 Z" />
    <Ink t={t} at={at + 0.25} fill={C.yellow} d="M60,52 C50,30 56,12 70,20 C78,8 94,8 102,20 C116,12 122,30 112,52 Z" />
    <Ink t={t} at={at + 0.35} w={6} d="M56,54 Q86,64 116,54" />
    <Ink t={t} at={at + 0.5} w={6} color={C.orange} d="M62,100 H112 M62,118 H112 M74,100 C104,100 104,136 74,136 L108,164" />
  </G>
);

// Coin stack (local ~150 x 150): n stacked yellow coins.
export const Coins: React.FC<Base & {n?: number}> = ({x, y, s = 1, at, t, n = 4}) => (
  <G x={x} y={y} s={s}>
    {Array.from({length: n}).map((_, k) => {
      const b = 130 - k * 22;
      return <Ink key={k} t={t} at={at + k * 0.08} w={4.5} fill={C.yellow} d={`M10,${b} V${b + 14} C10,${b + 30} 140,${b + 30} 140,${b + 14} V${b} C140,${b - 16} 10,${b - 16} 10,${b} Z`} />;
    })}
    <Ink t={t} at={at + n * 0.08 + 0.1} w={4.5} d={`M10,${130 - (n - 1) * 22} C10,${146 - (n - 1) * 22} 140,${146 - (n - 1) * 22} 140,${130 - (n - 1) * 22}`} />
  </G>
);

// Big rupee coin (local ~140 x 140).
export const RupeeCoin: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.yellow} d="M70,4 C108,4 136,32 136,70 C136,108 108,136 70,136 C32,136 4,108 4,70 C4,32 32,4 70,4 Z" />
    <Ink t={t} at={at + 0.25} w={4} d="M70,20 C98,20 120,42 120,70 C120,98 98,120 70,120 C42,120 20,98 20,70 C20,42 42,20 70,20 Z" />
    <Ink t={t} at={at + 0.4} w={7} color={C.orange} d="M48,44 H94 M48,62 H94 M58,44 C86,44 86,80 58,80 L92,104" />
  </G>
);

// Gear (local ~160 x 160), turns slowly after drawing.
export const Gear: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const rot = t > at + 0.6 ? (t - at - 0.6) * 25 : 0;
  const pts: string[] = [];
  for (let k = 0; k < 16; k++) {
    const r = k % 2 === 0 ? 76 : 58;
    const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2;
    pts.push(`${(80 + r * Math.cos(a0)).toFixed(1)},${(80 + r * Math.sin(a0)).toFixed(1)}`, `${(80 + r * Math.cos(a1)).toFixed(1)},${(80 + r * Math.sin(a1)).toFixed(1)}`);
  }
  return (
    <G x={x} y={y} s={s}>
      <g transform={`rotate(${rot.toFixed(2)} 80 80)`}>
        <Ink t={t} at={at} dur={0.5} fill={C.orange} d={'M' + pts.join(' L') + ' Z'} />
        <Ink t={t} at={at + 0.35} fill={C.white} d="M80,56 C94,56 104,66 104,80 C104,94 94,104 80,104 C66,104 56,94 56,80 C56,66 66,56 80,56 Z" />
      </g>
    </G>
  );
};

// Open book (local ~200 x 130).
export const Book: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M100,26 C70,8 34,8 8,18 V118 C34,108 70,108 100,126 C130,108 166,108 192,118 V18 C166,8 130,8 100,26 Z" />
    <Ink t={t} at={at + 0.3} w={4.5} d="M100,26 V126" />
    <Ink t={t} at={at + 0.4} w={3.5} color={C.grey} d="M24,40 C46,34 66,34 84,42 M24,62 C46,56 66,56 84,64 M24,84 C46,78 66,78 84,86 M116,42 C134,34 154,34 176,40 M116,64 C134,56 154,56 176,62" />
    <Ink t={t} at={at + 0.5} w={5} color={C.orange} d="M116,86 C134,78 154,78 176,84" />
  </G>
);

// Small car (local ~240 x 130): compact rounded hatchback, yellow body, no logo.
export const Car: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.yellow} d="M20,100 V74 C20,62 30,58 40,56 L70,18 C76,10 84,8 96,8 H150 C166,8 176,14 184,26 L206,58 C220,62 228,70 228,82 V100 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} w={4} d="M80,56 L102,24 H128 V56 Z M140,56 V24 H160 C166,24 170,28 174,34 L188,56 Z" />
    <Ink t={t} at={at + 0.35} w={4} d="M22,78 H226" />
    <Ink t={t} at={at + 0.4} fill={C.black} d="M48,102 C48,86 80,86 80,102 C80,118 48,118 48,102 Z M168,102 C168,86 200,86 200,102 C200,118 168,118 168,102 Z" />
    <Ink t={t} at={at + 0.5} fill={C.white} w={3} d="M58,102 C58,98 70,98 70,102 C70,106 58,106 58,102 Z M178,102 C178,98 190,98 190,102 C190,106 178,106 178,102 Z" />
    <Ink t={t} at={at + 0.45} fill={C.orange} w={3.5} d="M212,66 H226 V76 H212 Z" />
  </G>
);

// Tree (local ~170 x 240): trunk, cloud canopy with a few hatch marks.
export const Tree: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.white} d="M72,236 C76,200 76,170 72,140 H98 C94,170 94,200 98,236 Z" />
    <Ink t={t} at={at + 0.15} dur={0.45} fill={C.white} d="M40,140 C10,136 4,100 26,86 C14,56 40,30 66,40 C74,10 120,8 128,38 C156,30 176,62 160,84 C180,104 166,140 136,138 C124,156 96,156 86,142 C72,156 48,154 40,140 Z" />
    <Ink t={t} at={at + 0.45} w={3.5} color={C.grey} d="M54,100 L66,90 M110,70 L122,60 M124,112 L136,102" />
    <Ink t={t} at={at + 0.1} w={5} d="M40,238 H130" />
  </G>
);

// Snake (local ~310 x 140): wavy orange body with yellow bands, head, flicking tongue.
export const Snake: React.FC<Base & {flip?: boolean}> = ({x, y, s = 1, at, t, flip}) => {
  const flick = t > at + 0.8 && Math.floor((t - at) * 4) % 2 === 0;
  const body = 'M10,110 C50,60 90,140 130,100 C170,60 200,120 240,80';
  return (
    <G x={x} y={y} s={s}><g transform={flip ? 'matrix(-1 0 0 1 310 0)' : undefined}>
      <Ink t={t} at={at} dur={0.6} w={28} d={body} />
      <Ink t={t} at={at + 0.05} dur={0.6} w={18} color={C.orange} d={body} />
      <Ink t={t} at={at + 0.5} w={5} color={C.yellow} d="M44,86 L52,98 M92,112 L100,124 M150,80 L160,90 M196,98 L206,108" />
      <Ink t={t} at={at + 0.5} fill={C.orange} d="M232,62 C252,52 276,58 282,74 C286,88 268,98 250,96 C238,96 228,86 232,62 Z" />
      {t >= at + 0.7 && <circle cx={262} cy={70} r={5} fill={C.black} />}
      {flick && <path d="M284,82 L300,86 L308,80 M300,86 L308,92" stroke={C.black} strokeWidth={4} fill="none" strokeLinecap="round" />}
    </g></G>
  );
};

// Small figure for crowds (local ~70 x 170): round head, shirt colour, poses. `grey` = time it fades to grey (failed).
export type MiniProps = Base & {shirt?: 'orange' | 'yellow' | 'grey' | 'white'; pose?: 'stand' | 'run' | 'lie' | 'arms' | 'back'; grey?: number};
export const Mini: React.FC<MiniProps> = ({x, y, s = 1, at, t, shirt = 'orange', pose = 'stand', grey}) => {
  const g = grey !== undefined && t >= grey;
  const fill = g ? C.grey : shirt === 'yellow' ? C.yellow : shirt === 'grey' ? C.grey : shirt === 'white' ? C.white : C.orange;
  const body = 'M10,146 C12,98 22,80 35,80 C48,80 58,98 60,146 Z';
  const head = 'M35,22 C50,22 60,34 60,48 C60,64 50,74 35,74 C20,74 10,64 10,48 C10,34 20,22 35,22 Z';
  const inner = (
    <>
      {pose === 'arms' && <Ink t={t} at={at + 0.3} w={4.5} d="M16,98 L0,64 M54,98 L70,64" />}
      {pose === 'run' && <Ink t={t} at={at + 0.3} w={4.5} d="M16,100 L-6,116 M54,96 L74,84 M24,146 L10,168 M46,146 L66,160" />}
      {(pose === 'stand' || pose === 'back' || pose === 'arms') && <Ink t={t} at={at + 0.3} w={4.5} d="M24,146 V168 M46,146 V168" />}
      {pose === 'lie' && <Ink t={t} at={at + 0.3} w={4.5} d="M24,146 V166 M46,146 V166" />}
      <Ink t={t} at={at} fill={fill} d={body} />
      <Ink t={t} at={at + 0.1} fill={C.white} d={head} />
      <Ink t={t} at={at + 0.2} fill={C.black} w={3.5} d="M12,44 C8,18 60,14 58,42 C48,34 24,32 12,44 Z" />
      {pose !== 'back' && t >= at + 0.3 && <>
        {pose === 'lie'
          ? <path d="M23,52 L31,52 M39,52 L47,52" stroke={C.black} strokeWidth={3.5} strokeLinecap="round" />
          : <><circle cx={27} cy={52} r={3} fill={C.black} /><circle cx={43} cy={52} r={3} fill={C.black} /></>}
      </>}
    </>
  );
  if (pose === 'lie') return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at + 0.3} w={4.5} d="M126,150 H164 M126,162 H160" />
      <Ink t={t} at={at} fill={fill} d="M44,170 C42,140 70,132 100,134 C118,135 130,140 130,152 C130,164 120,170 106,170 Z" />
      <Ink t={t} at={at + 0.1} fill={C.white} d="M24,128 C40,128 50,140 50,152 C50,166 40,176 24,176 C8,176 -2,166 -2,152 C-2,140 8,128 24,128 Z" />
      <Ink t={t} at={at + 0.2} fill={C.black} w={3.5} d="M-2,150 C-6,124 46,120 48,146 C38,138 12,136 -2,150 Z" />
      <Ink t={t} at={at + 0.3} w={3.5} d="M10,156 L18,156 M28,156 L36,156" />
      <Ink t={t} at={at + 0.45} w={4} color={C.orange} d="M14,108 C4,100 14,88 22,96 C28,102 20,110 16,104 M40,100 C32,92 42,82 48,90 C52,96 46,100 42,96" />
    </G>
  );
  return <G x={x} y={y} s={s}>{inner}</G>;
};

// Balance scale (local ~760 x 460). Beam pivots at (380,70); tilt eases from 0 to `tilt` deg (positive = right pan down) at `tiltAt`.
// Pans carry hand-lettered labels that ride with them.
export const Scale: React.FC<Base & {font: string; tilt?: number; tiltAt?: number; left?: {text: string; at: number}[]; right?: {text: string; at: number}[]}> = ({x, y, s = 1, at, t, font, tilt = 0, tiltAt, left = [], right = []}) => {
  const k = tiltAt !== undefined ? EASE(clamp01((t - tiltAt) / 1.2)) : 0;
  const th = (tilt * k * Math.PI) / 180;
  const L = 280, cx = 380, cy = 70;
  const lx = cx - L * Math.cos(th), ly = cy - L * Math.sin(th);
  const rx = cx + L * Math.cos(th), ry = cy + L * Math.sin(th);
  const pan = (px: number, py: number, labels: {text: string; at: number}[], a0: number) => (
    <g>
      <Ink t={t} at={a0} w={3.5} color={C.grey} d={`M${px},${py} L${px - 110},${py + 230} M${px},${py} L${px + 110},${py + 230}`} />
      <Ink t={t} at={a0 + 0.2} fill={C.orange} d={`M${px - 140},${py + 228} H${px + 140} C${px + 130},${py + 262} ${px - 130},${py + 262} ${px - 140},${py + 228} Z`} />
      {labels.map((lb, i) => t >= lb.at && (
        <text key={i} x={px} y={py + 208 - (labels.length - 1 - i) * 56} fontFamily={font} fontSize={50} textAnchor="middle" fill={C.black} stroke={C.white} strokeWidth={12} strokeLinejoin="round" paintOrder="stroke"
          opacity={OUT(clamp01((t - lb.at) / 0.35))}>{lb.text}</text>
      ))}
    </g>
  );
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} w={7} d={`M${cx},${cy} V430`} />
      <Ink t={t} at={at + 0.15} fill={C.orange} d={`M${cx - 110},440 C${cx - 100},410 ${cx + 100},410 ${cx + 110},440 Z`} />
      <Ink t={t} at={at + 0.3} w={9} d={`M${lx.toFixed(1)},${ly.toFixed(1)} L${rx.toFixed(1)},${ry.toFixed(1)}`} dur={0.4} />
      <Ink t={t} at={at + 0.1} fill={C.yellow} w={4.5} d={`M${cx},${cy - 24} C${cx + 16},${cy - 24} ${cx + 20},${cy - 8} ${cx + 20},${cy} C${cx + 20},${cy + 14} ${cx + 10},${cy + 22} ${cx},${cy + 22} C${cx - 10},${cy + 22} ${cx - 20},${cy + 12} ${cx - 20},${cy} C${cx - 20},${cy - 14} ${cx - 10},${cy - 24} ${cx},${cy - 24} Z`} />
      {pan(lx, ly, left, at + 0.5)}
      {pan(rx, ry, right, at + 0.6)}
    </G>
  );
};
