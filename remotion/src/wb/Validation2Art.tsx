// Assets added for "Idea Validation 2" (Nov 2026, Q3-Q5), same marker style as Illustrations.tsx.
import React from 'react';
import {C, Ink} from './Illustrations';

type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy} C${cx - r},${cy - r * 0.56} ${cx - r * 0.56},${cy - r} ${cx},${cy - r} C${cx + r * 0.56},${cy - r} ${cx + r},${cy - r * 0.56} ${cx + r},${cy} C${cx + r},${cy + r * 0.56} ${cx + r * 0.56},${cy + r} ${cx},${cy + r} C${cx - r * 0.56},${cy + r} ${cx - r},${cy + r * 0.56} ${cx - r},${cy} Z`;

// Shield (local ~180 x 210): orange shield, yellow inner band, tick in the middle.
export const Shield: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.orange} d="M90,6 C120,22 150,28 174,28 C176,110 150,170 90,204 C30,170 4,110 6,28 C30,28 60,22 90,6 Z" />
    <Ink t={t} at={at + 0.4} dur={0.4} fill={C.yellow} d="M90,34 C110,44 130,48 148,48 C148,108 128,150 90,174 C52,150 32,108 32,48 C50,48 70,44 90,34 Z" />
    <Ink t={t} at={at + 0.75} w={8} d="M60,104 L84,128 L124,80" />
  </G>
);

// Hourglass (local ~140 x 200): frame, yellow sand falling from top to bottom over time.
export const Hourglass: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const k = Math.max(0, Math.min(1, (t - at - 0.6) / 6));
  const top = 70 - 50 * k, bot = 186 - 50 * k;
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} fill={C.orange} d="M6,6 H134 V22 H6 Z M6,178 H134 V194 H6 Z" />
      {t >= at + 0.45 && (
        <g>
          <path d={`M${22 + (70 - top) * 0.6},${100 - top} H${118 - (70 - top) * 0.6} L70,100 Z`} fill={C.yellow} opacity={top > 21 ? 1 : 0} />
          <path d={`M30,178 H110 L${110 - (186 - bot) * 0.3},${bot} H${30 + (186 - bot) * 0.3} Z`} fill={C.yellow} />
          {k < 1 && <path d="M70,100 V178" stroke={C.yellow} strokeWidth={4} />}
        </g>
      )}
      <Ink t={t} at={at + 0.2} dur={0.5} d="M18,22 C18,60 60,84 66,100 C60,116 18,140 18,178 M122,22 C122,60 80,84 74,100 C80,116 122,140 122,178" />
    </G>
  );
};

// Megaphone (local ~240 x 170): orange cone, white handle, 3 sound arcs.
export const Megaphone: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.orange} d="M20,60 L150,14 V140 L20,96 Z" />
    <Ink t={t} at={at + 0.2} fill={C.white} d="M6,58 H24 V98 H6 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} d="M50,96 L64,150 H86 L76,104 Z" />
    <Ink t={t} at={at + 0.5} w={5} d="M172,60 C182,70 182,86 172,96 M190,44 C208,62 208,94 190,112 M208,28 C234,56 234,100 208,128" />
  </G>
);

// Magnifying glass (local ~200 x 200): white lens with a yellow shine, black handle.
export const Magnifier: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.white} w={7} d={circ(80, 80, 66)} />
    <Ink t={t} at={at + 0.35} w={5} color={C.yellow} d="M40,64 C46,46 60,36 76,32" />
    <Ink t={t} at={at + 0.35} fill={C.orange} d="M126,120 L140,108 L194,166 C198,172 190,182 182,178 Z" />
  </G>
);

// Castle with a moat (local ~380 x 280): towers, orange flag, yellow gate, wavy moat in front.
export const Castle: React.FC<Base & {moatAt?: number}> = ({x, y, s = 1, at, t, moatAt}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.white} d="M40,210 V90 H60 V74 H76 V90 H92 V74 H108 V90 H120 V130 H260 V90 H272 V74 H288 V90 H304 V74 H320 V90 H340 V210 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} d="M120,130 V110 H140 V96 H160 V110 H180 V96 H200 V110 H220 V96 H240 V110 H260 V130" />
    <Ink t={t} at={at + 0.45} fill={C.yellow} d="M164,210 V170 C164,150 216,150 216,170 V210 Z" />
    <Ink t={t} at={at + 0.5} w={4} d="M190,96 V40" />
    <Ink t={t} at={at + 0.6} fill={C.orange} d="M190,40 L232,52 L190,66 Z" />
    <Ink t={t} at={at + 0.55} fill={C.white} w={4} d="M70,120 H90 V146 H70 Z M290,120 H310 V146 H290 Z" />
    <Ink t={t} at={moatAt ?? at + 0.7} dur={0.6} fill={C.yellow} d="M0,218 C40,208 80,228 120,218 C160,208 220,228 260,218 C300,208 340,228 380,218 V262 C340,272 300,252 260,262 C220,272 160,252 120,262 C80,272 40,252 0,262 Z" />
  </G>
);

// Copy machine: two identical yellow sheets with an orange arrow between (local ~330 x 170).
export const Copy: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.yellow} d="M6,10 H110 L130,30 V160 H6 Z" />
    <Ink t={t} at={at + 0.15} w={4} color={C.grey} d="M26,60 H110 M26,90 H110 M26,120 H90" />
    <Ink t={t} at={at + 0.35} w={7} color={C.orange} d="M150,85 H184 M170,70 L186,85 L170,100" />
    <Ink t={t} at={at + 0.5} fill={C.yellow} d="M200,10 H304 L324,30 V160 H200 Z" />
    <Ink t={t} at={at + 0.65} w={4} color={C.grey} d="M220,60 H304 M220,90 H304 M220,120 H284" />
  </G>
);

// Scooter / two-wheeler taxi (local ~300 x 190): orange body, rider seat, two wheels.
export const Scooter: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.orange} d="M70,140 C70,110 100,96 140,96 H196 L214,40 H236 L220,104 C250,110 266,126 268,146 H70 Z" />
    <Ink t={t} at={at + 0.25} fill={C.black} d="M96,84 H170 C178,84 178,98 170,98 H96 C88,98 88,84 96,84 Z" />
    <Ink t={t} at={at + 0.3} w={6} d="M210,40 H252" />
    <Ink t={t} at={at + 0.4} fill={C.white} w={6} d={circ(90, 152, 28) + ' ' + circ(244, 152, 28)} />
    <Ink t={t} at={at + 0.5} fill={C.yellow} d={circ(90, 152, 10) + ' ' + circ(244, 152, 10)} />
  </G>
);

// Six-function wheel helper not needed: functions are drawn as nodes in the scene.

// Multiplication sign / big operator (local ~100 x 100), orange.
export const Times: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} w={12} color={C.orange} d="M14,14 L86,86" />
    <Ink t={t} at={at + 0.15} w={12} color={C.orange} d="M86,14 L14,86" />
  </G>
);
