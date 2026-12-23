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

// Caped masked hero, bust (Testimonials / Aditya, Dec 2026; local ~300 x 320): flared black cape, grey suit, plain
// yellow chest oval and belt, black cowl with two pointed ears, white eye slits and jaw, smile, orange energy ticks.
// Original drawing (no real logo). Draws in ~1.2 s.
export const Hero: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.black} w={5} d="M64,150 C34,220 14,288 2,320 H298 C286,288 266,220 236,150 Z" />
    <Ink t={t} at={at + 0.2} dur={0.4} fill={C.grey} w={5} d="M86,148 C100,136 200,136 214,148 L234,320 H66 Z" />
    <Ink t={t} at={at + 0.45} fill={C.yellow} w={4} d="M150,176 C172,176 186,186 186,196 C186,206 172,216 150,216 C128,216 114,206 114,196 C114,186 128,176 150,176 Z" />
    <Ink t={t} at={at + 0.5} fill={C.yellow} w={4} d="M78,262 H222 L226,286 H74 Z" />
    <Ink t={t} at={at + 0.3} dur={0.45} fill={C.black} w={5} d="M96,94 C96,62 106,48 112,42 L118,14 L130,44 C142,38 158,38 170,44 L182,14 L188,42 C194,48 204,62 204,94 C204,128 182,152 150,152 C118,152 96,128 96,94 Z" />
    <Ink t={t} at={at + 0.6} fill={C.white} w={4} d="M112,110 C112,140 130,154 150,154 C170,154 188,140 188,110 C174,120 126,120 112,110 Z" />
    <Ink t={t} at={at + 0.7} fill={C.white} w={3} d="M116,84 L144,92 L118,100 Z M184,84 L156,92 L182,100 Z" />
    <Ink t={t} at={at + 0.8} w={4.5} d="M134,132 C143,140 157,140 166,132" />
    <Ink t={t} at={at + 0.9} w={6} color={C.orange} d="M236,40 L258,24 M246,64 L272,60 M240,88 L264,98 M64,40 L42,24 M54,64 L28,60 M60,88 L36,98" />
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

// AI agent robot (Testimonials / Tushar, Dec 2026; local ~240 x 300): antenna with an orange bulb, rounded head with two
// dot eyes and a smile, yellow ear bolts, boxy body with an orange chest light and a little sparkle, mitten arms.
export const Robot: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const blink = Math.abs(((t - at) % 3.2) - 1.6) < 0.06; // blinks once every ~3 s
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} w={5} d="M120,46 V18" />
      <Ink t={t} at={at + 0.05} fill={C.orange} w={4.5} d="M120,2 C130,2 136,8 136,16 C136,24 130,30 120,30 C110,30 104,24 104,16 C104,8 110,2 120,2 Z" />
      <Ink t={t} at={at + 0.1} dur={0.4} fill={C.white} w={6} d="M58,52 C58,46 64,44 70,44 H170 C176,44 182,46 182,52 L184,128 C184,136 178,140 170,140 H70 C62,140 56,136 56,128 Z" />
      <Ink t={t} at={at + 0.3} fill={C.yellow} w={4.5} d="M56,74 H40 V112 H56 M184,74 H200 V112 H184" />
      {blink
        ? <Ink t={t} at={at + 0.4} w={6} d="M86,88 H104 M136,88 H154" />
        : <Ink t={t} at={at + 0.4} fill={C.black} w={4} d="M95,80 C101,80 104,84 104,89 C104,94 101,98 95,98 C89,98 86,94 86,89 C86,84 89,80 95,80 Z M145,80 C151,80 154,84 154,89 C154,94 151,98 145,98 C139,98 136,94 136,89 C136,84 139,80 145,80 Z" />}
      <Ink t={t} at={at + 0.5} w={5} d="M98,114 C110,124 130,124 142,114" />
      <Ink t={t} at={at + 0.5} w={5} d="M108,140 V156 M132,140 V156" />
      <Ink t={t} at={at + 0.55} dur={0.4} fill={C.white} w={6} d="M48,158 H192 C198,158 202,162 202,168 V284 C202,292 198,296 190,296 H50 C42,296 38,292 38,284 V168 C38,162 42,158 48,158 Z" />
      <Ink t={t} at={at + 0.8} fill={C.orange} w={4.5} d="M120,196 C136,196 146,206 146,222 C146,238 136,248 120,248 C104,248 94,238 94,222 C94,206 104,196 120,196 Z" />
      <Ink t={t} at={at + 0.9} w={3.5} d="M70,270 H92 M148,270 H170" />
      <Ink t={t} at={at + 0.75} fill={C.white} w={5} d="M38,176 C18,190 8,214 10,240 C20,250 32,248 36,238 C36,220 40,204 40,196 M202,176 C222,190 232,214 230,240 C220,250 208,248 204,238 C204,220 200,204 200,196" />
      <Ink t={t} at={at + 1.0} w={5} color={C.orange} d="M214,40 L232,26 M222,62 L244,60 M216,84 L236,94" />
    </G>
  );
};

// Memory store (Testimonials / Tushar, Dec 2026; local ~220 x 270): a database cylinder of three stacked discs (middle
// one yellow) with small data lines, and an orange tick badge on the top right = "it remembers".
export const Memory: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} w={6} d="M12,40 C12,16 198,16 198,40 V236 C198,262 12,262 12,236 Z" />
    <Ink t={t} at={at + 0.15} w={5} d="M12,40 C12,64 198,64 198,40" />
    <Ink t={t} at={at + 0.3} fill={C.yellow} w={5} d="M12,104 C12,128 198,128 198,104 V170 C198,194 12,194 12,170 Z" />
    <Ink t={t} at={at + 0.5} w={4} d="M44,92 H86 M44,152 H100 M44,214 H76" />
    <Ink t={t} at={at + 0.55} w={4} color={C.grey} d="M150,92 H166 M150,152 H166 M150,214 H166" />
    <Ink t={t} at={at + 0.7} fill={C.orange} w={4.5} d="M196,-14 C216,-14 230,0 230,20 C230,40 216,54 196,54 C176,54 162,40 162,20 C162,0 176,-14 196,-14 Z" />
    <Ink t={t} at={at + 0.85} w={6} color={C.white} d="M180,20 L192,32 L214,6" />
  </G>
);

// "Cute but strong" mascot (Testimonials / Tushar, Dec 2026; local ~300 x 300): an original round yellow chick with a
// feather tuft, big shiny dot eyes, small orange beak and feet, one wing flexing a bicep, orange energy ticks.
// Stands in for a named cartoon character the founder compares his startup to (never draw the real character).
export const Chick: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.yellow} w={6} d="M150,52 C222,52 262,108 262,170 C262,236 214,276 150,276 C86,276 38,236 38,170 C38,108 78,52 150,52 Z" />
    <Ink t={t} at={at + 0.2} w={5} d="M142,54 C132,30 140,14 152,8 M156,54 C160,34 172,24 186,22 M132,58 C118,44 104,42 94,46" />
    <Ink t={t} at={at + 0.35} fill={C.black} w={3} d="M112,132 C122,132 128,140 128,150 C128,160 122,168 112,168 C102,168 96,160 96,150 C96,140 102,132 112,132 Z M188,132 C198,132 204,140 204,150 C204,160 198,168 188,168 C178,168 172,160 172,150 C172,140 178,132 188,132 Z" />
    <Ink t={t} at={at + 0.45} fill={C.white} w={1} d="M106,140 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0 M182,140 a5,5 0 1,0 10,0 a5,5 0 1,0 -10,0" />
    <Ink t={t} at={at + 0.5} fill={C.orange} w={4.5} d="M136,180 L164,180 L150,200 Z" />
    <Ink t={t} at={at + 0.55} w={4.5} d="M128,214 C140,224 160,224 172,214" />
    <Ink t={t} at={at + 0.6} fill={C.yellow} w={5} d="M250,190 C276,186 290,170 288,146 C286,128 300,112 314,118 C328,124 326,146 312,150 C300,176 286,206 256,214" />
    <Ink t={t} at={at + 0.75} w={4} d="M290,150 C298,140 308,138 314,142" />
    <Ink t={t} at={at + 0.65} fill={C.yellow} w={5} d="M44,184 C24,192 16,212 24,228 C34,222 44,212 50,204" />
    <Ink t={t} at={at + 0.8} fill={C.orange} w={4.5} d="M112,274 V292 L96,300 M112,292 L128,300 M188,274 V292 L172,300 M188,292 L204,300" />
    <Ink t={t} at={at + 0.9} w={6} color={C.orange} d="M330,96 L350,80 M338,124 L364,122 M24,110 L6,94 M18,140 L-6,138" />
  </G>
);

// Score dial / fundability meter (Ads / Fundability Check #1, Dec 2026; local ~360 x 210): half-round dial with a white,
// yellow and orange band, tick marks, and a needle that swings from low up into the orange zone (eased, no overshoot).
// Draws in ~0.8 s, needle swings from at+0.8 to at+1.7.
export const Gauge: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const k = Math.max(0, Math.min(1, (t - at - 0.8) / 0.9));
  const a = ((172 - (1 - Math.pow(1 - k, 3)) * 140) * Math.PI) / 180;
  const nx = 180 + 128 * Math.cos(a), ny = 190 - 128 * Math.sin(a);
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.45} fill={C.white} w={6} d="M20,190 A160,160 0 0,1 340,190 L290,190 A110,110 0 0,0 70,190 Z" />
      <Ink t={t} at={at + 0.3} fill={C.yellow} w={4} d="M100,51.4 A160,160 0 0,1 260,51.4 L235,94.7 A110,110 0 0,0 125,94.7 Z" />
      <Ink t={t} at={at + 0.4} fill={C.orange} w={4} d="M260,51.4 A160,160 0 0,1 340,190 L290,190 A110,110 0 0,0 235,94.7 Z" />
      <Ink t={t} at={at + 0.5} w={5} d="M4,196 H356" />
      {t > at + 0.6 ? <Ink t={t} at={at + 0.6} dur={0.15} w={8} d={`M180,190 L${nx.toFixed(1)},${ny.toFixed(1)}`} /> : null}
      <Ink t={t} at={at + 0.6} fill={C.black} w={3} d="M168,190 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0" />
      <Ink t={t} at={at + 1.5} w={6} color={C.orange} d="M352,96 L374,80 M362,126 L388,124 M350,62 L362,40" />
    </G>
  );
};
