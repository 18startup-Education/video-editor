// Testimonial reel art (Parth, Nov 2026): handheld mic and a small stage with curtains. Brand palette only.
import React from 'react';
import {C, Ink} from './Illustrations';

type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;

// Handheld microphone (local ~90 x 200): mesh head, orange band, handle, two music notes.
export const Mic: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M45,6 C70,6 82,24 82,42 C82,62 68,76 45,76 C22,76 8,62 8,42 C8,24 20,6 45,6 Z" />
    <Ink t={t} at={at + 0.25} w={3.5} d="M20,30 H70 M14,46 H76 M20,62 H70 M45,10 V74" />
    <Ink t={t} at={at + 0.3} fill={C.orange} w={4.5} d="M22,78 H68 L64,96 H26 Z" />
    <Ink t={t} at={at + 0.4} fill={C.black} w={4} d="M28,98 H62 L54,196 H36 Z" />
    <Ink t={t} at={at + 0.6} w={4.5} fill={C.black} d="M118,20 C126,14 134,22 128,30 C122,36 112,30 118,20 Z M128,26 V-14 L150,-20 V2" />
    <Ink t={t} at={at + 0.7} w={4.5} fill={C.black} d="M-34,56 C-26,50 -18,58 -24,66 C-30,72 -40,66 -34,56 Z M-24,62 V24" />
  </G>
);

// Stage / venue (local ~300 x 250): arch, orange curtains, yellow spotlight floor, platform.
export const Stage: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.white} d="M10,240 V60 C10,20 40,10 150,10 C260,10 290,20 290,60 V240" />
    <Ink t={t} at={at + 0.3} fill={C.yellow} w={4} d="M110,200 L150,40 L190,200 Z" />
    <Ink t={t} at={at + 0.35} fill={C.orange} w={4.5} d="M14,40 C60,40 80,60 96,200 H14 Z" />
    <Ink t={t} at={at + 0.4} fill={C.orange} w={4.5} d="M286,40 C240,40 220,60 204,200 H286 Z" />
    <Ink t={t} at={at + 0.3} w={4} d="M14,40 C80,58 220,58 286,40" />
    <Ink t={t} at={at + 0.55} fill={C.white} w={5} d="M0,200 H300 V244 H0 Z" />
    <Ink t={t} at={at + 0.7} w={3.5} d="M40,214 V232 M90,214 V232 M150,214 V232 M210,214 V232 M260,214 V232" />
  </G>
);

// Pitch deck (Ads / Pitch Building 3, Dec 2026; local ~320 x 240): two slides stacked behind a front slide with a title bar,
// orange bar chart and a rising arrow; small stand at the bottom.
export const Deck: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.35} fill={C.white} w={5} d="M44,6 H312 V178 H44 Z" />
    <Ink t={t} at={at + 0.1} dur={0.35} fill={C.white} w={5} d="M26,22 H294 V194 H26 Z" />
    <Ink t={t} at={at + 0.2} dur={0.4} fill={C.white} w={6} d="M8,38 H276 V210 H8 Z" />
    <Ink t={t} at={at + 0.4} fill={C.yellow} w={4} d="M28,56 H190 V80 H28 Z" />
    <Ink t={t} at={at + 0.5} fill={C.orange} w={4} d="M40,190 V150 H70 V190 M92,190 V126 H122 V190 M144,190 V102 H174 V190" />
    <Ink t={t} at={at + 0.7} w={6} color={C.orange} d="M196,170 C214,150 232,128 252,98 M236,100 L254,94 L254,114" />
    <Ink t={t} at={at + 0.75} w={5} d="M142,210 V232 M110,236 H174" />
  </G>
);

// Online group session (Ads / Pitch Building 3, Dec 2026; local ~820 x 510): a monitor with a video call. Big yellow tile =
// mentor (glasses, orange blazer, talking, pointing at a pitch slide); 2 x 3 grid of participants popping in one by one;
// orange LIVE tag, call controls, one participant with a raised hand. Draws in ~1.5 s.
const circ = (cx: number, cy: number, r: number) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
export const VideoCall: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const live = t - at - 0.9;
  const mouth = live > 0 ? 3 + 7 * (0.5 + 0.5 * Math.sin(live * 11)) : 3;
  const pop = (k: number) => Math.max(0, Math.min(1, (t - k) / 0.12));
  const tiles = [[540, 86], [670, 86], [540, 196], [670, 196], [540, 306], [670, 306]];
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.4} fill={C.white} w={6} d="M34,16 H786 Q804,16 804,34 V448 Q804,466 786,466 H34 Q16,466 16,448 V34 Q16,16 34,16 Z" />
      <Ink t={t} at={at + 0.2} w={6} d="M410,466 V496 M320,504 H500" />
      {/* main tile: mentor */}
      <Ink t={t} at={at + 0.3} fill={C.yellow} w={4} d="M40,86 H520 V400 H40 Z" />
      <Ink t={t} at={at + 0.4} fill={C.white} w={4} d="M330,120 H500 V250 H330 Z" />
      <Ink t={t} at={at + 0.55} fill={C.orange} w={3.5} d="M352,232 V200 H372 V232 M392,232 V180 H412 V232 M432,232 V152 H452 V232" />
      <Ink t={t} at={at + 0.65} w={4} color={C.orange} d="M462,170 L486,140 M474,140 H486 V152" />
      <Ink t={t} at={at + 0.45} fill={C.orange} w={5} d="M86,400 C90,330 130,300 190,300 C250,300 290,330 296,400 Z" />
      <Ink t={t} at={at + 0.5} w={4} d="M190,302 L174,352 L190,400 M190,302 L206,352 L190,400" />
      <Ink t={t} at={at + 0.5} fill={C.white} w={5} d={circ(190, 228, 56)} />
      <Ink t={t} at={at + 0.6} fill={C.black} w={4} d="M136,214 C134,176 160,160 190,162 C222,160 248,178 244,214 C232,196 214,188 190,190 C166,188 148,196 136,214 Z" />
      <Ink t={t} at={at + 0.7} w={4} d={`${circ(170, 230, 13)} ${circ(212, 230, 13)} M183,230 H199`} />
      {t > at + 0.75 && <ellipse cx={191} cy={262} rx={11} ry={mouth} fill={C.black} />}
      <Ink t={t} at={at + 0.75} fill={C.orange} w={5} d="M284,360 C300,320 318,280 330,236 L344,232 L340,250 C326,292 310,334 300,372 Z" />
      {/* participants */}
      {tiles.map(([tx, ty], i) => {
        const k = at + 0.75 + i * 0.12;
        const shirt = i % 2 === 0 ? C.yellow : C.orange;
        return (
          <g key={i}>
            <Ink t={t} at={k} fill={C.white} w={4} d={`M${tx},${ty} H${tx + 112} V${ty + 98} H${tx} Z`} />
            <g opacity={pop(k + 0.15)}>
              <path d={`M${tx + 26},${ty + 98} C${tx + 28},${ty + 74} ${tx + 40},${ty + 66} ${tx + 56},${ty + 66} C${tx + 72},${ty + 66} ${tx + 84},${ty + 74} ${tx + 86},${ty + 98} Z`} fill={shirt} stroke={C.black} strokeWidth={3.5} />
              <circle cx={tx + 56} cy={ty + 44} r={20} fill={C.white} stroke={C.black} strokeWidth={3.5} />
              <path d={`M${tx + 37},${ty + 38} C${tx + 40},${ty + 22} ${tx + 72},${ty + 20} ${tx + 75},${ty + 38} C${tx + 64},${ty + 30} ${tx + 48},${ty + 30} ${tx + 37},${ty + 38} Z`} fill={C.black} />
              <circle cx={tx + 49} cy={ty + 45} r={2.5} fill={C.black} /><circle cx={tx + 63} cy={ty + 45} r={2.5} fill={C.black} />
              <path d={`M${tx + 50},${ty + 53} Q${tx + 56},${ty + 58} ${tx + 62},${ty + 53}`} fill="none" stroke={C.black} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          </g>
        );
      })}
      {/* raised hand in tile 4 */}
      <Ink t={t} at={at + 1.45} w={4} fill={C.white} d="M770,250 V222 Q770,214 777,214 Q784,214 784,222 V246 Z" />
      {/* LIVE tag + call controls */}
      <g opacity={pop(at + 0.5)}>
        <rect x={52} y={98} width={104} height={36} rx={18} fill={C.orange} stroke={C.black} strokeWidth={3} />
        <circle cx={74} cy={116} r={7} fill={C.white} />
        <text x={88} y={126} fontFamily="Lato, sans-serif" fontWeight={900} fontSize={26} fill={C.white}>LIVE</text>
      </g>
      <Ink t={t} at={at + 1.2} fill={C.white} w={4} d={`${circ(330, 432, 15)} ${circ(410, 432, 15)}`} />
      <Ink t={t} at={at + 1.3} fill={C.orange} w={4} d="M462,420 H508 Q518,432 508,444 H462 Q452,432 462,420 Z" />
    </G>
  );
};

// Locked door (Ads / 1 on 1, Nov 2026; local ~220 x 320): frame, door panel, knob, yellow padlock with shackle, chain X.
export const Door: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.white} w={6} d="M10,320 V14 H210 V320" />
    <Ink t={t} at={at + 0.25} fill={C.orange} w={5} d="M30,316 V34 H190 V316 Z" />
    <Ink t={t} at={at + 0.4} w={4} d="M52,60 H168 V150 H52 Z M52,180 H168 V290 H52 Z" />
    <Ink t={t} at={at + 0.5} w={5} d="M30,150 L190,250 M30,250 L190,150" />
    <Ink t={t} at={at + 0.65} w={6} d="M86,196 V170 C86,140 134,140 134,170 V196" />
    <Ink t={t} at={at + 0.7} fill={C.yellow} w={5} d="M70,196 H150 V262 H70 Z" />
    <Ink t={t} at={at + 0.85} fill={C.black} w={3} d="M104,218 C104,210 116,210 116,218 C116,224 112,226 112,232 V244 H108 V232 C108,226 104,224 104,218 Z" />
  </G>
);
