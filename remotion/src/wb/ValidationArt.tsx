// Assets added for "Idea Validation Main" (Nov 2026), same marker style as Illustrations.tsx.
import React from 'react';
import {C, Ink} from './Illustrations';

type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy} C${cx - r},${cy - r * 0.56} ${cx - r * 0.56},${cy - r} ${cx},${cy - r} C${cx + r * 0.56},${cy - r} ${cx + r},${cy - r * 0.56} ${cx + r},${cy} C${cx + r},${cy + r * 0.56} ${cx + r * 0.56},${cy + r} ${cx},${cy + r} C${cx - r * 0.56},${cy + r} ${cx - r},${cy + r * 0.56} ${cx - r},${cy} Z`;

// Vertical measuring scale (local ~110 x 620): yellow strip, ticks every 40 px (foot marks), long ticks every 5.
export const Ruler: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const ticks: string[] = [];
  for (let k = 0; k <= 15; k++) {
    const yy = 600 - k * 38;
    ticks.push(`M10,${yy} H${k % 5 === 0 ? 70 : 40}`);
  }
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.5} fill={C.yellow} d="M6,0 H104 V620 H6 Z" />
      <Ink t={t} at={at + 0.35} dur={0.6} w={4} d={ticks.join(' ')} />
    </G>
  );
};

// Train (local ~380 x 150): engine + one coach, yellow body, orange stripe, windows, wheels, track.
export const Train: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.yellow} d="M10,120 V40 C10,28 18,22 30,22 H170 V120 Z" />
    <Ink t={t} at={at + 0.15} dur={0.5} fill={C.yellow} d="M184,120 V22 H310 C340,22 368,50 370,90 V120 Z" />
    <Ink t={t} at={at + 0.35} fill={C.white} w={4} d="M28,40 H62 V70 H28 Z M78,40 H112 V70 H78 Z M128,40 H158 V70 H128 Z M200,40 H234 V70 H200 Z M250,40 H284 V70 H250 Z M300,40 H326 C340,46 348,58 350,70 H300 Z" />
    <Ink t={t} at={at + 0.4} w={6} color={C.orange} d="M12,90 H168 M186,90 H368" />
    <Ink t={t} at={at + 0.45} fill={C.black} d={circ(50, 128, 14) + ' ' + circ(130, 128, 14) + ' ' + circ(224, 128, 14) + ' ' + circ(320, 128, 14)} />
    <Ink t={t} at={at + 0.55} w={5} d="M0,146 H380" />
  </G>
);

// Aeroplane, side view (local ~380 x 160). `jet`: small private jet with engine on the tail and orange stripe.
export const Plane: React.FC<Base & {jet?: boolean}> = ({x, y, s = 1, at, t, jet}) => (
  <G x={x} y={y} s={s}>
    {jet ? (
      <>
        <Ink t={t} at={at} dur={0.5} fill={C.white} d="M20,90 C40,70 90,66 160,66 H290 C330,66 360,80 370,96 C360,108 330,112 290,112 H70 C40,112 22,104 20,90 Z" />
        <Ink t={t} at={at + 0.25} fill={C.orange} d="M60,62 L40,14 H70 L110,66 Z" />
        <Ink t={t} at={at + 0.3} fill={C.yellow} d="M70,58 H130 C140,58 140,74 130,74 H70 C60,74 60,58 70,58 Z" />
        <Ink t={t} at={at + 0.35} fill={C.white} d="M170,108 L220,150 H250 L230,108 Z" />
        <Ink t={t} at={at + 0.45} fill={C.white} w={3.5} d={circ(180, 86, 7) + ' ' + circ(210, 86, 7) + ' ' + circ(240, 86, 7) + ' M318,74 C334,76 348,84 354,92 H320 Z'} />
        <Ink t={t} at={at + 0.5} w={5} color={C.orange} d="M140,100 H300" />
      </>
    ) : (
      <>
        <Ink t={t} at={at} dur={0.5} fill={C.white} d="M10,84 C30,64 80,60 150,60 H300 C340,60 370,76 376,94 C368,110 340,116 300,116 H60 C30,116 12,104 10,84 Z" />
        <Ink t={t} at={at + 0.25} fill={C.orange} d="M40,62 L14,6 H50 L100,60 Z" />
        <Ink t={t} at={at + 0.35} fill={C.yellow} d="M150,104 L210,156 H250 L226,104 Z" />
        <Ink t={t} at={at + 0.45} fill={C.white} w={3} d={[130, 160, 190, 220, 250, 280].map((cx) => circ(cx, 82, 7)).join(' ') + ' M326,68 C344,70 360,80 366,88 H330 Z'} />
        <Ink t={t} at={at + 0.5} w={5} color={C.orange} d="M60,100 H320" />
      </>
    )}
  </G>
);

// Cotton bale (local ~220 x 170): fluffy white cloud blob tied with a band.
export const Cotton: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.white} d="M30,150 C4,146 0,110 22,98 C8,70 34,40 62,52 C70,20 112,12 126,40 C152,22 190,40 184,70 C212,80 214,124 192,140 C186,160 150,166 130,152 C110,168 70,166 60,150 C50,156 38,156 30,150 Z" />
    <Ink t={t} at={at + 0.35} w={6} color={C.orange} d="M108,30 C100,70 100,120 110,160" />
    <Ink t={t} at={at + 0.45} w={3.5} color={C.grey} d="M48,96 L58,88 M150,90 L160,82 M150,128 L160,120 M56,128 L66,120" />
  </G>
);

// Steel block (local ~170 x 100): grey-hatched dark bar with a highlight.
export const Steel: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M10,90 V34 L40,10 H160 V66 L130,90 Z" />
    <Ink t={t} at={at + 0.25} w={4} d="M10,34 H130 L160,10 M130,34 V90" />
    <Ink t={t} at={at + 0.4} w={3.5} color={C.grey} d="M24,50 L44,76 M44,50 L64,76 M64,50 L84,76 M84,50 L104,76 M104,50 L120,72" />
  </G>
);

// Couch = comfort zone (local ~320 x 170): orange sofa with cushions and legs.
export const Couch: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.orange} d="M40,90 V30 C40,16 50,10 64,10 H256 C270,10 280,16 280,30 V90 Z" />
    <Ink t={t} at={at + 0.2} fill={C.orange} d="M6,150 V80 C6,66 16,60 28,60 C40,60 50,66 50,80 V110 H270 V80 C270,66 280,60 292,60 C304,60 314,66 314,80 V150 Z" />
    <Ink t={t} at={at + 0.35} fill={C.yellow} w={4} d="M56,110 C56,92 62,86 80,86 H152 C158,86 158,110 158,110 Z M162,110 C162,92 168,86 184,86 H250 C262,86 264,92 264,110 Z" />
    <Ink t={t} at={at + 0.45} w={5} d="M30,150 V166 M290,150 V166" />
  </G>
);

// Nested market circles (local ~620 x 620): TAM (white, big), SAM (yellow), SOM (orange), bottom-aligned.
export const Nested: React.FC<Base & {samAt?: number; somAt?: number}> = ({x, y, s = 1, at, t, samAt, somAt}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.6} fill={C.white} w={5} d={circ(310, 310, 300)} />
    <Ink t={t} at={samAt ?? at + 0.4} dur={0.55} fill={C.yellow} w={5} d={circ(310, 400, 205)} />
    <Ink t={t} at={somAt ?? at + 0.8} dur={0.5} fill={C.orange} w={5} d={circ(310, 490, 110)} />
  </G>
);

// Engine block with energy ticks (local ~220 x 160) = "a powerful engine".
export const Engine: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.5} fill={C.white} d="M30,150 V60 H60 V40 H150 V60 H190 V150 Z" />
    <Ink t={t} at={at + 0.25} fill={C.yellow} w={4} d="M60,40 V20 H150 V40" />
    <Ink t={t} at={at + 0.35} w={4} d="M56,84 H164 M56,108 H164 M56,132 H164" />
    <Ink t={t} at={at + 0.3} fill={C.orange} w={4} d="M190,80 H214 V130 H190 Z M6,90 H30 V124 H6 Z" />
    <Ink t={t} at={at + 0.5} w={5} color={C.orange} d="M60,8 L50,-14 M106,4 V-20 M150,8 L162,-14" />
  </G>
);
