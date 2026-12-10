// 18startup hand-drawn illustration library (style: assets/brand/motion graphics initial 20.png).
// Every asset is built from separate SVG parts so each part draws on / fills / moves independently.
// Colours: brand palette only.
import React from 'react';
import {Easing} from 'remotion';

export const C = {orange: '#F37335', yellow: '#FFF392', white: '#FFFFFF', black: '#171717', grey: '#494949'} as const;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);

// One marker stroke: outline draws on over `dur`, then the fill (if any) drops in.
export const Ink: React.FC<{d: string; t: number; at: number; dur?: number; fill?: string; w?: number; color?: string; cap?: 'round' | 'butt'}> = ({d, t, at, dur = 0.35, fill, w = 5, color = C.black, cap = 'round'}) => {
  if (t < at) return null;
  const p = EASE(clamp01((t - at) / dur));
  const f = OUT(clamp01((t - at - dur * 0.8) / 0.25));
  return (
    <g>
      {fill && <path d={d} fill={fill} fillOpacity={f} stroke="none" />}
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap={cap} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#wb-sketch)" />
    </g>
  );
};

// Pop-in for small solid bits (dots, marks): 3-frame overshoot like the accent bursts.
const pop = (t: number, at: number) => {
  const f = (t - at) * 24;
  return f < 0 ? 0 : f < 3 ? (f / 3) * 1.15 : f < 6 ? 1.15 - ((f - 3) / 3) * 0.15 : 1;
};

type Base = {x: number; y: number; s?: number; at: number; t: number};
const G: React.FC<{x: number; y: number; s?: number; children: React.ReactNode}> = ({x, y, s = 1, children}) => <g transform={`translate(${x},${y}) scale(${s})`}>{children}</g>;

// ---------- Character (local box 260 x 300) ----------
// shirt: 'orange' founder/co-founder, 'yellow' customer, 'blazer' investor. hair: curly | long | white. pose: talk | confused | idle
export type PersonProps = Base & {shirt?: 'orange' | 'yellow' | 'blazer'; hair?: 'curly' | 'long' | 'white'; glasses?: boolean; pose?: 'talk' | 'confused' | 'idle'; flip?: boolean};
export const Person: React.FC<PersonProps> = ({x, y, s = 1, at, t, shirt = 'orange', hair = 'curly', glasses, pose = 'idle', flip}) => {
  const shirtFill = shirt === 'yellow' ? C.yellow : C.orange;
  const a = (k: number) => at + k;
  // idle life: blink every ~3.2 s, mouth moves while "talking", arm sways
  const life = t - at - 1;
  const blink = life > 0 && (life % 3.2) < 0.12 ? 0.15 : 1;
  const talk = pose === 'talk' && life > 0 ? 0.5 + 0.5 * Math.sin(life * 11) : 0;
  const sway = life > 0 ? Math.sin(life * 2.2) * 4 : 0;
  const body = 'M28,300 C32,236 70,206 130,206 C190,206 228,236 232,300 Z';
  const head = 'M130,62 C168,62 190,92 190,132 C190,176 164,198 130,198 C96,198 70,176 70,132 C70,92 92,62 130,62 Z';
  return (
    <G x={x} y={y} s={s}>
      <g transform={flip ? 'translate(260,0) scale(-1,1)' : undefined}>
        {/* body */}
        <Ink d={body} t={t} at={a(0)} dur={0.4} fill={shirtFill} />
        {shirt === 'blazer' && <Ink d="M112,208 L130,262 L148,208 M130,262 L130,300" t={t} at={a(0.3)} w={4} />}
        {shirt === 'blazer' && <Ink d="M118,208 L130,232 L142,208 Z" t={t} at={a(0.35)} fill={C.white} w={4} />}
        <Ink d="M104,210 Q130,232 156,210" t={t} at={a(0.3)} w={4.5} />
        {/* head */}
        <Ink d={head} t={t} at={a(0.2)} dur={0.4} fill={C.white} />
        <Ink d="M72,128 C60,124 58,148 74,150" t={t} at={a(0.4)} w={4} fill={C.white} />
        <Ink d="M188,128 C200,124 202,148 186,150" t={t} at={a(0.4)} w={4} fill={C.white} />
        {/* hair */}
        {hair === 'curly' && <Ink t={t} at={a(0.45)} dur={0.45} fill={C.black}
          d="M70,124 C58,96 70,64 96,58 C100,44 122,40 132,50 C146,38 172,46 174,60 C196,64 204,92 192,122 C186,104 176,96 166,100 C162,86 146,82 138,92 C128,80 110,84 106,96 C94,90 80,100 78,114 Z" />}
        {hair === 'long' && <>
          <Ink t={t} at={a(0.45)} dur={0.45} fill={C.black} d="M72,126 C60,66 100,46 132,48 C176,46 202,76 190,126 C182,102 162,88 130,90 C100,88 82,100 72,126 Z" />
          <Ink t={t} at={a(0.55)} dur={0.35} fill={C.black} d="M184,96 C230,104 240,172 206,206 C214,164 206,128 186,112 Z" />
        </>}
        {hair === 'white' && <>
          <Ink t={t} at={a(0.45)} fill={C.white} d="M70,136 C58,100 76,78 100,82 C102,96 92,112 86,138 Z" />
          <Ink t={t} at={a(0.5)} fill={C.white} d="M190,136 C202,100 184,78 160,82 C158,96 168,112 174,138 Z" />
          <Ink t={t} at={a(0.55)} w={4} d="M104,74 C118,64 142,64 156,74" />
        </>}
        {/* face */}
        <g transform={`translate(0,${(1 - blink) * 132}) scale(1,${blink})`}>
          {t >= a(0.7) && <circle cx={108} cy={132} r={5.5 * pop(t, a(0.7))} fill={C.black} />}
          {t >= a(0.72) && <circle cx={152} cy={132} r={5.5 * pop(t, a(0.72))} fill={C.black} />}
        </g>
        {glasses && <Ink t={t} at={a(0.75)} w={4} d="M88,120 h38 v26 h-38 Z M134,120 h38 v26 h-38 Z M126,128 h8" />}
        {pose === 'confused'
          ? <Ink t={t} at={a(0.75)} w={4.5} d="M94,112 Q106,104 120,114 M140,108 Q154,104 166,112" />
          : <Ink t={t} at={a(0.75)} w={4.5} d="M96,114 Q108,106 120,112 M140,112 Q152,106 164,114" />}
        <Ink t={t} at={a(0.8)} w={4} d="M131,138 Q126,152 134,154" />
        {pose === 'confused' && <Ink t={t} at={a(0.85)} w={4.5} d="M114,170 Q122,163 130,170 T146,170" />}
        {pose !== 'confused' && (talk > 0
          ? <path d={`M112,162 Q131,${172 + talk * 12} 150,162 Q131,${166 + talk * 4} 112,162 Z`} fill={C.black} />
          : <Ink t={t} at={a(0.85)} w={4.5} d="M112,162 Q131,180 150,162" />)}
        {/* arms */}
        {pose === 'talk' && <g transform={`rotate(${sway} 212 248)`}>
          <Ink t={t} at={a(0.9)} w={5} d="M208,250 C236,236 252,212 258,186" />
          <Ink t={t} at={a(1.0)} w={4.5} fill={C.white} d="M246,188 C242,160 252,150 260,152 C262,140 274,142 274,152 C284,150 288,162 280,172 C282,186 270,196 258,194 Z" />
        </g>}
        {pose === 'confused' && <>
          <Ink t={t} at={a(0.9)} w={5} d="M64,262 C38,226 44,176 70,150" />
          <Ink t={t} at={a(1.0)} w={4.5} fill={C.white} d="M58,150 C54,132 70,122 84,128 C96,132 96,150 84,158 C74,164 62,160 58,150 Z" />
        </>}
      </g>
    </G>
  );
};

// ---------- Objects ----------
export const Laptop: React.FC<Base & {screen?: 'ai' | 'lines'}> = ({x, y, s = 1, at, t, screen = 'ai'}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.white} d="M34,12 H186 Q194,12 194,20 V116 H26 V20 Q26,12 34,12 Z" />
    <Ink t={t} at={at + 0.25} fill={C.yellow} d="M8,118 H212 L198,140 H22 Z" />
    {screen === 'ai' && <>
      <Ink t={t} at={at + 0.45} fill={C.orange} w={4} d="M88,32 L96,54 L118,62 L96,70 L88,92 L80,70 L58,62 L80,54 Z" />
      <Ink t={t} at={at + 0.6} w={4} d="M132,48 H170 M132,62 H162 M132,76 H170" />
    </>}
    {screen === 'lines' && <Ink t={t} at={at + 0.45} w={4} d="M50,40 H170 M50,60 H150 M50,80 H160" />}
  </G>
);

export const Phone: React.FC<Base & {blank?: boolean}> = ({x, y, s = 1, at, t, blank}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.white} d="M18,4 H82 Q96,4 96,18 V152 Q96,166 82,166 H18 Q4,166 4,152 V18 Q4,4 18,4 Z" />
    <Ink t={t} at={at + 0.25} w={4} d="M36,18 H64" />
    {!blank && <Ink t={t} at={at + 0.35} fill={C.orange} w={4} d="M50,56 C70,56 76,72 76,84 C76,100 64,110 50,110 C34,110 24,98 24,84 C24,68 34,56 50,56 Z" />}
    {!blank && <Ink t={t} at={at + 0.6} w={5} color={C.white} d="M38,84 L47,94 L64,74" />}
    <Ink t={t} at={at + 0.7} w={4} d="M28,130 H72 M28,144 H60" />
  </G>
);

export const HeartBubble: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.white} d="M60,6 C96,6 116,26 116,50 C116,76 94,94 62,94 C52,94 44,92 36,90 L14,104 L22,82 C10,74 4,62 4,50 C4,24 26,6 60,6 Z" />
    <Ink t={t} at={at + 0.3} fill={C.orange} w={4} d="M60,74 C40,60 34,50 38,40 C42,30 56,30 60,42 C64,30 78,30 82,40 C86,50 80,60 60,74 Z" />
  </G>
);

export const SpeechDots: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const k = pop(t, at);
  if (t < at) return null;
  return (
    <G x={x} y={y} s={s * k}>
      <path d="M10,10 H130 Q146,10 146,26 V62 Q146,78 130,78 H58 L34,98 L38,78 H26 Q10,78 10,62 V26 Q10,10 26,10 Z" fill={C.white} stroke={C.black} strokeWidth={5} strokeLinejoin="round" filter="url(#wb-sketch)" />
      {[50, 78, 106].map((cx, i) => <circle key={i} cx={cx} cy={44} r={7 * pop(t, at + 0.12 + i * 0.1)} fill={i === 1 ? C.orange : C.black} />)}
    </G>
  );
};

export const ThoughtScribble: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} fill={C.white} dur={0.45} d="M40,60 C30,30 70,14 90,30 C104,6 150,10 154,40 C182,40 190,78 166,92 C170,118 136,128 120,112 C104,132 64,128 62,104 C30,108 18,74 40,60 Z" />
    <Ink t={t} at={at + 0.4} dur={0.7} w={4} d="M70,74 C80,46 120,44 126,66 C132,90 92,98 88,76 C84,56 116,58 112,76 C108,92 76,86 84,66 C96,48 140,56 136,84" />
    <Ink t={t} at={at + 0.35} fill={C.white} w={4} d="M44,140 C36,140 36,128 44,128 C52,128 52,140 44,140 Z" />
    <Ink t={t} at={at + 0.4} fill={C.white} w={4} d="M24,168 C20,168 20,160 24,160 C28,160 28,168 24,168 Z" />
  </G>
);

export const QMark: React.FC<Base & {font: string; size?: number; rot?: number}> = ({x, y, s = 1, at, t, font, size = 90, rot = 0}) => {
  const k = pop(t, at);
  if (t < at) return null;
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k * s})`}><text x={0} y={0} fontFamily={font} fontSize={size} fill={C.orange} textAnchor="middle">?</text></g>;
};

export const Flag: React.FC<Base & {label?: string}> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} w={6} d="M0,0 V-130" />
    <Ink t={t} at={at + 0.2} fill={C.orange} d="M2,-128 L74,-104 L2,-80 Z" />
    <Ink t={t} at={at + 0.1} w={5} d="M-18,2 Q0,-8 18,2" />
  </G>
);

export const Road: React.FC<{d: string; at: number; t: number; dur?: number}> = ({d, at, t, dur = 1.4}) => {
  if (t < at) return null;
  const p = EASE(clamp01((t - at) / dur));
  const common = {fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - p, d};
  return (
    <g filter="url(#wb-sketch)">
      <path {...common} stroke={C.black} strokeWidth={86} />
      <path {...common} stroke={C.yellow} strokeWidth={74} />
      <path d={d} fill="none" stroke={C.grey} strokeWidth={5} strokeDasharray="22 26" strokeLinecap="round" opacity={clamp01((t - at - dur * 0.6) / 0.4)} />
    </g>
  );
};

export const Rocket: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const lift = t > at + 0.9 ? Math.sin((t - at) * 3) * 4 : 0;
  return (
    <G x={x} y={y + lift} s={s}>
      <g transform="rotate(40 60 80)">
        <Ink t={t} at={at} fill={C.white} d="M60,0 C88,26 96,70 90,120 H30 C24,70 32,26 60,0 Z" />
        <Ink t={t} at={at + 0.2} fill={C.orange} d="M60,0 C74,12 82,26 86,40 H34 C38,26 46,12 60,0 Z" />
        <Ink t={t} at={at + 0.3} fill={C.white} w={4} d="M60,52 C70,52 74,60 74,66 C74,74 68,80 60,80 C52,80 46,74 46,66 C46,58 52,52 60,52 Z" />
        <Ink t={t} at={at + 0.35} fill={C.orange} d="M30,92 L8,124 L30,118 Z M90,92 L112,124 L90,118 Z" />
        <Ink t={t} at={at + 0.5} fill={C.yellow} d="M38,122 C40,146 50,160 60,170 C70,160 80,146 82,122 Z" />
      </g>
    </G>
  );
};

// ---------- Added for "How to build a startup" (day timeline + jogging example) ----------
// Alarm clock (local ~160 x 170): body, two orange bells, hands, legs; rings (shakes) for a moment after drawing.
export const AlarmClock: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const ring = t > at + 0.7 && t < at + 1.6 ? Math.sin((t - at) * 60) * 4 : 0;
  return (
    <G x={x} y={y} s={s}>
      <g transform={`rotate(${ring} 80 95)`}>
        <Ink t={t} at={at + 0.1} fill={C.orange} d="M22,52 C14,30 34,14 52,24 Z" />
        <Ink t={t} at={at + 0.15} fill={C.orange} d="M138,52 C146,30 126,14 108,24 Z" />
        <Ink t={t} at={at} dur={0.4} fill={C.white} d="M80,34 C116,34 142,60 142,96 C142,132 116,158 80,158 C44,158 18,132 18,96 C18,60 44,34 80,34 Z" />
        <Ink t={t} at={at + 0.4} w={6} d="M80,96 V64 M80,96 L102,108" />
        <Ink t={t} at={at + 0.45} w={4} d="M80,44 V52 M80,140 V148 M28,96 H36 M124,96 H132" />
        <Ink t={t} at={at + 0.3} w={5} d="M42,150 L30,166 M118,150 L130,166" />
      </g>
    </G>
  );
};

// Cab (local ~230 x 140): yellow body, orange roof sign, two windows, wheels.
export const Cab: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at + 0.1} fill={C.orange} w={4} d="M92,14 H136 V30 H92 Z" />
    <Ink t={t} at={at} dur={0.45} fill={C.yellow} d="M20,110 V78 Q20,70 30,68 L62,62 L84,32 H146 L172,62 L204,68 Q214,70 214,80 V110 Z" />
    <Ink t={t} at={at + 0.3} fill={C.white} w={4} d="M74,62 L90,40 H112 V62 Z M124,62 V40 H142 L158,62 Z" />
    <Ink t={t} at={at + 0.35} w={4} d="M22,88 H212" />
    <Ink t={t} at={at + 0.4} fill={C.black} d="M48,112 C48,98 76,98 76,112 C76,126 48,126 48,112 Z M158,112 C158,98 186,98 186,112 C186,126 158,126 158,112 Z" />
    <Ink t={t} at={at + 0.5} fill={C.white} w={3} d="M58,112 C58,108 66,108 66,112 C66,116 58,116 58,112 Z M168,112 C168,108 176,108 176,112 C176,116 168,116 168,112 Z" />
  </G>
);

// Office building (local ~160 x 210): tower, yellow window grid, orange door.
export const Office: React.FC<Base> = ({x, y, s = 1, at, t}) => {
  const wins: string[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const wx = 34 + c * 34, wy = 32 + r * 34;
    wins.push(`M${wx},${wy} H${wx + 22} V${wy + 20} H${wx} Z`);
  }
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.45} fill={C.white} d="M20,206 V16 Q20,10 26,10 H134 Q140,10 140,16 V206" />
      {wins.map((d, i) => <Ink key={i} t={t} at={at + 0.3 + i * 0.03} w={3.5} fill={C.yellow} d={d} />)}
      <Ink t={t} at={at + 0.7} fill={C.orange} d="M64,206 V172 H96 V206 Z" />
      <Ink t={t} at={at + 0.25} w={5} d="M4,206 H156" />
    </G>
  );
};

// Meeting (local ~230 x 160): three heads behind an orange table, speech dots above.
export const Meeting: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    {[50, 115, 180].map((cx, i) => (
      <g key={i}>
        <Ink t={t} at={at + i * 0.12} fill={i === 1 ? C.yellow : C.orange} d={`M${cx - 28},96 C${cx - 26},70 ${cx + 26},70 ${cx + 28},96 Z`} />
        <Ink t={t} at={at + 0.1 + i * 0.12} fill={C.white} d={`M${cx},26 C${cx + 20},26 ${cx + 22},44 ${cx + 22},50 C${cx + 22},64 ${cx + 12},72 ${cx},72 C${cx - 12},72 ${cx - 22},64 ${cx - 22},50 C${cx - 22},40 ${cx - 16},26 ${cx},26 Z`} />
        <Ink t={t} at={at + 0.25 + i * 0.12} fill={C.black} w={4} d={`M${cx - 22},46 C${cx - 24},26 ${cx + 22},20 ${cx + 22},44 C${cx + 10},36 ${cx - 8},34 ${cx - 22},46 Z`} />
      </g>
    ))}
    <Ink t={t} at={at + 0.45} dur={0.4} fill={C.orange} d="M8,96 H222 L210,118 H20 Z" />
    <Ink t={t} at={at + 0.6} w={5} d="M36,118 V152 M194,118 V152" />
  </G>
);

// House (local ~190 x 180): orange roof, white walls, yellow door, window.
export const House: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M30,84 V176 H160 V84" />
    <Ink t={t} at={at + 0.2} fill={C.orange} d="M10,90 L95,14 L180,90 Z" />
    <Ink t={t} at={at + 0.45} fill={C.yellow} d="M80,176 V128 H110 V176 Z" />
    <Ink t={t} at={at + 0.5} fill={C.white} w={4} d="M124,110 H148 V134 H124 Z M136,110 V134 M124,122 H148" />
    <Ink t={t} at={at + 0.3} w={5} d="M0,178 H190" />
  </G>
);

// Running shoe (local ~230 x 120): white upper, orange swoosh stripe, black sole, laces; optional pain marks.
export const Shoe: React.FC<Base & {pain?: number}> = ({x, y, s = 1, at, t, pain}) => {
  const throb = pain !== undefined && t > pain ? 1 + 0.08 * Math.sin((t - pain) * 9) : 1;
  return (
    <G x={x} y={y} s={s}>
      <Ink t={t} at={at} dur={0.45} fill={C.white} d="M18,88 C14,60 30,30 52,26 L76,24 C86,44 112,52 132,54 C170,58 206,66 214,88 Z" />
      <Ink t={t} at={at + 0.3} fill={C.black} d="M12,88 H220 Q224,104 208,106 H24 Q10,104 12,88 Z" />
      <Ink t={t} at={at + 0.45} w={7} color={C.orange} d="M52,78 C90,70 130,58 172,74" />
      <Ink t={t} at={at + 0.55} w={4} d="M84,38 L96,32 M96,46 L108,38 M108,52 L120,44" />
      {pain !== undefined && t > pain && (
        <g transform={`translate(60,0) scale(${throb}) translate(-60,0)`}>
          <Ink t={t} at={pain} w={6} color={C.orange} d="M30,10 L18,-14 M58,0 L58,-26 M86,10 L98,-14" />
        </g>
      )}
    </G>
  );
};

// Shop / stall (local ~260 x 250): orange-and-white striped awning, white wall, counter, stacked yellow order boxes.
export const Shop: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M24,80 V240 H236 V80" />
    {[0, 1, 2, 3, 4].map((k) => (
      <Ink key={k} t={t} at={at + 0.15 + k * 0.05} w={4.5} fill={k % 2 === 0 ? C.orange : C.white}
        d={`M${10 + k * 48},30 H${58 + k * 48} V78 Q${34 + k * 48},98 ${10 + k * 48},78 Z`} />
    ))}
    <Ink t={t} at={at + 0.1} w={5} d="M6,30 H254" />
    <Ink t={t} at={at + 0.45} fill={C.white} w={4.5} d="M24,170 H236 V188 H24 Z" />
    <Ink t={t} at={at + 0.55} fill={C.yellow} w={4} d="M60,170 V130 H110 V170 Z M118,170 V140 H160 V170 Z M80,130 V100 H124 V130 Z" />
    <Ink t={t} at={at + 0.65} w={3.5} d="M85,130 V150 M139,140 V156 M102,100 V116" />
    <Ink t={t} at={at + 0.3} w={5} d="M0,242 H260" />
  </G>
);

// Notebook (local ~460 x 560): page, spiral rings, ruled grey lines, orange pencil.
export const Notebook: React.FC<Base & {pencil?: boolean}> = ({x, y, s = 1, at, t, pencil = true}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.white} d="M30,30 H420 Q440,30 440,50 V530 Q440,550 420,550 H30 Q10,550 10,530 V50 Q10,30 30,30 Z" />
    {[0, 1, 2, 3, 4, 5, 6].map((k) => (
      <Ink key={k} t={t} at={at + 0.25 + k * 0.03} w={4} fill={C.white} d={`M${60 + k * 55},14 C${70 + k * 55},14 ${74 + k * 55},44 ${60 + k * 55},46 C${48 + k * 55},44 ${50 + k * 55},14 ${60 + k * 55},14 Z`} />
    ))}
    <Ink t={t} at={at + 0.4} w={3} color={C.grey} d="M40,140 H410 M40,220 H410 M40,300 H410 M40,380 H410 M40,460 H410" />
    <Ink t={t} at={at + 0.4} w={3.5} color={C.orange} d="M90,70 V530" />
    {pencil && <>
      <Ink t={t} at={at + 0.6} fill={C.orange} d="M470,330 L500,350 L410,500 L380,480 Z" />
      <Ink t={t} at={at + 0.75} fill={C.yellow} w={4} d="M380,480 L410,500 L376,520 Z" />
    </>}
  </G>
);

// Hand-drawn orange tick / cross (local ~90 x 90).
export const Tick: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}><Ink t={t} at={at} dur={0.3} w={10} color={C.orange} d="M8,48 L34,76 L84,12" /></G>
);
export const Cross: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}><Ink t={t} at={at} dur={0.25} w={10} color={C.orange} d="M10,10 L80,80" /><Ink t={t} at={at + 0.2} dur={0.25} w={10} color={C.orange} d="M80,10 L10,80" /></G>
);

// Light bulb (local ~140 x 200): yellow glass, grey base, filament, glow ticks that burst after drawing.
export const Bulb: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.45} fill={C.yellow} d="M70,20 C110,20 132,48 132,80 C132,108 112,122 104,146 H36 C28,122 8,108 8,80 C8,48 30,20 70,20 Z" />
    <Ink t={t} at={at + 0.35} w={4} d="M54,146 V110 C54,96 86,96 86,110 V146 M58,104 Q70,90 82,104" />
    <Ink t={t} at={at + 0.4} fill={C.white} w={4.5} d="M38,148 H102 V166 H38 Z M44,168 H96 V184 H44 Z" />
    <Ink t={t} at={at + 0.5} fill={C.black} w={4} d="M58,186 H82 L76,198 H64 Z" />
    <Ink t={t} at={at + 0.7} w={6} color={C.orange} d="M70,-4 V-26 M10,22 L-6,6 M130,22 L146,6 M-10,80 H-32 M150,80 H172" />
  </G>
);

// TV (local ~240 x 220): set, yellow screen with a tiny pitch scene (presenter + table), antenna, stand.
export const TV: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} w={5} d="M90,40 L66,6 M150,40 L176,6" />
    <Ink t={t} at={at + 0.1} dur={0.4} fill={C.white} d="M14,40 H226 Q236,40 236,50 V176 Q236,186 226,186 H14 Q4,186 4,176 V50 Q4,40 14,40 Z" />
    <Ink t={t} at={at + 0.35} fill={C.yellow} w={4} d="M24,58 H186 V168 H24 Z" />
    <Ink t={t} at={at + 0.5} fill={C.orange} w={3.5} d="M64,160 C64,132 100,132 100,160 Z M110,150 H172 V160 H110 Z" />
    <Ink t={t} at={at + 0.55} fill={C.white} w={3.5} d="M82,104 C94,104 96,114 96,118 C96,128 90,134 82,134 C74,134 68,128 68,118 C68,112 72,104 82,104 Z" />
    <Ink t={t} at={at + 0.45} fill={C.white} w={4} d="M204,74 C214,74 214,90 204,90 C194,90 194,74 204,74 Z M204,112 C214,112 214,128 204,128 C194,128 194,112 204,112 Z" />
    <Ink t={t} at={at + 0.3} w={5} d="M60,188 L46,212 M180,188 L194,212" />
  </G>
);

// Podium with mic (local ~200 x 170): orange front panel, mic on a stem. Place a Person just behind it.
export const Podium: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.orange} d="M20,40 H180 L166,170 H34 Z" />
    <Ink t={t} at={at + 0.2} fill={C.white} w={4.5} d="M10,26 H190 V44 H10 Z" />
    <Ink t={t} at={at + 0.35} w={4.5} d="M120,26 C124,8 132,-6 142,-14" />
    <Ink t={t} at={at + 0.45} fill={C.black} w={4} d="M138,-26 C150,-30 158,-20 152,-10 C146,-2 132,-6 134,-16 Z" />
    <Ink t={t} at={at + 0.5} w={4} color={C.white} d="M60,96 H140" />
  </G>
);

// Newspaper / article (local ~220 x 250): page, headline bar, photo box with a rising arrow, text lines.
export const Newspaper: React.FC<Base> = ({x, y, s = 1, at, t}) => (
  <G x={x} y={y} s={s}>
    <Ink t={t} at={at} dur={0.4} fill={C.white} d="M14,10 H206 V236 Q206,246 196,246 H24 Q14,246 14,236 Z" />
    <Ink t={t} at={at + 0.25} w={9} d="M34,40 H186" />
    <Ink t={t} at={at + 0.35} fill={C.yellow} w={4} d="M34,64 H118 V140 H34 Z" />
    <Ink t={t} at={at + 0.55} w={5} color={C.orange} d="M44,128 L66,104 L82,114 L108,80 M96,80 H108 V92" />
    <Ink t={t} at={at + 0.45} w={3.5} color={C.grey} d="M132,72 H186 M132,92 H186 M132,112 H176 M132,132 H186 M34,164 H186 M34,184 H186 M34,204 H160 M34,224 H180" />
  </G>
);
