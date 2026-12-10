import React from 'react';
import {Look, CharUse, PlacedPuppet, shade} from './Puppet';

// Places and set pieces drawn in code at 1920x1080, with gentle motion (rain, bulbs, moon shimmer, passers-by).
// A puppet scene = place + items (tables, stools, a sea wall...) + characters, painted back to front by z.

const LINE = '#3A2318';
const rng = (seed: number) => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// ---------- cafe ----------
const Bulb: React.FC<{x: number; len: number; t: number; i: number}> = ({x, len, t, i}) => {
  const a = Math.sin(t * 1.1 + i * 1.7) * 1.6;
  return (
    <g transform={`translate(${x},0) rotate(${a})`}>
      <line x1={0} y1={0} x2={0} y2={len} stroke="#2A1A12" strokeWidth={3} />
      <circle cx={0} cy={len + 26} r={70} fill="url(#bulbGlow)" />
      <rect x={-9} y={len - 4} width={18} height={14} rx={3} fill="#3A2A20" />
      <path d={`M-14,${len + 12} C-22,${len + 34} -12,${len + 52} 0,${len + 54} C12,${len + 52} 22,${len + 34} 14,${len + 12} Z`} fill="#FFE7A8" stroke="#C99A3E" strokeWidth={2} />
      <path d={`M-5,${len + 22} q5,12 10,0`} fill="none" stroke="#F29A2E" strokeWidth={2} />
    </g>
  );
};

const Plant: React.FC<{x: number; y: number; s: number; t: number; i: number}> = ({x, y, s, t, i}) => {
  const sw = Math.sin(t * 0.8 + i) * 2;
  const leaves = [[-60, -150, -35], [-20, -190, -10], [30, -170, 20], [65, -130, 40], [-75, -100, -55], [10, -120, 5], [50, -95, 50]];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {leaves.map(([lx, ly, r], k) => (
        <g key={k} transform={`rotate(${sw * (k % 2 ? 1 : -1)}, 0, -60)`}>
          <path d={`M0,-60 Q${lx * 0.5},${ly * 0.6} ${lx},${ly}`} stroke="#2F5E3A" strokeWidth={4} fill="none" />
          <ellipse cx={lx} cy={ly} rx={36} ry={15} transform={`rotate(${r}, ${lx}, ${ly})`} fill={k % 2 ? '#3E8A4F' : '#4FA05E'} stroke="#24502F" strokeWidth={2} />
        </g>
      ))}
      <path d="M-55,-62 L55,-62 L44,30 L-44,30 Z" fill="#C8693F" stroke={LINE} strokeWidth={2.5} />
      <rect x={-60} y={-70} width={120} height={16} rx={4} fill="#D97A4E" stroke={LINE} strokeWidth={2.5} />
    </g>
  );
};

const Rickshaw: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={0.85}>
    <path d="M-70,-10 C-70,-80 -40,-110 10,-110 L60,-110 C80,-110 90,-90 90,-60 L90,-10 Z" fill="#2E7A5E" stroke="#1B3B33" strokeWidth={3} />
    <path d="M-70,-10 L90,-10 L90,10 L-70,10 Z" fill="#E2B93B" stroke="#1B3B33" strokeWidth={3} />
    <path d="M-40,-90 L-10,-90 L-10,-30 L-55,-30 Z" fill="#7FB0C8" opacity={0.7} />
    <circle cx={-40} cy={14} r={18} fill="#1B1B1B" /><circle cx={60} cy={14} r={18} fill="#1B1B1B" />
  </g>
);

const Walker: React.FC<{x: number; y: number; s: number; col: string; um: string; t: number}> = ({x, y, s, col, um, t}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={0.7}>
    <path d="M-60,-150 Q0,-200 60,-150 Z" fill={um} />
    <line x1={0} y1={-170} x2={0} y2={-95} stroke="#222" strokeWidth={3} />
    <circle cx={0} cy={-120} r={14} fill="#2C2C35" />
    <path d="M-18,-104 L18,-104 L22,-40 L-22,-40 Z" fill={col} />
    <path d={`M-10,-40 L${-14 + Math.sin(t * 6) * 8},0 M10,-40 L${14 - Math.sin(t * 6) * 8},0`} stroke="#2C2C35" strokeWidth={8} strokeLinecap="round" />
  </g>
);

export const Cafe: React.FC<{t: number}> = ({t}) => {
  const r = rng(11);
  const drops = Array.from({length: 140}).map(() => [r() * 1300 + 420, r() * 700, 20 + r() * 30, r()]);
  const glass = Array.from({length: 26}).map(() => [r() * 1180 + 470, r() * 560 + 160, r()]);
  return (
    <g>
      <defs>
        <radialGradient id="bulbGlow"><stop offset="0" stopColor="#FFE3A0" stopOpacity={0.85} /><stop offset="1" stopColor="#FFB34D" stopOpacity={0} /></radialGradient>
        <linearGradient id="street" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6E9CC4" /><stop offset="0.6" stopColor="#4D7FAB" /><stop offset="1" stopColor="#3D6A8F" /></linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A85A40" /><stop offset="1" stopColor="#C77A55" /></linearGradient>
        <radialGradient id="warm" cx="0.4" cy="0.45" r="0.8"><stop offset="0" stopColor="#FFC870" stopOpacity={0.18} /><stop offset="1" stopColor="#5A2A10" stopOpacity={0.25} /></radialGradient>
        <clipPath id="win"><rect x={440} y={140} width={1260} height={620} /></clipPath>
      </defs>
      <rect x={0} y={0} width={1920} height={1080} fill="url(#wall)" />
      {/* outside, through the window */}
      <g clipPath="url(#win)">
        <rect x={440} y={140} width={1260} height={620} fill="url(#street)" />
        {[[460, 260, 180, 500], [660, 200, 220, 560], [900, 300, 160, 460], [1080, 230, 240, 530], [1340, 280, 200, 480], [1530, 220, 200, 540]].map(([x, y, w, h], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill={i % 2 ? '#5F84A8' : '#6B8FB0'} />
            {Array.from({length: 6}).map((_, k) => <rect key={k} x={x + 20 + (k % 3) * (w / 3.4)} y={y + 30 + Math.floor(k / 3) * 70} width={w / 6} height={36} fill={(i + k) % 3 ? '#88A7C2' : '#F2C97A'} opacity={0.8} />)}
          </g>
        ))}
        <ellipse cx={600} cy={300} rx={120} ry={100} fill="#3E6E62" opacity={0.9} />
        <rect x={590} y={330} width={14} height={300} fill="#3B4F5A" />
        <rect x={440} y={640} width={1260} height={120} fill="#4A6E8C" />
        {Array.from({length: 12}).map((_, i) => <rect key={i} x={460 + i * 104} y={700 + (i % 3) * 14} width={60} height={3} fill="#9CC0DA" opacity={0.5} />)}
        <Rickshaw x={1250} y={690} s={0.9} />
        <Walker x={450 + ((t * 40) % 1300)} y={700} s={0.85} col="#7A5A8A" um="#2D3E57" t={t} />
        <Walker x={1700 - ((t * 32 + 300) % 1300)} y={690} s={0.75} col="#8A6A4A" um="#3C2F2F" t={t + 1} />
        {/* rain */}
        {drops.map(([x, y, l, k], i) => {
          const yy = (y + t * (900 + k * 500)) % 700 + 140;
          return <line key={i} x1={x - 8} y1={yy} x2={x - 8 + l * 0.2} y2={yy + l} stroke="#DCEBF7" strokeWidth={2} opacity={0.5} />;
        })}
        {/* drops running down the glass */}
        {glass.map(([x, y, k], i) => {
          const yy = 140 + ((y - 140 + t * (20 + k * 50)) % 620);
          return <g key={`g${i}`}><line x1={x} y1={yy - 30 - k * 40} x2={x} y2={yy} stroke="#E8F3FB" strokeWidth={2} opacity={0.35} /><circle cx={x} cy={yy} r={4 + k * 3} fill="#EAF4FB" opacity={0.6} /></g>;
        })}
      </g>
      {/* window frame */}
      <g fill="none" stroke="#4E2E20" strokeWidth={22}>
        <rect x={440} y={140} width={1260} height={620} />
        <line x1={860} y1={140} x2={860} y2={760} /><line x1={1280} y1={140} x2={1280} y2={760} />
      </g>
      <rect x={420} y={758} width={1300} height={26} fill="#6A3E28" stroke={LINE} strokeWidth={2} />
      {/* chalkboard (doodles only, no text) */}
      <g>
        <rect x={110} y={230} width={240} height={300} rx={8} fill="#2E3530" stroke="#5A3A26" strokeWidth={14} />
        <path d="M150,290 q20,-20 40,0 q20,20 40,0 M150,340 h120 M150,375 h90 M150,410 h130 M150,445 h70" stroke="#E8E4D8" strokeWidth={3} fill="none" opacity={0.75} />
        <path d="M265,470 h40 v28 q-20,10 -40,0 Z M305,478 q14,2 10,14" fill="none" stroke="#F2C97A" strokeWidth={3} />
      </g>
      {/* floor */}
      <rect x={0} y={800} width={1920} height={280} fill="#7A4A30" />
      {Array.from({length: 9}).map((_, i) => <line key={i} x1={0} y1={820 + i * 32} x2={1920} y2={820 + i * 32} stroke="#5E3722" strokeWidth={3} />)}
      {Array.from({length: 18}).map((_, i) => <line key={`v${i}`} x1={(i * 173) % 1920} y1={820 + (i % 8) * 32} x2={(i * 173) % 1920} y2={852 + (i % 8) * 32} stroke="#5E3722" strokeWidth={3} />)}
      <rect x={0} y={790} width={1920} height={14} fill="#5A3322" />
      <Plant x={300} y={800} s={1.2} t={t} i={1} />
      <Plant x={1820} y={810} s={1.35} t={t} i={2} />
      {/* hanging plant */}
      <g transform={`rotate(${Math.sin(t * 0.7) * 1.5}, 230, 0)`}>
        <line x1={230} y1={0} x2={230} y2={110} stroke="#2A1A12" strokeWidth={3} />
        <Plant x={230} y={170} s={0.6} t={t} i={3} />
      </g>
      {[560, 760, 1000, 1240, 1480, 1660].map((x, i) => <Bulb key={i} x={x} len={60 + (i % 3) * 40} t={t} i={i} />)}
      <rect x={0} y={0} width={1920} height={1080} fill="url(#warm)" />
    </g>
  );
};

// ---------- seaside at night ----------
export const Seaside: React.FC<{t: number}> = ({t}) => {
  const r = rng(5);
  const stars = Array.from({length: 120}).map(() => [r() * 1920, r() * 600, r() * 2 + 0.8, r() * 6]);
  return (
    <g>
      <defs>
        <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081230" /><stop offset="0.7" stopColor="#15295A" /><stop offset="1" stopColor="#21407A" /></linearGradient>
        <linearGradient id="nsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14305E" /><stop offset="1" stopColor="#071633" /></linearGradient>
        <radialGradient id="moonGlow"><stop offset="0.55" stopColor="#FFF3C8" stopOpacity={0.55} /><stop offset="1" stopColor="#FFF3C8" stopOpacity={0} /></radialGradient>
        <radialGradient id="moonFace" cx="0.42" cy="0.4" r="0.7"><stop offset="0" stopColor="#FFF8DE" /><stop offset="1" stopColor="#EED9A0" /></radialGradient>
      </defs>
      <rect x={0} y={0} width={1920} height={680} fill="url(#nsky)" />
      {stars.map(([x, y, s, p], i) => <circle key={i} cx={x} cy={y} r={s} fill="#FFFFFF" opacity={0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 + p))} />)}
      <circle cx={960} cy={430} r={380} fill="url(#moonGlow)" opacity={0.9 + 0.1 * Math.sin(t)} />
      <circle cx={960} cy={430} r={235} fill="url(#moonFace)" />
      {[[880, 360, 38], [1040, 470, 30], [990, 330, 18], [900, 500, 24], [1080, 380, 16]].map(([x, y, rr], i) => <circle key={i} cx={x} cy={y} r={rr} fill="#E3CB8E" opacity={0.45} />)}
      <rect x={0} y={660} width={1920} height={420} fill="url(#nsea)" />
      {/* moon path on the water */}
      {Array.from({length: 22}).map((_, i) => {
        const y = 675 + i * 16;
        const w = 220 - i * 4 + Math.sin(t * 2 + i) * 30;
        return <rect key={i} x={960 - w / 2 + Math.sin(t * 1.5 + i * 0.8) * 20} y={y} width={w} height={4} rx={2} fill="#FFEFC0" opacity={0.55 - i * 0.018} />;
      })}
      {Array.from({length: 30}).map((_, i) => {
        const x = ((i * 137) % 1920 + t * 12) % 1920;
        return <path key={`w${i}`} d={`M${x},${700 + (i % 9) * 34} q20,-6 40,0`} stroke="#4E6FA8" strokeWidth={2.5} fill="none" opacity={0.5} />;
      })}
      {/* far shore with lights */}
      <path d="M1360,668 C1500,650 1700,640 1920,620 L1920,700 C1760,690 1560,690 1360,672 Z" fill="#0B1834" />
      {Array.from({length: 22}).map((_, i) => <circle key={`l${i}`} cx={1400 + i * 24} cy={664 - i * 2} r={3} fill="#FFD27A" opacity={0.6 + 0.4 * Math.sin(t * 3 + i)} />)}
    </g>
  );
};

// ---------- set pieces ----------
export type Item = {kind: 'table' | 'stool' | 'seawall' | 'cup'; x: number; y: number; w?: number; z?: number; front?: boolean};
export const ItemView: React.FC<{it: Item; W: number; H: number; t: number}> = ({it, W, H}) => {
  const x = it.x * W, y = it.y * H, w = (it.w ?? 0.2) * W;
  if (it.kind === 'table') {
    return (
      <g>
        <rect x={x - 12} y={y} width={24} height={H * 0.2} fill="#4A2C1E" />
        <rect x={x - w * 0.18} y={y + H * 0.19} width={w * 0.36} height={12} rx={6} fill="#3A2218" />
        <path d={`M${x - w / 2},${y - 14} L${x + w / 2},${y - 14} L${x + w / 2},${y + 10} L${x - w / 2},${y + 10} Z`} fill="#A8693F" stroke={LINE} strokeWidth={2.5} />
        <rect x={x - w / 2} y={y - 24} width={w} height={14} rx={4} fill="#C98552" stroke={LINE} strokeWidth={2.5} />
      </g>
    );
  }
  if (it.kind === 'stool') {
    return (
      <g>
        <path d={`M${x - w * 0.35},${y} L${x - w * 0.45},${y + H * 0.22} M${x + w * 0.35},${y} L${x + w * 0.45},${y + H * 0.22}`} stroke="#4A2C1E" strokeWidth={12} strokeLinecap="round" />
        <rect x={x - w / 2} y={y - 16} width={w} height={22} rx={8} fill="#B87446" stroke={LINE} strokeWidth={2.5} />
      </g>
    );
  }
  if (it.kind === 'cup') {
    return (
      <g transform={`translate(${x},${y})`}>
        <ellipse cx={0} cy={4} rx={34} ry={8} fill="#E8DCC6" stroke={LINE} strokeWidth={2} />
        <path d="M-18,-26 L18,-26 L15,2 Q0,8 -15,2 Z" fill="#F4E8D3" stroke={LINE} strokeWidth={2} />
        <path d="M17,-20 q13,2 10,12 q-2,5 -12,4" fill="none" stroke={LINE} strokeWidth={2.5} />
      </g>
    );
  }
  // sea wall: stone blocks across the bottom of the frame
  const top = y;
  const rows = 4, bh = (H - top) / rows;
  return (
    <g>
      <rect x={0} y={top - 18} width={W} height={26} fill="#6E7180" stroke="#2C2E38" strokeWidth={3} />
      <rect x={0} y={top + 8} width={W} height={H - top} fill="#4A4D5C" />
      {Array.from({length: rows}).map((_, ri) => Array.from({length: 9}).map((__, ci) => (
        <rect key={`${ri}-${ci}`} x={ci * (W / 8) - (ri % 2) * (W / 16)} y={top + 8 + ri * bh} width={W / 8 - 6} height={bh - 6} rx={6}
          fill={shade('#565A6B', ((ri * 3 + ci) % 4) * 0.04 - 0.06)} stroke="#2C2E38" strokeWidth={2} />
      )))}
    </g>
  );
};

export const PLACES: Record<string, React.FC<{t: number}>> = {cafe: Cafe, seaside: Seaside};

export type PuppetScene = {place: string; chars?: CharUse[]; items?: Item[]};
export const PuppetSceneView: React.FC<{sc: PuppetScene; cast: Look[]; t: number; W: number; H: number}> = ({sc, cast, t, W, H}) => {
  const Place = PLACES[sc.place];
  const k = Math.max(W / 1920, H / 1080);
  const byId = Object.fromEntries(cast.map((c) => [c.id, c]));
  const layers: {z: number; el: React.ReactNode}[] = [];
  (sc.items || []).forEach((it, i) => layers.push({z: it.z ?? (it.front ? 99 : it.y), el: <ItemView key={`i${i}`} it={it} W={W} H={H} t={t} />}));
  (sc.chars || []).forEach((u, i) => { const c = byId[u.who]; if (c) layers.push({z: u.z ?? u.y, el: <PlacedPuppet key={`c${i}`} c={c} u={u} t={t} W={W} H={H} />}); });
  layers.sort((a, b) => a.z - b.z);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      {Place && <g transform={`translate(${(W - 1920 * k) / 2} ${(H - 1080 * k) / 2}) scale(${k})`}><Place t={t} /></g>}
      {layers.map((l) => l.el)}
    </svg>
  );
};
