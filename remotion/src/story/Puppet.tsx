import React from 'react';

// Cut-out puppet characters, drawn in code (no AI, no images). A character is defined once (Look) and
// animated by pose keyframes (Key) plus procedural life: breathing, blinking, idle sway, walking, talking,
// laughing. Units: a standing character is 600 tall, origin at the feet (0,0), y up = negative.
// "r" limbs are the character's right = the viewer's LEFT (front view). Limb angles: 0 = hanging down,
// positive = swings outward (away from the body); elbow / knee angles add to that.

export type Look = {
  id: string; name?: string; gender: 'f' | 'm';
  skin: string;
  hair: {color: string; style: 'long-wavy' | 'curly' | 'short' | 'bun' | 'ponytail'};
  eyes?: string; // iris colour
  top: {kind: 'dress' | 'shirt' | 'tshirt' | 'kurta'; color: string; accent?: string; sleeves?: 'short' | 'rolled' | 'long'};
  jacket?: string; // open jacket colour (denim etc.)
  bottom?: string; // trousers / jeans colour (not for dress)
  shoes?: string;
  earrings?: 'hoop' | 'stud' | 'jhumka';
  necklace?: boolean; bindi?: boolean; stubble?: boolean; glasses?: boolean;
  height?: number; // 1 = 600 units
};

export type Pose = {
  lean: number; head: number; turn: number; // torso tilt (deg), head tilt (deg), face turn -1..1 (+ = to viewer's right)
  rS: number; rE: number; lS: number; lE: number; // shoulders and elbows
  rF: number; lF: number; // arm reaching toward the camera 0..1 (foreshortens the upper arm: hand to mouth, cup, heart)
  rH: number; rK: number; lH: number; lK: number; // hips and knees
  sit: number; // 0 stand .. 1 seated
  look: number; // eye direction -1..1 (x)
  lookY: number; // eye direction -1..1 (y, + = down)
};
export type Expr = 'neutral' | 'smile' | 'grin' | 'laugh' | 'shy' | 'sad' | 'surprised' | 'think' | 'sip' | 'happy-closed' | 'sleepy';
export type Key = {t: number; pose?: string; expr?: Expr; in?: number; hold?: {r?: string; l?: string}} & Partial<Pose>;
export type CharUse = {
  who: string; x: number; y: number; h: number; // feet position (fractions of the frame), height (fraction of frame height)
  view?: 'front' | 'back'; flip?: boolean; z?: number;
  keys?: Key[];
  walk?: {start: number; end: number; to: number; speed?: number}; // walks from x to `to` (fraction) between start and end
  talk?: [number, number][]; // talking intervals (s)
  enter?: number; // appear at (s)
};

const LINE = '#3A2318';
export const shade = (hex: string, k: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c: number) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  r = f(r); g = f(g); b = f(b);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (p: number) => { p = clamp(p); return p * p * (3 - 2 * p); };
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

// ---------- poses ----------
const BASE: Pose = {lean: 0, head: 0, turn: 0, rS: 6, rE: 0, lS: 6, lE: 0, rF: 0, lF: 0, rH: 3, rK: 0, lH: 3, lK: 0, sit: 0, look: 0, lookY: 0};
export const POSES: Record<string, Partial<Pose> & {hold?: {r?: string; l?: string}}> = {
  stand: {},
  'stand-relaxed': {rS: 9, lS: 4, lE: -8, head: 2},
  'hands-behind': {rS: -12, rE: 0, lS: -12, lE: 0},
  wave: {lS: 140, lE: 25},
  'hand-head': {lS: 150, lE: 95, head: -4},                 // hand pushing through hair
  'hand-chin': {rS: 8, rF: 1, rE: -160, head: 4},                 // thinking, hand at chin
  'hand-mouth': {rS: 8, rF: 1, rE: -164, head: -3},               // laughing behind the hand
  'hand-heart': {rS: 10, rF: 0.7, rE: -135, lS: 10, lF: 0.7, lE: -135},
  point: {lS: 80, lE: -10},
  gesture: {lS: 40, lE: -95},                                // explaining with an open hand
  'arms-crossed': {rS: 14, rF: 0.5, rE: -112, lS: 14, lF: 0.5, lE: -112},
  sit: {sit: 1, rS: 10, rE: -40, lS: 10, lE: -40},
  'sit-cup': {sit: 1, rS: 10, rF: 0.55, rE: -142, lS: 12, lF: 0.5, lE: -118, hold: {r: 'cup'}},
  'sit-sip': {sit: 1, rS: 8, rF: 1, rE: -166, lS: 12, lF: 0.8, lE: -140, head: -6, lookY: 0.6, hold: {r: 'cup'}},
  'sit-table': {sit: 1, rS: 22, rF: 0.25, rE: -92, lS: 22, lF: 0.25, lE: -92},   // forearms resting on a table
  'sit-hand-mouth': {sit: 1, rS: 8, rF: 1, rE: -164, lS: 22, lF: 0.25, lE: -92, head: -3},
  'sit-gesture': {sit: 1, rS: 22, rF: 0.25, rE: -92, lS: 30, lF: 0.6, lE: -120},
  'sit-back': {sit: 1, rS: 4, rE: 0, lS: 4, lE: 0},          // seated, seen from behind, arms down
};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const poseOf = (k: Key): Pose => {
  const p = {...BASE, ...(k.pose ? POSES[k.pose] || {} : {})} as Pose & {hold?: unknown};
  for (const f of Object.keys(BASE) as (keyof Pose)[]) if (typeof k[f] === 'number') p[f] = k[f] as number;
  return p;
};
const holdOf = (k: Key) => k.hold || (k.pose ? POSES[k.pose]?.hold : undefined) || {};

// Pose at time t: each key is REACHED at its time, easing in over `in` seconds (default 0.5).
const sample = (keys: Key[], t: number) => {
  if (!keys.length) return {pose: BASE, expr: 'smile' as Expr, hold: {} as {r?: string; l?: string}};
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= t) i++;
  const cur = keys[i], next = keys[i + 1];
  let pose = poseOf(cur);
  let hold = holdOf(cur);
  if (next) {
    const dur = next.in ?? 0.5;
    const p = smooth((t - (next.t - dur)) / dur);
    if (p > 0) {
      const b = poseOf(next);
      const out = {...pose};
      for (const f of Object.keys(BASE) as (keyof Pose)[]) out[f] = lerp(pose[f], b[f], p);
      pose = out;
      if (p > 0.5) hold = holdOf(next);
    }
  }
  const expr = (keys.slice(0, i + 1).reverse().find((k) => k.expr)?.expr) || 'smile';
  return {pose, expr, hold};
};

// ---------- small parts ----------
const Hand: React.FC<{skin: string; hold?: string; t: number; side: number}> = ({skin, hold, t, side}) => (
  <g>
    {hold === 'cup' && (
      <g transform={`translate(${side * 4},6)`}>
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${-8 + i * 8},-30 q${5 + Math.sin(t * 3 + i) * 4},-12 0,-24 q${-5},-12 0,-24`} fill="none" stroke="#FFFFFF"
            strokeWidth={2.2} strokeLinecap="round" opacity={0.35 + 0.2 * Math.sin(t * 2 + i)} transform={`translate(0,${-((t * 14 + i * 9) % 14)})`} />
        ))}
        <path d="M-17,-22 L17,-22 L14,14 Q0,20 -14,14 Z" fill="#F4E8D3" stroke={LINE} strokeWidth={2} />
        <path d={`M${side * 16},-14 q${side * 13},2 ${side * 11},14 q${side * -2},6 ${side * -12},4`} fill="none" stroke={LINE} strokeWidth={2.5} />
        <ellipse cx={0} cy={-22} rx={17} ry={4} fill="#6B3E22" stroke={LINE} strokeWidth={1.5} />
      </g>
    )}
    <path d="M-11,-4 C-14,8 -10,20 0,21 C10,21 14,10 12,-4 Z" fill={skin} stroke={LINE} strokeWidth={2} />
    <path d={`M${side * 10},0 q${side * 7},5 ${side * 4},12`} fill="none" stroke={LINE} strokeWidth={1.6} />
  </g>
);

const Eye: React.FC<{cx: number; cy: number; iris: string; open: number; mode: string; side: number; look: number; lookY: number; female: boolean}> =
  ({cx, cy, iris, open, mode, side, look, lookY, female}) => {
    if (mode === 'happy' || open < 0.12) {
      // closed: happy arcs (^ ^) or a soft closed lid
      return mode === 'happy'
        ? <path d={`M${cx - 11},${cy + 3} Q${cx},${cy - 10} ${cx + 11},${cy + 3}`} fill="none" stroke={LINE} strokeWidth={3.4} strokeLinecap="round" />
        : <path d={`M${cx - 11},${cy} Q${cx},${cy + 6} ${cx + 11},${cy}`} fill="none" stroke={LINE} strokeWidth={3} strokeLinecap="round" />;
    }
    const ix = cx + look * 3.5, iy = cy + 1.5 + lookY * 2.5;
    const ry = 13 * open;
    return (
      <g>
        <clipPath id={`ec${cx}${cy}`}><ellipse cx={cx} cy={cy + 1} rx={11.5} ry={ry} /></clipPath>
        <ellipse cx={cx} cy={cy + 1} rx={11.5} ry={ry} fill="#FFFDF8" />
        <g clipPath={`url(#ec${cx}${cy})`}>
          <ellipse cx={ix} cy={iy} rx={8.2} ry={10.5} fill={iris} />
          <ellipse cx={ix} cy={iy + 3} rx={6} ry={5} fill={shade(iris, 0.25)} opacity={0.6} />
          <ellipse cx={ix} cy={iy} rx={4.2} ry={5.4} fill="#1C0F08" />
          <circle cx={ix - 3} cy={iy - 4} r={3} fill="#FFFFFF" />
          <circle cx={ix + 3} cy={iy + 4} r={1.3} fill="#FFFFFF" opacity={0.9} />
          <rect x={cx - 13} y={cy - 14} width={26} height={5} fill={LINE} opacity={0.18} />
        </g>
        {/* upper lash line, thicker and winged for women */}
        <path d={`M${cx - 12.5},${cy + 1 - ry * 0.35} Q${cx - 2},${cy + 1 - ry * 1.15} ${cx + 12.5},${cy - ry * 0.45}` + (female ? ` l${side * 0 + 4},-4` : '')}
          fill="none" stroke={LINE} strokeWidth={female ? 3.6 : 3} strokeLinecap="round" />
        <path d={`M${cx - 8},${cy + 1 + ry * 0.95} Q${cx},${cy + 2 + ry * 1.05} ${cx + 8},${cy + 1 + ry * 0.95}`} fill="none" stroke={LINE} strokeWidth={1.1} opacity={0.5} />
      </g>
    );
  };

// ---------- the face ----------
const Face: React.FC<{c: Look; pose: Pose; expr: Expr; t: number; talking: boolean; uid: string}> = ({c, pose, expr, t, talking, uid}) => {
  const f = c.gender === 'f';
  const tx = pose.turn * 9; // features shift with the turn
  // blink every ~3.7 s (per character offset), quick
  const ph = (t + (hash(uid) % 37) / 10) % 3.7;
  const blink = ph < 0.13 ? Math.abs(ph - 0.065) / 0.065 : 1;
  const closedHappy = expr === 'laugh' || expr === 'happy-closed';
  const eyesClosed = expr === 'sip' || expr === 'sleepy';
  const open = eyesClosed ? 0 : expr === 'surprised' ? 1.12 : expr === 'shy' ? 0.78 : blink;
  const iris = c.eyes || '#6A3B1F';
  const browLift = expr === 'surprised' ? -6 : expr === 'sad' ? -2 : expr === 'think' ? -3 : 0;
  const browTilt = expr === 'sad' ? 5 : expr === 'think' ? -3 : 0;
  // mouth
  const talkOpen = talking ? Math.abs(Math.sin(t * 10.5)) * 0.8 + Math.abs(Math.sin(t * 6.3)) * 0.2 : 0;
  let mouth: React.ReactNode;
  const mx = tx * 0.8, my = -22;
  if (expr === 'laugh' || expr === 'grin' || talkOpen > 0.15) {
    const o = expr === 'laugh' ? 11 + Math.abs(Math.sin(t * 13)) * 3 : expr === 'grin' ? 7 : 3 + talkOpen * 8;
    const w = expr === 'laugh' ? 13 : expr === 'grin' ? 12 : 8;
    mouth = (
      <g>
        <path d={`M${mx - w},${my - 2} Q${mx},${my + 2} ${mx + w},${my - 2} Q${mx + w * 0.7},${my + o + 2} ${mx},${my + o + 3} Q${mx - w * 0.7},${my + o + 2} ${mx - w},${my - 2} Z`}
          fill="#5A1E1E" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
        {(expr === 'laugh' || expr === 'grin') && <path d={`M${mx - w + 2},${my - 1} Q${mx},${my + 2.5} ${mx + w - 2},${my - 1} L${mx + w - 3},${my + 2} Q${mx},${my + 4} ${mx - w + 3},${my + 2} Z`} fill="#FFFFFF" />}
        <ellipse cx={mx} cy={my + o} rx={w * 0.45} ry={Math.max(1, o * 0.3)} fill="#D9686A" />
      </g>
    );
  } else if (expr === 'surprised') {
    mouth = <ellipse cx={mx} cy={my + 1} rx={5} ry={6} fill="#5A1E1E" stroke={LINE} strokeWidth={2} />;
  } else if (expr === 'sad') {
    mouth = <path d={`M${mx - 7},${my + 3} Q${mx},${my - 3} ${mx + 7},${my + 3}`} fill="none" stroke={LINE} strokeWidth={2.4} strokeLinecap="round" />;
  } else if (expr === 'neutral' || expr === 'think' || expr === 'sip' || expr === 'sleepy') {
    mouth = <path d={`M${mx - 6},${my} Q${mx},${my + 1.5} ${mx + 6},${my}`} fill="none" stroke={LINE} strokeWidth={2.3} strokeLinecap="round" />;
  } else {
    const w = expr === 'shy' ? 6 : 9;
    mouth = <path d={`M${mx - w},${my - 2} Q${mx},${my + 6} ${mx + w},${my - 2}`} fill={expr === 'smile' ? '#B9504E' : 'none'} fillOpacity={0.25} stroke={LINE} strokeWidth={2.4} strokeLinecap="round" />;
  }
  const blush = expr === 'shy' || expr === 'laugh' ? 0.55 : expr === 'smile' || expr === 'grin' || expr === 'happy-closed' ? 0.3 : 0.15;
  return (
    <g>
      {/* blush */}
      <ellipse cx={-27 + tx} cy={-33} rx={11} ry={6} fill="#E8737A" opacity={blush} />
      <ellipse cx={27 + tx} cy={-33} rx={11} ry={6} fill="#E8737A" opacity={blush} />
      {/* brows */}
      {[-1, 1].map((s) => (
        <path key={s} d={`M${s * 30 + tx},${-77 + browLift + s * browTilt * 0} Q${s * 20 + tx},${-83 + browLift - browTilt * 0.5} ${s * 8 + tx},${-78 + browLift + browTilt}`}
          fill="none" stroke={shade(c.hair.color, -0.2)} strokeWidth={f ? 3 : 4.2} strokeLinecap="round" />
      ))}
      <Eye cx={-19 + tx} cy={-56} iris={iris} open={open} mode={closedHappy ? 'happy' : 'normal'} side={-1} look={pose.look} lookY={pose.lookY} female={f} />
      <Eye cx={19 + tx} cy={-56} iris={iris} open={open} mode={closedHappy ? 'happy' : 'normal'} side={1} look={pose.look} lookY={pose.lookY} female={f} />
      {c.glasses && <g fill="none" stroke={LINE} strokeWidth={2.4}><circle cx={-19 + tx} cy={-55} r={16} /><circle cx={19 + tx} cy={-55} r={16} /><path d={`M${-3 + tx},-57 h6`} /></g>}
      {/* nose */}
      <path d={`M${tx * 1.3 + 1},-44 q${3 + pose.turn * 2},6 ${-1},9`} fill="none" stroke={shade(c.skin, -0.35)} strokeWidth={2} strokeLinecap="round" />
      {c.bindi && <circle cx={tx} cy={-86} r={3.2} fill="#B3202A" />}
      {mouth}
      {c.stubble && (
        <g fill={shade(c.hair.color, 0.1)} opacity={0.38}>
          {Array.from({length: 46}).map((_, i) => {
            const a = (i / 46) * Math.PI;
            const r = 30 + ((i * 7) % 5);
            return <circle key={i} cx={Math.cos(a) * r * 1.05 + tx * 0.6} cy={-30 + Math.sin(a) * r * 0.9} r={1.1} />;
          })}
        </g>
      )}
    </g>
  );
};

// ---------- hair ----------
const HairBack: React.FC<{c: Look; t: number; view: string}> = ({c, t, view}) => {
  const col = c.hair.color, dark = shade(col, -0.3);
  const sway = Math.sin(t * 1.6) * 3;
  if (c.hair.style === 'long-wavy') {
    const len = view === 'back' ? 330 : 300;
    return (
      <g>
        <path d={`M-58,-80 C-70,-150 -30,-176 0,-176 C30,-176 70,-150 58,-80
          C70,${-20} ${76 + sway},${60} ${66 + sway},${len - 150} C${72 + sway},${len - 110} ${58 + sway},${len - 80} ${40 + sway},${len - 70}
          C20,${len - 60} -20,${len - 60} ${-40 + sway},${len - 70} C${-60 + sway},${len - 80} ${-72 + sway},${len - 110} ${-66 + sway},${len - 150}
          C${-76 + sway},60 -70,-20 -58,-80 Z`} fill={col} stroke={dark} strokeWidth={2.5} />
        {[-40, -14, 14, 40].map((x, i) => (
          <path key={i} d={`M${x * 0.8},-120 C${x * 1.2},-40 ${x * 0.9 + sway},40 ${x * 1.1 + sway},${len - 100 + (i % 2) * 20}`} fill="none" stroke={dark} strokeWidth={2} opacity={0.55} />
        ))}
      </g>
    );
  }
  if (c.hair.style === 'ponytail') {
    return <path d={`M30,-150 C70,-150 ${80 + sway},-60 ${60 + sway},40 C${50 + sway},0 50,-90 20,-140 Z`} fill={col} stroke={dark} strokeWidth={2.5} />;
  }
  if (c.hair.style === 'bun') return <circle cx={0} cy={-178} r={30} fill={col} stroke={dark} strokeWidth={2.5} />;
  return null;
};

const curls = (n: number, rx: number, ry: number, cy: number, r0: number) =>
  Array.from({length: n}).map((_, i) => {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    return [Math.cos(a) * rx, cy + Math.sin(a) * ry, r0 + ((i * 5) % 3) * 2] as [number, number, number];
  });

const HairFront: React.FC<{c: Look; pose: Pose; view: string}> = ({c, pose, view}) => {
  const col = c.hair.color, dark = shade(col, -0.3), hi = shade(col, 0.18);
  const tx = pose.turn * 6;
  if (view === 'back') {
    if (c.hair.style === 'curly' || c.hair.style === 'short') {
      const cs = [...curls(11, 52, 62, -92, 17), ...curls(9, 40, 44, -100, 16), [-48, -70, 16], [48, -70, 16], [-44, -40, 15], [44, -40, 15], [-30, -20, 15], [30, -20, 15], [0, -14, 16]] as [number, number, number][];
      return (
        <g>
          <ellipse cx={0} cy={-68} rx={54} ry={70} fill={col} stroke={dark} strokeWidth={2.5} />
          {[-30, 0, 30].map((x, i) => [-100, -70, -40].map((y, k) => <path key={`c${i}${k}`} d={`M${x - 8 + (k % 2) * 6},${y} q8,-9 16,0`} fill="none" stroke={hi} strokeWidth={2} opacity={0.6} />))}
          {cs.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r + 2} fill={dark} />)}
          {cs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={col} />)}
        </g>
      );
    }
    return null; // long hair from behind is all HairBack
  }
  if (c.hair.style === 'curly' || c.hair.style === 'short') {
    const cs = c.hair.style === 'curly'
      ? [...curls(12, 56, 70, -88, 17), ...curls(9, 42, 52, -100, 16), [-50, -64, 13], [50, -64, 13], [-22 + tx, -112, 17], [6 + tx, -116, 18], [30 + tx, -110, 15]] as [number, number, number][]
      : [...curls(10, 52, 62, -90, 15), [-48, -66, 11], [48, -66, 11]] as [number, number, number][];
    return (
      <g>
        {cs.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r + 2.2} fill={dark} />)}
        {cs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={col} />)}
        {cs.filter((_, i) => i % 3 === 0).map(([x, y, r], i) => <path key={`h${i}`} d={`M${x - r * 0.5},${y - r * 0.2} q${r * 0.4},${-r * 0.5} ${r * 0.8},0`} fill="none" stroke={hi} strokeWidth={2} />)}
      </g>
    );
  }
  // long hair: side-swept fringe parted on the viewer's left, framing the face
  return (
    <g>
      <path d={`M-56,-60 C-62,-130 -30,-168 4,-168 C40,-168 64,-136 58,-70 C52,-100 40,-118 22,-126
        C${10 + tx},-104 ${-14 + tx},-92 -34,-90 C-44,-88 -52,-76 -56,-60 Z`} fill={col} stroke={dark} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M-54,-70 C-62,-30 -58,10 -66,40 C-56,22 -50,-10 -46,-40 Z`} fill={col} stroke={dark} strokeWidth={2} />
      <path d={`M56,-74 C62,-30 60,10 68,44 C58,24 52,-10 48,-44 Z`} fill={col} stroke={dark} strokeWidth={2} />
      <path d={`M-20,-150 C${0 + tx},-140 ${10 + tx},-120 ${4 + tx},-104`} fill="none" stroke={dark} strokeWidth={1.8} opacity={0.6} />
      <path d={`M10,-156 C34,-146 46,-126 48,-100`} fill="none" stroke={dark} strokeWidth={1.8} opacity={0.5} />
      <path d={`M-30,-150 C-14,-158 10,-160 26,-152`} fill="none" stroke={hi} strokeWidth={3} opacity={0.5} strokeLinecap="round" />
    </g>
  );
};

// ---------- the head ----------
const Head: React.FC<{c: Look; pose: Pose; expr: Expr; t: number; talking: boolean; uid: string; view: string}> = ({c, pose, expr, t, talking, uid, view}) => {
  const f = c.gender === 'f';
  const jaw = f
    ? 'M-46,-62 C-48,-104 -26,-126 0,-126 C26,-126 48,-104 46,-62 C44,-30 22,-4 0,0 C-22,-4 -44,-30 -46,-62 Z'
    : 'M-49,-64 C-50,-108 -27,-130 0,-130 C27,-130 50,-108 49,-64 C48,-34 30,-6 0,0 C-30,-6 -48,-34 -49,-64 Z';
  const earX = f ? 46 : 49;
  return (
    <g>
      {/* ears */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * earX + pose.turn * -3} cy={-58} rx={9} ry={14} fill={c.skin} stroke={LINE} strokeWidth={2} />
          {view !== 'back' && c.earrings === 'hoop' && <circle cx={s * earX + pose.turn * -3} cy={-38} r={7} fill="none" stroke="#D9A535" strokeWidth={2.6} />}
          {view !== 'back' && c.earrings === 'stud' && <circle cx={s * earX} cy={-47} r={3} fill="#E8C35A" />}
          {view !== 'back' && c.earrings === 'jhumka' && <path d={`M${s * earX - 7},-38 L${s * earX + 7},-38 L${s * earX + 4},-46 L${s * earX - 4},-46 Z`} fill="#D9A535" />}
        </g>
      ))}
      {view === 'back'
        ? <path d={jaw} fill={shade(c.skin, -0.08)} stroke={LINE} strokeWidth={2.2} />
        : <path d={jaw} fill={c.skin} stroke={LINE} strokeWidth={2.2} />}
      {view !== 'back' && <path d={f ? 'M-40,-40 C-30,-12 -12,-3 0,-1' : 'M-42,-44 C-34,-16 -14,-5 0,-2'} fill="none" stroke={shade(c.skin, -0.12)} strokeWidth={6} opacity={0.35} />}
      {view !== 'back' && <Face c={c} pose={pose} expr={expr} t={t} talking={talking} uid={uid} />}
      {view === 'back' && <HairBack c={c} t={t} view={view} />}
      <HairFront c={c} pose={pose} view={view} />
    </g>
  );
};

// ---------- limbs ----------
const Arm: React.FC<{c: Look; side: 1 | -1; s: number; e: number; f: number; hold?: string; t: number; view: string}> = ({c, side, s, e, f, hold, t, view}) => {
  // side -1 = viewer-left (character's right). Rotation sign mirrors so + is always outward.
  const sign = side === -1 ? 1 : -1;
  const sleeve = c.jacket || c.top.color;
  const jacketed = !!c.jacket;
  const longSleeve = jacketed || c.top.sleeves === 'long';
  const rolled = !jacketed && c.top.sleeves === 'rolled';
  const shortS = !jacketed && (c.top.sleeves === 'short' || c.top.kind === 'tshirt' || (c.top.kind === 'dress' && !c.top.sleeves));
  const U = 112 * (1 - 0.62 * clamp(f)), L = 102, W = c.gender === 'm' ? 30 : 25;
  const upperCol = shortS ? c.skin : sleeve;
  const lowerCol = longSleeve ? sleeve : c.skin;
  const cuff = shade(sleeve, -0.12);
  return (
    <g transform={`rotate(${s * sign})`}>
      <rect x={-W / 2} y={-8} width={W} height={U + 14} rx={W / 2} fill={upperCol} stroke={LINE} strokeWidth={2} />
      {shortS && <path d={`M${-W / 2 - 3},-10 L${W / 2 + 3},-10 L${W / 2 + 4},${Math.min(38, U)} Q0,${Math.min(44, U + 6)} ${-W / 2 - 4},${Math.min(38, U)} Z`} fill={c.top.color} stroke={LINE} strokeWidth={2} />}
      {rolled && <rect x={-W / 2 - 2} y={U - 16} width={W + 4} height={16} rx={6} fill={cuff} stroke={LINE} strokeWidth={2} />}
      <g transform={`translate(0,${U}) rotate(${e * sign})`}>
        <rect x={-W / 2 + 2} y={-6} width={W - 4} height={L + 8} rx={(W - 4) / 2} fill={lowerCol} stroke={LINE} strokeWidth={2} />
        {longSleeve && <rect x={-W / 2} y={L - 18} width={W} height={13} rx={5} fill={cuff} stroke={LINE} strokeWidth={2} />}
        <g transform={`translate(0,${L + 6})`}>
          {view === 'back' ? <Hand skin={c.skin} t={t} side={-side} /> : <Hand skin={c.skin} hold={hold} t={t} side={-side} />}
        </g>
      </g>
    </g>
  );
};

const Leg: React.FC<{c: Look; side: 1 | -1; h: number; k: number; sit: number; lift: number}> = ({c, side, h, k, sit, lift}) => {
  const sign = side === -1 ? 1 : -1;
  const T = 150 * (1 - 0.78 * sit), S = 146, W = c.gender === 'm' ? 36 : 30;
  const pants = c.top.kind === 'dress' ? c.skin : (c.bottom || '#4A5A78');
  const shin = c.top.kind === 'dress' ? c.skin : pants;
  const shoe = c.shoes || '#F4F1EA';
  const sandal = c.gender === 'm' && !c.shoes;
  return (
    <g transform={`translate(0,${-lift}) rotate(${h * sign})`}>
      <rect x={-W / 2} y={-6} width={W} height={T + 12} rx={W / 2.4} fill={pants} stroke={LINE} strokeWidth={2} />
      <g transform={`translate(0,${T}) rotate(${k * sign})`}>
        <rect x={-W / 2 + 2} y={-6} width={W - 4} height={S + 6} rx={(W - 4) / 2.4} fill={shin} stroke={LINE} strokeWidth={2} />
        <g transform={`translate(${-side * 6},${S})`}>
          {sandal
            ? <g><path d={`M-14,-4 C-16,6 ${-side * 12 - 8},12 ${-side * 18},12 L16,12 C18,4 14,-4 10,-4 Z`} fill={c.skin} stroke={LINE} strokeWidth={2} />
                <path d="M-14,10 L18,10 L18,15 L-16,15 Z" fill="#6B4226" stroke={LINE} strokeWidth={1.6} /><path d="M-10,0 L10,0" stroke="#6B4226" strokeWidth={6} /></g>
            : <g><path d={`M-15,-8 C-18,6 ${-side * 14 - 8},14 ${-side * 22},14 L16,14 C19,4 15,-8 10,-8 Z`} fill={shoe} stroke={LINE} strokeWidth={2} />
                <path d={`M-16,10 L17,10`} stroke={shade(shoe, -0.25)} strokeWidth={3} /></g>}
        </g>
      </g>
    </g>
  );
};

// ---------- torso ----------
const Torso: React.FC<{c: Look; view: string; t: number}> = ({c, view}) => {
  const m = c.gender === 'm';
  const sh = m ? 58 : 50, wa = m ? 44 : 34, hp = m ? 44 : 44;
  const body = `M${-sh},-150 C${-sh - 4},-120 ${-wa - 2},-80 ${-wa},-40 C${-wa - 4},-20 ${-hp},-6 ${-hp},10 L${hp},10 C${hp},-6 ${wa + 4},-20 ${wa},-40 C${wa + 2},-80 ${sh + 4},-120 ${sh},-150 C${sh * 0.5},-160 ${-sh * 0.5},-160 ${-sh},-150 Z`;
  const top = c.top.color;
  const els: React.ReactNode[] = [];
  els.push(<path key="b" d={body} fill={top} stroke={LINE} strokeWidth={2.2} />);
  if (view !== 'back') {
    if (c.top.kind === 'dress') {
      els.push(<path key="neck" d="M-22,-152 L-20,-126 Q0,-118 20,-126 L22,-152 Z" fill={c.skin} stroke={LINE} strokeWidth={2} />);
      els.push(<path key="smock" d="M-30,-118 Q0,-112 30,-118" fill="none" stroke={shade(top, -0.2)} strokeWidth={2} />);
      els.push(<path key="w" d={`M${-wa},-40 Q0,-34 ${wa},-40`} fill="none" stroke={shade(top, -0.25)} strokeWidth={2.5} />);
    } else if (c.top.kind === 'shirt') {
      els.push(<path key="neck" d="M-16,-156 L0,-128 L16,-156 Z" fill={c.skin} stroke={LINE} strokeWidth={2} />);
      els.push(<path key="col" d="M-26,-158 L-2,-128 L-10,-150 Z M26,-158 L2,-128 L10,-150 Z" fill={shade(top, 0.08)} stroke={LINE} strokeWidth={2} />);
      els.push(<path key="pl" d="M0,-128 L0,8" stroke={shade(top, -0.25)} strokeWidth={2} />);
      [-112, -84, -56, -28].forEach((y) => els.push(<circle key={`bt${y}`} cx={4} cy={y} r={2.6} fill={shade(top, 0.35)} stroke={LINE} strokeWidth={1} />));
      els.push(<path key="pk" d="M14,-110 h22 v22 q-11,5 -22,0 Z" fill="none" stroke={shade(top, -0.25)} strokeWidth={1.8} />);
    } else {
      els.push(<path key="neck" d="M-20,-156 Q0,-136 20,-156 Z" fill={c.skin} stroke={LINE} strokeWidth={2} />);
    }
    if (c.necklace) els.push(<path key="nk" d="M-18,-146 Q0,-118 18,-146" fill="none" stroke="#D9A535" strokeWidth={1.8} />);
  } else if (c.top.kind === 'shirt') {
    els.push(<path key="yoke" d={`M${-sh + 6},-130 Q0,-124 ${sh - 6},-130`} fill="none" stroke={shade(top, -0.2)} strokeWidth={2} />);
    els.push(<path key="col" d="M-24,-158 Q0,-148 24,-158 L22,-150 Q0,-140 -22,-150 Z" fill={shade(top, 0.08)} stroke={LINE} strokeWidth={2} />);
  }
  if (c.jacket) {
    const j = c.jacket, jd = shade(j, -0.18);
    if (view !== 'back') {
      // open jacket: two front panels leaving the top visible in the middle
      els.push(<path key="jl" d={`M${-sh - 2},-152 C${-sh - 6},-110 ${-wa - 6},-70 ${-wa - 4},-22 L-18,-18 L-14,-60 L-20,-150 Z`} fill={j} stroke={LINE} strokeWidth={2.2} />);
      els.push(<path key="jr" d={`M${sh + 2},-152 C${sh + 6},-110 ${wa + 6},-70 ${wa + 4},-22 L18,-18 L14,-60 L20,-150 Z`} fill={j} stroke={LINE} strokeWidth={2.2} />);
      els.push(<path key="lap" d="M-20,-152 L-10,-100 L-26,-118 Z M20,-152 L10,-100 L26,-118 Z" fill={jd} stroke={LINE} strokeWidth={1.8} />);
      els.push(<path key="pk" d={`M${-wa - 2},-96 h22 v16 h-22 Z M${wa + 2},-96 h-22 v16 h22 Z`} fill="none" stroke={jd} strokeWidth={2} />);
      els.push(<path key="st" d={`M${-wa - 2},-30 L-18,-27 M${wa + 2},-30 L18,-27`} stroke={jd} strokeWidth={6} />);
    } else {
      els.push(<path key="jb" d={`M${-sh - 2},-152 C${-sh - 6},-110 ${-wa - 6},-70 ${-wa - 4},-22 L${wa + 4},-22 C${wa + 6},-70 ${sh + 6},-110 ${sh + 2},-152 Q0,-164 ${-sh - 2},-152 Z`} fill={j} stroke={LINE} strokeWidth={2.2} />);
      els.push(<path key="yk" d={`M${-sh + 4},-112 L-16,-102 L0,-92 L16,-102 L${sh - 4},-112`} fill="none" stroke={jd} strokeWidth={2} />);
      els.push(<path key="seam" d={`M-20,-92 L-20,-26 M20,-92 L20,-26`} stroke={jd} strokeWidth={1.6} />);
    }
  }
  return <g>{els}</g>;
};

// Dress skirt / trouser top over the thighs
const Lower: React.FC<{c: Look; sit: number; t: number; walkPh: number; kneeY: number}> = ({c, sit, t, walkPh, kneeY}) => {
  if (c.top.kind === 'dress') {
    const sway = Math.sin(t * 1.4) * 3 + Math.sin(walkPh) * 8;
    const bottom = sit > 0.5 ? kneeY + 70 : 220;
    const flare = sit > 0.5 ? 74 : 62;
    const col = c.top.color, d = shade(col, -0.2);
    return (
      <g>
        <path d={`M-36,-40 C-44,0 ${-flare + sway},${bottom - 60} ${-flare - 6 + sway},${bottom} Q0,${bottom + 12} ${flare + 6 + sway},${bottom} C${flare + sway},${bottom - 60} 44,0 36,-40 Z`}
          fill={col} stroke={LINE} strokeWidth={2.2} />
        {[-30, -8, 14, 34].map((x, i) => <path key={i} d={`M${x * 0.5},-30 Q${x * 0.9 + sway * 0.5},${bottom * 0.5} ${x * 1.4 + sway},${bottom}`} fill="none" stroke={d} strokeWidth={1.8} opacity={0.6} />)}
      </g>
    );
  }
  return <path d="M-44,-10 L44,-10 L44,30 L-44,30 Z" fill={c.bottom || '#4A5A78'} stroke={LINE} strokeWidth={2} />;
};

// ---------- the whole character ----------
export const Puppet: React.FC<{c: Look; u: CharUse; t: number}> = ({c, u, t}) => {
  const uid = c.id;
  const {pose: p0, expr, hold} = sample(u.keys || [], t);
  const pose = {...p0};
  const view = u.view || 'front';
  const talking = (u.talk || []).some(([a, b]) => t >= a && t < b);
  // walking: leg swing, lift, arm swing, body bob
  let walkPh = 0, bob = 0, lLift = 0, rLift = 0;
  if (u.walk && t >= u.walk.start && t <= u.walk.end) {
    walkPh = (t - u.walk.start) * Math.PI * 2 * (u.walk.speed ?? 1.7);
    const s = Math.sin(walkPh);
    pose.rH += s * 9; pose.lH -= s * 9;
    pose.rK += Math.max(0, s) * 26; pose.lK += Math.max(0, -s) * 26;
    rLift = Math.max(0, s) * 16; lLift = Math.max(0, -s) * 16;
    pose.rS += -s * 9; pose.lS += s * 9; pose.rE -= 8; pose.lE -= 8;
    bob = Math.abs(Math.cos(walkPh)) * 7;
    pose.head += Math.sin(walkPh) * 1.5;
  }
  // life: breathing, idle sway, laugh shake
  const br = Math.sin((t + hash(uid) % 10) * 2 * Math.PI / 3.6);
  pose.head += Math.sin(t * 0.9 + hash(uid)) * 1.6;
  if (expr === 'laugh') { pose.head += Math.sin(t * 15) * 2.5 - 4; pose.lean += Math.sin(t * 15) * 1.2; }
  const drop = 120 * pose.sit;
  const hipY = -300 + drop;
  const kneeRel = 150 * (1 - 0.78 * pose.sit);
  const hold2 = hold || {};
  const m = c.gender === 'm';
  const sh = m ? 52 : 44;
  const legs = view === 'back' && pose.sit > 0.5 ? null : (
    <g transform={`translate(0,${hipY})`}>
      <g transform="translate(-21,0)"><Leg c={c} side={-1} h={pose.rH} k={pose.rK} sit={pose.sit} lift={rLift} /></g>
      <g transform="translate(21,0)"><Leg c={c} side={1} h={pose.lH} k={pose.lK} sit={pose.sit} lift={lLift} /></g>
    </g>
  );
  const shoulderY = -150 - 2 + br * 1.5;
  const arms = (which: 'back' | 'front') => {
    // in back view the arms are drawn behind? no: from behind, arms are at the sides, drawn over the torso edges
    const els = [
      <g key="r" transform={`translate(${-sh},${shoulderY + 12})`}><Arm c={c} side={-1} s={pose.rS} e={pose.rE} f={pose.rF} hold={hold2.r} t={t} view={view} /></g>,
      <g key="l" transform={`translate(${sh},${shoulderY + 12})`}><Arm c={c} side={1} s={pose.lS} e={pose.lE} f={pose.lF} hold={hold2.l} t={t} view={view} /></g>,
    ];
    return which === 'front' ? els : null;
  };
  return (
    <g transform={`translate(0,${-bob})`}>
      {/* soft contact shadow */}
      <ellipse cx={0} cy={bob} rx={70} ry={12} fill="#000" opacity={pose.sit > 0.5 ? 0 : 0.18} />
      {legs}
      <g transform={`translate(0,${hipY}) rotate(${pose.lean}) scale(1,${1 + br * 0.006})`}>
        {view !== 'back' && <g transform={`translate(${pose.turn * 4},-168) rotate(${pose.head})`}><HairBack c={c} t={t} view={view} /></g>}
        {c.top.kind === 'dress' && <Lower c={c} sit={pose.sit} t={t} walkPh={walkPh} kneeY={kneeRel} />}
        <Torso c={c} view={view} t={t} />
        {c.top.kind !== 'dress' && pose.sit < 0.5 && <path d="M-44,0 L44,0 L44,14 L-44,14 Z" fill={c.bottom || '#4A5A78'} stroke={LINE} strokeWidth={2} />}
        {/* neck */}
        <rect x={-13} y={-178} width={26} height={34} fill={shade(c.skin, -0.1)} stroke={LINE} strokeWidth={2} />
        <g transform={`translate(${pose.turn * 4},-168) rotate(${pose.head})`}>
          <Head c={c} pose={pose} expr={expr} t={t} talking={talking} uid={uid} view={view} />
        </g>
        {arms('front')}
      </g>
    </g>
  );
};

// Place a character in a frame (W x H), sorted by the caller.
export const PlacedPuppet: React.FC<{c: Look; u: CharUse; t: number; W: number; H: number}> = ({c, u, t, W, H}) => {
  if (u.enter != null && t < u.enter) return null;
  let x = u.x;
  if (u.walk) {
    const p = clamp((t - u.walk.start) / Math.max(0.01, u.walk.end - u.walk.start));
    x = u.x + (u.walk.to - u.x) * p;
  }
  const k = (u.h * H) / (600 * (c.height ?? 1)) * (c.height ?? 1);
  return (
    <g transform={`translate(${x * W},${u.y * H}) scale(${u.flip ? -k : k},${k})`}>
      <Puppet c={c} u={u} t={t} />
    </g>
  );
};
