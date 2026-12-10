// Assets added for "Understanding Investors" (Nov 2026), same marker style as Illustrations.tsx.
import React from 'react';
import {C, Ink} from './Illustrations';

type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy} A${r},${r} 0 1,1 ${cx + r},${cy} A${r},${r} 0 1,1 ${cx - r},${cy - 1}`;

// Bus (local ~280 x 150): orange body, white window row, door, wheels.
export const Bus: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.orange} d="M10,120 V22 Q10,10 22,10 H250 Q270,10 272,30 L276,120 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} w={4} d="M26,26 H66 V62 H26 Z M78,26 H118 V62 H78 Z M130,26 H170 V62 H130 Z M182,26 H222 V62 H182 Z M234,26 H262 L266,62 H234 Z" />
    <Ink t={t} at={at + 0.4} w={4} d="M12,84 H274" />
    <Ink t={t} at={at + 0.45} fill={C.black} d={circ(62, 122, 18) + ' ' + circ(224, 122, 18)} />
    <Ink t={t} at={at + 0.55} fill={C.white} w={3} d={circ(62, 122, 6) + ' ' + circ(224, 122, 6)} />
  </G>
);

// F1 car (local ~300 x 110): low yellow body, orange wings, driver helmet, big wheels.
export const F1: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at + 0.15} fill={C.orange} d="M4,40 H34 V78 H4 Z M262,60 H300 V84 H262 Z" />
    <Ink t={t} at={at} dur={0.5} fill={C.yellow} d="M30,82 L36,56 L120,50 L150,34 L190,36 L206,54 L290,64 L296,84 Z" />
    <Ink t={t} at={at + 0.35} fill={C.orange} w={4} d={circ(168, 34, 14)} />
    <Ink t={t} at={at + 0.4} fill={C.black} d={circ(70, 86, 24) + ' ' + circ(246, 86, 24)} />
    <Ink t={t} at={at + 0.5} fill={C.white} w={3} d={circ(70, 86, 8) + ' ' + circ(246, 86, 8)} />
    <Ink t={t} at={at + 0.6} w={4} color={C.grey} d="M-40,50 H-8 M-56,70 H-10 M-36,90 H-6" />
  </G>
);

// Steering wheel (local ~170 x 170).
export const Wheel: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} w={12} d={circ(85, 85, 74)} />
    <Ink t={t} at={at + 0.3} fill={C.orange} w={5} d={circ(85, 85, 20)} />
    <Ink t={t} at={at + 0.4} w={10} d="M14,80 Q50,66 65,80 M105,80 Q120,66 156,80 M85,105 V158" />
  </G>
);

// Stopwatch (local ~160 x 190): hand sweeps after drawing.
export const Stopwatch: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const a = t > at + 0.6 ? (t - at - 0.6) * 220 : 0;
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at + 0.1} fill={C.orange} d="M66,10 H94 V28 H66 Z M124,34 L140,22 L150,34 L134,46 Z" />
      <Ink t={t} at={at} dur={0.45} fill={C.white} d={circ(80, 110, 72)} />
      <Ink t={t} at={at + 0.35} w={4} d="M80,48 V58 M80,162 V172 M18,110 H28 M132,110 H142" />
      {t >= at + 0.45 && <g transform={`rotate(${a.toFixed(1)} 80 110)`}><path d="M80,110 V58" stroke={C.orange} strokeWidth={6} strokeLinecap="round" /></g>}
      {t >= at + 0.45 && <circle cx={80} cy={110} r={7} fill={C.black} />}
    </G>
  );
};

// Chip / GPU (local ~220 x 220): pins on four sides, yellow die.
export const Chip: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const pins: string[] = [];
  for (let k = 0; k < 5; k++) {
    const p = 50 + k * 30;
    pins.push(`M${p},10 V34 M${p},186 V210 M10,${p} H34 M186,${p} H210`);
  }
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at + 0.3} w={6} d={pins.join(' ')} />
      <Ink t={t} at={at} dur={0.45} fill={C.white} d="M34,34 H186 V186 H34 Z" />
      <Ink t={t} at={at + 0.4} fill={C.yellow} w={4} d="M62,62 H158 V158 H62 Z" />
      <Ink t={t} at={at + 0.6} w={4} color={C.orange} d="M82,90 H138 M82,110 H138 M82,130 H118" />
    </G>
  );
};

// Play button (local ~150 x 150).
export const Play: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.orange} d={circ(75, 75, 66)} />
    <Ink t={t} at={at + 0.3} fill={C.white} d="M56,42 L112,75 L56,108 Z" />
  </G>
);

// Ambulance (local ~260 x 150): white van, orange cross and stripe, light.
export const Ambulance: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at + 0.1} fill={C.orange} w={4} d="M70,0 H96 V14 H70 Z" />
    <Ink t={t} at={at} dur={0.5} fill={C.white} d="M10,120 V20 Q10,14 18,14 H170 V40 H206 L246,80 V120 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} w={4} d="M178,48 H204 L232,80 H178 Z" />
    <Ink t={t} at={at + 0.35} fill={C.orange} w={3} d="M78,36 H96 V54 H114 V72 H96 V90 H78 V72 H60 V54 H78 Z" />
    <Ink t={t} at={at + 0.4} w={4} color={C.orange} d="M12,100 H244" />
    <Ink t={t} at={at + 0.45} fill={C.black} d={circ(60, 122, 18) + ' ' + circ(200, 122, 18)} />
    <Ink t={t} at={at + 0.55} fill={C.white} w={3} d={circ(60, 122, 6) + ' ' + circ(200, 122, 6)} />
  </G>
);

// Medical kit / surgeon sign (local ~150 x 130).
export const Medkit: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} w={6} d="M52,30 V16 H98 V30" />
    <Ink t={t} at={at + 0.1} dur={0.4} fill={C.white} d="M8,30 H142 V124 H8 Z" />
    <Ink t={t} at={at + 0.35} fill={C.orange} w={3} d="M64,48 H86 V66 H104 V88 H86 V106 H64 V88 H46 V66 H64 Z" />
  </G>
);

// Heart (local ~140 x 130) with a crack line for "heart attack".
export const Heart: React.FC<Base & {crack?: boolean}> = ({x, y, s = 1, at, t, crack}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.orange} d="M70,124 C30,96 6,72 6,44 C6,20 24,6 42,6 C56,6 66,14 70,26 C74,14 84,6 98,6 C116,6 134,20 134,44 C134,72 110,96 70,124 Z" />
    {crack && <Ink t={t} at={at + 0.4} w={5} d="M70,26 L60,52 L78,66 L62,92 L70,112" />}
  </G>
);

// Ribbon badge (local ~130 x 170): round medal with two tails; label written separately.
export const Badge: React.FC<Base & {color?: 'yellow' | 'orange'}> = ({x, y, s = 1, at, t, color = 'yellow'}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at + 0.25} fill={C.orange} d="M36,100 L18,166 L42,152 L56,172 L66,112 Z M94,100 L112,166 L88,152 L74,172 L64,112 Z" />
    <Ink t={t} at={at} dur={0.45} fill={color === 'orange' ? C.orange : C.yellow} d={circ(65, 64, 58)} />
    <Ink t={t} at={at + 0.3} w={4} d={circ(65, 64, 44)} />
  </G>
);

// Star (local ~140 x 140).
export const Star: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.yellow} d="M70,6 L88,50 L134,52 L98,82 L110,128 L70,102 L30,128 L42,82 L6,52 L52,50 Z" />
  </G>
);

// Bandage / plaster (local ~140 x 60), slightly rotated.
export const Plaster: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <g transform="rotate(-20 70 30)">
      <Ink t={t} at={at} dur={0.4} fill={C.yellow} d="M10,14 H130 Q140,14 140,30 Q140,46 130,46 H10 Q0,46 0,30 Q0,14 10,14 Z" />
      <Ink t={t} at={at + 0.3} fill={C.white} w={3.5} d="M50,16 H90 V44 H50 Z" />
    </g>
  </G>
);

// Bank (local ~220 x 200): pediment, columns, base.
export const Bank: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.orange} d="M10,62 L110,10 L210,62 Z" />
    <Ink t={t} at={at + 0.25} fill={C.white} w={4.5} d="M34,74 H58 V164 H34 Z M76,74 H100 V164 H76 Z M120,74 H144 V164 H120 Z M162,74 H186 V164 H162 Z" />
    <Ink t={t} at={at + 0.45} fill={C.yellow} d="M10,166 H210 V190 H10 Z" />
    <Ink t={t} at={at + 0.5} w={6} color={C.black} d="M98,46 H122" />
  </G>
);

// Pie (local ~180 x 180): yellow disc with an orange slice that pulls out.
export const Pie: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const k = Math.max(0, Math.min(1, (t - at - 0.6) / 0.4));
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.45} fill={C.yellow} d="M90,90 L90,10 A80,80 0 1,1 20,130 Z" />
      <g transform={`translate(${(-14 * k).toFixed(1)},${(-10 * k).toFixed(1)})`}>
        <Ink t={t} at={at + 0.35} fill={C.orange} d="M90,90 L20,130 A80,80 0 0,1 90,10 Z" />
      </g>
    </G>
  );
};

// Gold bar (local ~170 x 90).
export const GoldBar: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.yellow} d="M10,80 L34,14 H136 L160,80 Z" />
    <Ink t={t} at={at + 0.3} w={4} d="M46,28 H124" />
    <Ink t={t} at={at + 0.45} w={4} color={C.orange} d="M150,-6 L158,-20 M164,6 L180,0 M138,-12 L136,-28" />
  </G>
);

// Ring with a stone = jewellery (local ~140 x 160).
export const Jewel: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} w={12} color={C.orange} d={circ(70, 100, 50)} />
    <Ink t={t} at={at + 0.3} fill={C.yellow} w={4} d="M46,48 L58,24 H82 L94,48 L70,70 Z" />
    <Ink t={t} at={at + 0.5} w={4} color={C.orange} d="M40,14 L30,0 M100,14 L110,0 M70,8 V-8" />
  </G>
);

// Rising chart (local ~220 x 180): axes, zig-zag line, arrow head.
export const Trend: React.FC<Base & {down?: boolean}> = ({x, y, s = 1, at, t, down}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} w={5} d="M14,6 V170 H214" />
    <Ink t={t} at={at + 0.25} dur={0.5} w={7} color={C.orange} d={down ? 'M30,40 L80,70 L110,60 L160,120 L200,150' : 'M30,150 L80,110 L110,124 L160,60 L200,26'} />
    <Ink t={t} at={at + 0.7} w={7} color={C.orange} d={down ? 'M176,152 L200,150 L196,126' : 'M176,24 L200,26 L198,50'} />
  </G>
);

// Paint palette (local ~200 x 150).
export const Palette: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.white} d="M100,8 C164,8 196,44 196,80 C196,112 168,118 150,110 C132,102 118,112 124,128 C130,144 112,148 96,146 C40,142 6,116 6,78 C6,38 46,8 100,8 Z" />
    <Ink t={t} at={at + 0.3} fill={C.orange} w={3} d={circ(60, 52, 13)} />
    <Ink t={t} at={at + 0.38} fill={C.yellow} w={3} d={circ(104, 38, 13)} />
    <Ink t={t} at={at + 0.46} fill={C.black} w={3} d={circ(150, 54, 11)} />
    <Ink t={t} at={at + 0.54} fill={C.orange} w={3} d={circ(52, 100, 12)} />
  </G>
);

// Calculator (local ~130 x 170).
export const Calculator: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const keys: string[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const kx = 22 + c * 32, ky = 70 + r * 30;
    keys.push(`M${kx},${ky} H${kx + 22} V${ky + 20} H${kx} Z`);
  }
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.4} fill={C.white} d="M8,6 H122 V164 H8 Z" />
      <Ink t={t} at={at + 0.25} fill={C.yellow} w={4} d="M22,20 H108 V52 H22 Z" />
      {keys.map((d, i) => <Ink key={i} t={t} at={at + 0.35 + i * 0.03} w={3} fill={i === 8 ? C.orange : C.white} d={d} />)}
    </G>
  );
};

// Crack (local ~60 x 220): zig-zag black split.
export const Crack: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}><Ink t={t} at={at} dur={0.35} w={7} d="M30,0 L14,40 L40,72 L18,116 L44,150 L24,220" /></G>
);

// Superhero cape (local ~170 x 170).
export const Cape: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.orange} d="M56,10 H114 L166,160 Q120,146 86,166 Q52,146 4,160 Z" />
    <Ink t={t} at={at + 0.3} fill={C.yellow} w={4} d="M86,60 L96,84 L122,86 L102,102 L108,128 L86,114 L64,128 L70,102 L50,86 L76,84 Z" />
  </G>
);

// Handshake (local ~220 x 120): two sleeves meeting, clasped hands.
export const Handshake: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.orange} d="M0,40 H60 L70,80 H0 Z" />
    <Ink t={t} at={at + 0.1} fill={C.yellow} d="M220,40 H160 L150,80 H220 Z" />
    <Ink t={t} at={at + 0.3} dur={0.45} fill={C.white} d="M60,42 C84,30 104,30 120,40 L156,42 L150,82 C130,98 104,100 86,94 L68,80 Z" />
    <Ink t={t} at={at + 0.55} w={4} d="M94,56 C104,64 114,64 122,58 M92,70 C104,78 116,78 126,72 M96,84 C106,90 116,88 124,84" />
  </G>
);

// Startup tile (local ~110 x 110): small framed card with a rocket-ish mark.
export const Tile: React.FC<Base & {fill?: 'white' | 'yellow' | 'orange' | 'grey'}> = ({x, y, s = 1, at, t, fill = 'white'}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.35} fill={fill === 'yellow' ? C.yellow : fill === 'orange' ? C.orange : fill === 'grey' ? '#D9D9D9' : C.white} d="M8,8 H102 V102 H8 Z" />
    <Ink t={t} at={at + 0.25} w={4} d="M55,26 C66,38 68,56 66,74 H44 C42,56 44,38 55,26 Z M44,74 L36,86 M66,74 L74,86" />
  </G>
);
