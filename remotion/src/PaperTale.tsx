// "The Elephant Who Wished for a Star" - a 10.5 s cut-paper stop-motion fairy tale, drawn as SVG paper pieces.
// Motion is stepped on twos (15 fps) with a tiny per-step jitter so it reads as hand-moved paper.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, random, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont} from '@remotion/google-fonts/Chewy';

const {fontFamily} = loadFont();

export type PaperTaleProps = {audio: {src: string; at: number; volume?: number}[]};

const W = 1920, H = 1080;
const ease = Easing.inOut(Easing.cubic);
const ip = (t: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  t <= a ? v0 : t >= b ? v1 : v0 + (v1 - v0) * e((t - a) / (b - a));

const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) => {
  const c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180);
  let d = '';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * Math.PI, x = rx * Math.cos(a), y = ry * Math.sin(a);
    d += `${i ? 'L' : 'M'}${(cx + x * c - y * s).toFixed(0)},${(cy + x * s + y * c).toFixed(0)} `;
  }
  return d + 'Z';
};
const zig = (x0: number, x1: number, y: number, h: number, n: number) => {
  const st = (x1 - x0) / n;
  let d = '';
  for (let i = 0; i < n; i++) d += `L${(x0 + i * st + st / 2).toFixed(0)},${y - h} L${(x0 + (i + 1) * st).toFixed(0)},${y} `;
  return d;
};
const toes = (x: number, y: number) =>
  `M${x - 26},${y} L${x - 20},${y + 16} L${x - 10},${y + 4} L${x},${y + 18} L${x + 10},${y + 4} L${x + 20},${y + 16} L${x + 26},${y} Z`;
const starPath = (cx: number, cy: number, r: number, inner = 0.45) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(0)},${(cy + Math.sin(a) * rr).toFixed(0)} `;
  }
  return d + 'Z';
};
const quad = (t: number, p0: number[], c: number[], p1: number[]) => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
];

const Piece: React.FC<{d: string; fill: string; flat?: boolean; marker?: boolean; children?: React.ReactNode}> = ({d, fill, flat, marker = true, children}) => (
  <g filter={`url(#${flat ? 'flat' : 'cut'})`}>
    <path d={d} fill={fill} />
    {marker && <path d={d} fill="url(#mk)" />}
    {children}
  </g>
);

const Defs = () => (
  <defs>
    <filter id="cut" x="-15%" y="-15%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={3} result="w" />
      <feDisplacementMap in="SourceGraphic" in2="w" scale={5} xChannelSelector="R" yChannelSelector="G" result="piece" />
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.22" numOctaves={3} seed={8} result="streak" />
      <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 0.55" result="sa" />
      <feComposite in="sa" in2="piece" operator="in" result="dark" />
      <feGaussianBlur in="piece" stdDeviation={7} result="b" />
      <feOffset in="b" dx={14} dy={16} result="o" />
      <feFlood floodColor="#061A2C" floodOpacity={0.55} />
      <feComposite in2="o" operator="in" result="shadow" />
      <feMerge><feMergeNode in="shadow" /><feMergeNode in="piece" /><feMergeNode in="dark" /></feMerge>
    </filter>
    <filter id="flat" x="-20%" y="-20%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={5} result="w" />
      <feDisplacementMap in="SourceGraphic" in2="w" scale={4} xChannelSelector="R" yChannelSelector="G" result="piece" />
      <feGaussianBlur in="piece" stdDeviation={3} result="b" />
      <feOffset in="b" dx={5} dy={6} result="o" />
      <feFlood floodColor="#061A2C" floodOpacity={0.45} />
      <feComposite in2="o" operator="in" result="shadow" />
      <feMerge><feMergeNode in="shadow" /><feMergeNode in="piece" /></feMerge>
    </filter>
    <filter id="paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={2} result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.5 0.3" />
    </filter>
    <pattern id="mk" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(62)">
      <rect width="3" height="22" fill="#000" opacity="0.10" /><rect x="7" width="5" height="22" fill="#000" opacity="0.06" />
      <rect x="15" width="2" height="22" fill="#FFF" opacity="0.10" />
    </pattern>
    <radialGradient id="bg" cx="0.5" cy="0.48" r="0.62">
      <stop offset="0" stopColor="#5C8FB5" /><stop offset="0.55" stopColor="#447AA3" /><stop offset="1" stopColor="#2D5C86" />
    </radialGradient>
    <radialGradient id="spot" cx="0.5" cy="0.48" r="0.6">
      <stop offset="0.6" stopColor="#081C33" stopOpacity="0" /><stop offset="0.78" stopColor="#081C33" stopOpacity="0.55" />
      <stop offset="1" stopColor="#050F22" stopOpacity="0.92" />
    </radialGradient>
    <radialGradient id="glow">
      <stop offset="0" stopColor="#FFE9A0" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFD36B" stopOpacity="0.45" />
      <stop offset="1" stopColor="#FFC24D" stopOpacity="0" />
    </radialGradient>
  </defs>
);

export const PaperTale: React.FC<PaperTaleProps> = ({audio}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const step = Math.floor(frame / 2); // animate on twos
  const t = (step * 2) / fps;
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 960 540)`;
  };

  // ---------- story timing (seconds) ----------
  const headRot = ip(t, 0.8, 1.4, 0, -10) + ip(t, 3.0, 3.6, 0, 10);
  const reach = ip(t, 1.2, 2.0, 0, -125) + (t > 2.0 && t < 2.9 ? Math.sin(t * 22) * 7 : 0) + ip(t, 2.9, 3.5, 0, 125);
  const joyTrunk = ip(t, 6.4, 6.9, 0, -70) + ip(t, 7.4, 8.0, 0, 70);
  const trunkRot = reach + joyTrunk;
  const lookUp = t > 0.8 && t < 6.3;
  const happy = t >= 6.3;
  const hop = t > 6.3 && t < 7.3 ? -Math.abs(Math.sin((t - 6.3) * Math.PI * 2)) * 22 : 0;

  // bird: rides -> flies up to the star -> nudges it -> flies home
  const home = [900, 395], nearStar = [1420, 255];
  let bird = home, birdFlip = false, flying = false;
  if (t >= 3.1 && t < 4.5) { bird = quad(ease((t - 3.1) / 1.4), home, [1100, 90], nearStar); flying = true; }
  else if (t >= 4.5 && t < 4.9) { const k = Math.sin(((t - 4.5) / 0.4) * Math.PI); bird = [nearStar[0] + 34 * k, nearStar[1] - 26 * k]; flying = true; }
  else if (t >= 4.9 && t < 6.6) { bird = quad(ease((t - 4.9) / 1.7), nearStar, [1180, 140], home); flying = true; birdFlip = true; }
  const wing = flying ? (step % 2 ? -35 : 25) : 0;

  // star: twinkles high up -> falls in an arc onto his head
  const starHome = [1500, 190], crown = [1190, 278];
  const falling = t >= 4.9 && t < 6.3;
  const landed = t >= 6.3;
  const starPos = falling ? quad(Easing.in(Easing.quad)((t - 4.9) / 1.4), starHome, [1460, 40], crown) : starHome;
  const starSpin = falling ? ((t - 4.9) / 1.4) * 360 : (random(`st${step}`) - 0.5) * 10;
  const starScale = landed ? 1 : 1 + (random(`ss${step}`) - 0.5) * 0.14;
  const glow = ip(t, 8.2, 8.9, 0, 1);

  const body = '#7E8FE0', dark = '#6474C4';
  return (
    <AbsoluteFill style={{backgroundColor: '#2D5C86'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs />
        <rect width={W} height={H} fill="url(#bg)" />
        <rect width={W} height={H} filter="url(#paper)" />

        {/* moon and little paper stars */}
        <g transform={jit('moon')}>
          <Piece d="M345,132 A92 92 0 1 0 345,308 A120 120 0 0 1 345,132 Z" fill="#FFF0BF" />
        </g>
        {[[620, 120], [820, 260], [1060, 90], [1260, 200], [1720, 110], [1800, 330], [560, 330], [1640, 420], [160, 470]].map(([x, y], i) => {
          const s = 0.8 + random(`tw${i}${Math.floor(step / 3)}`) * 0.4;
          return <g key={i} transform={`translate(${x},${y}) scale(${s.toFixed(2)}) translate(${-x},${-y})`}><Piece d={starPath(x, y, 16)} fill="#FFE27A" flat marker={false} /></g>;
        })}
        {/* clouds */}
        {[[1350, 330, 0.8], [640, 470, 0.55]].map(([x, y, k], i) => (
          <g key={i} transform={`translate(${Math.sin(t * 0.6 + i) * 8},0)`}>
            <Piece fill="#C7D2E2" d={`M${x},${y} C${x - 10},${y - 60 * k} ${x + 70 * k},${y - 90 * k} ${x + 110 * k},${y - 50 * k} C${x + 140 * k},${y - 110 * k} ${x + 240 * k},${y - 90 * k} ${x + 240 * k},${y - 30 * k} C${x + 300 * k},${y - 40 * k} ${x + 310 * k},${y + 20 * k} ${x + 260 * k},${y + 30 * k} L${x + 10},${y + 30 * k} C${x - 40 * k},${y + 30 * k} ${x - 40 * k},${y} ${x},${y} Z`} />
          </g>
        ))}

        {/* back grass */}
        <Piece d={`M-20,880 ${zig(-20, 1940, 880, 46, 34)} L1940,1100 L-20,1100 Z`} fill="#2F7A4A" />

        {/* the glow when the wish comes true */}
        {glow > 0 && <circle cx={1060} cy={500} r={300 + 420 * glow} fill="url(#glow)" opacity={0.75 * glow} />}

        {/* ---------- the elephant ---------- */}
        <g transform={`translate(0,${hop.toFixed(1)}) ${jit('ele', 1)}`}>
          {[735, 1015].map((x) => (
            <g key={x}>
              <Piece d={`M${x - 42},640 L${x + 42},640 L${x + 40},846 Q${x},858 ${x - 40},846 Z`} fill={dark} />
              <Piece d={toes(x, 840)} fill="#F6C445" flat marker={false} />
            </g>
          ))}
          <g transform={`rotate(${(Math.sin(step * 0.9) * 8).toFixed(1)} 650 530)`}>
            <Piece d="M650,540 C590,520 560,470 590,410 L604,418 C582,468 606,506 660,520 Z" fill={body} />
            <Piece d="M592,420 L560,380 L584,388 L578,352 L600,380 L612,346 L616,388 Z" fill="#F6C445" flat marker={false} />
          </g>
          <Piece d={ell(880, 580, 270, 178)} fill={body} />
          {[790, 1070].map((x) => (
            <g key={x}>
              <Piece d={`M${x - 48},650 L${x + 48},650 L${x + 46},880 Q${x},894 ${x - 46},880 Z`} fill={body} />
              <Piece d={toes(x, 876)} fill="#F6C445" flat marker={false} />
            </g>
          ))}
          <Piece d="M770,470 C800,440 960,440 990,470 L1000,600 L760,600 Z" fill="#E2574C" />
          <Piece d={`M760,600 ${zig(760, 1000, 600, -26, 8)} Z`} fill="#F6C445" flat marker={false} />
          {['#FFD54A', '#7ED3C6', '#FFFFFF'].map((c, i) => <Piece key={c} d={ell(800 + i * 80, 520, 22, 22)} fill={c} flat marker={false} />)}

          {/* head (everything here turns with it) */}
          <g transform={`rotate(${headRot.toFixed(2)} 1130 520)`}>
            <g transform={`rotate(${trunkRot.toFixed(1)} 1282 526)`}>
              <Piece d="M1300,500 C1360,560 1372,650 1340,720 C1326,752 1350,772 1376,752 L1400,770 C1360,820 1290,800 1296,736 C1300,680 1300,600 1254,548 Z" fill={body} />
            </g>
            <Piece d={ell(1215, 440, 150, 140)} fill={body} />
            <g transform={`rotate(${(step % 2 ? 2 : -2) * (happy ? 3 : 1)} 1140 330)`}>
              <Piece d={ell(1090, 450, 112, 140, -10)} fill={body} />
              <Piece d={ell(1098, 456, 78, 104, -10)} fill="#F49AB8" flat />
            </g>
            <Piece d="M1236,560 C1250,610 1290,630 1322,612 C1290,606 1266,590 1258,552 Z" fill="#FFF6DC" flat marker={false} />
            {[[1210, 400], [1290, 408]].map(([ex, ey]) =>
              happy ? (
                <path key={ex} d={`M${ex - 26},${ey + 6} Q${ex},${ey - 26} ${ex + 26},${ey + 6}`} fill="none" stroke="#1E1A1A" strokeWidth={9} strokeLinecap="round" filter="url(#flat)" />
              ) : (
                <Piece key={ex} d={ell(ex, ey, 34, 38)} fill="#FFFDF4" flat marker={false}>
                  <path d={ell(ex + (lookUp ? 14 : 8), ey + (lookUp ? -12 : 4), 14, 16)} fill="#1E1A1A" />
                  <path d={ell(ex + (lookUp ? 9 : 3), ey + (lookUp ? -19 : -3), 5, 5)} fill="#FFF" />
                </Piece>
              ),
            )}
            <g transform={`translate(0,${lookUp || happy ? -10 : 0})`}>
              <Piece d="M1170,350 L1236,340 L1240,354 L1174,364 Z M1268,348 L1330,360 L1326,374 L1264,362 Z" fill="#F6C445" flat marker={false} />
            </g>
            <Piece d={ell(1325, 470, 22, 14)} fill="#F49AB8" flat marker={false} />
            <path d={happy ? 'M1212,494 Q1250,546 1292,498' : 'M1220,500 Q1250,526 1282,504'} fill={happy ? '#8A2A3A' : 'none'} stroke="#2B2350" strokeWidth={8} strokeLinecap="round" filter="url(#flat)" />
            {landed && (
              <g>
                {glow > 0 && (
                  <g transform={`rotate(${t * 40} ${crown[0]} ${crown[1]}) scale(1) `} opacity={glow}>
                    {Array.from({length: 12}).map((_, i) => {
                      const a = (i / 12) * Math.PI * 2, r0 = 70, r1 = 70 + 70 * glow;
                      const x0 = crown[0] + Math.cos(a - 0.08) * r0, y0 = crown[1] + Math.sin(a - 0.08) * r0;
                      const x1 = crown[0] + Math.cos(a) * r1, y1 = crown[1] + Math.sin(a) * r1;
                      const x2 = crown[0] + Math.cos(a + 0.08) * r0, y2 = crown[1] + Math.sin(a + 0.08) * r0;
                      return <Piece key={i} d={`M${x0},${y0} L${x1},${y1} L${x2},${y2} Z`} fill="#FFD54A" flat marker={false} />;
                    })}
                  </g>
                )}
                <Piece d={starPath(crown[0], crown[1], 58)} fill="#FFD54A">
                  <path d={ell(crown[0] - 14, crown[1] - 2, 5, 7)} fill="#3A2A1E" />
                  <path d={ell(crown[0] + 14, crown[1] - 2, 5, 7)} fill="#3A2A1E" />
                  <path d={`M${crown[0] - 12},${crown[1] + 14} Q${crown[0]},${crown[1] + 24} ${crown[0] + 12},${crown[1] + 14}`} fill="none" stroke="#C0612B" strokeWidth={5} strokeLinecap="round" />
                </Piece>
              </g>
            )}
          </g>
        </g>

        {/* the little bird */}
        <g transform={`translate(${(bird[0] - home[0]).toFixed(1)},${(bird[1] - home[1]).toFixed(1)}) ${birdFlip ? 'translate(1800,0) scale(-1,1)' : ''} ${jit('bird', 2)}`}>
          <Piece d={ell(900, 395, 54, 40)} fill="#FFD54A" />
          <Piece d="M940,370 L990,382 L944,394 Z" fill="#F08A2C" flat marker={false} />
          <g transform={`rotate(${wing} 900 380)`}>
            <Piece d="M860,388 C870,350 910,350 920,380 C900,372 880,378 860,388 Z" fill="#F6B73C" flat />
          </g>
          <Piece d={ell(926, 380, 9, 10)} fill="#1E1A1A" flat marker={false} />
          <Piece d="M850,400 L812,380 L820,406 L806,420 Z" fill="#F6B73C" flat marker={false} />
        </g>

        {/* the wished-for star (before it lands) */}
        {!landed && (
          <g transform={`translate(${starPos[0]},${starPos[1]}) rotate(${starSpin.toFixed(1)}) scale(${starScale.toFixed(3)}) translate(${-starHome[0]},${-starHome[1]})`}>
            <Piece d={starPath(starHome[0], starHome[1], 58)} fill="#FFD54A">
              <path d={ell(starHome[0] - 14, starHome[1] - 2, 5, 7)} fill="#3A2A1E" />
              <path d={ell(starHome[0] + 14, starHome[1] - 2, 5, 7)} fill="#3A2A1E" />
              <path d={`M${starHome[0] - 12},${starHome[1] + 14} Q${starHome[0]},${starHome[1] + 24} ${starHome[0] + 12},${starHome[1] + 14}`} fill="none" stroke="#C0612B" strokeWidth={5} strokeLinecap="round" />
            </Piece>
          </g>
        )}
        {/* sparkle trail while falling */}
        {falling && [0.12, 0.24, 0.36].map((dt, i) => {
          const k = Math.max(0, (t - dt - 4.9) / 1.4);
          const p = quad(Easing.in(Easing.quad)(k), starHome, [1460, 40], crown);
          return <Piece key={i} d={starPath(p[0], p[1], 16 - i * 4)} fill="#FFF3B0" flat marker={false} />;
        })}

        {/* front grass and paper flowers */}
        <Piece d={`M-20,960 ${zig(-20, 1940, 960, 60, 26)} L1940,1100 L-20,1100 Z`} fill="#3F9A5A" />
        {[[260, 930, '#F49AB8'], [420, 960, '#FFD54A'], [1560, 940, '#FFFFFF'], [1700, 920, '#F49AB8']].map(([x, y, c], i) => {
          const sway = Math.sin(step * 0.7 + i) * 3;
          const X = x as number, Y = y as number;
          let petals = '';
          for (let k = 0; k < 10; k++) petals += `${k ? 'L' : 'M'}${(X + Math.cos((k * Math.PI) / 5) * (k % 2 ? 34 : 18)).toFixed(0)},${(Y + Math.sin((k * Math.PI) / 5) * (k % 2 ? 34 : 18)).toFixed(0)} `;
          return (
            <g key={i} transform={`rotate(${sway} ${X} ${Y + 110})`}>
              <Piece d={`M${X - 4},${Y} L${X + 4},${Y} L${X + 6},${Y + 110} L${X - 6},${Y + 110} Z`} fill="#2F7A45" flat marker={false} />
              <Piece d={petals + 'Z'} fill={c as string} flat />
              <Piece d={ell(X, Y, 10, 10)} fill="#F08A2C" flat marker={false} />
            </g>
          );
        })}

        {/* confetti of paper stars when he glows */}
        {t >= 8.3 && Array.from({length: 18}).map((_, i) => {
          const dt = t - 8.3, a = -Math.PI / 2 + (random(`ca${i}`) - 0.5) * 2.6, v = 520 + random(`cv${i}`) * 420;
          const x = crown[0] + Math.cos(a) * v * dt, y = crown[1] + Math.sin(a) * v * dt + 700 * dt * dt;
          const cols = ['#FFD54A', '#F49AB8', '#7ED3C6', '#FFFFFF', '#E2574C'];
          return <g key={i} transform={`rotate(${dt * 300 * (i % 2 ? 1 : -1)} ${x} ${y})`}><Piece d={starPath(x, y, 14)} fill={cols[i % 5]} flat marker={false} /></g>;
        })}

        {/* paper title and The End */}
        {t < 2.8 && (
          <g transform={`translate(0,${ip(t, 0, 0.4, -220, 0, Easing.out(Easing.back(1.6))) + ip(t, 2.4, 2.8, 0, -240)}) ${jit('title', 1.5)}`}>
            <Piece d="M640,60 L1280,60 L1300,85 L1280,110 L1300,135 L1280,160 L640,160 L620,135 L640,110 L620,85 Z" fill="#FFF6DC" />
            <text x={960} y={132} textAnchor="middle" fontFamily={fontFamily} fontSize={62} fill="#C0412F" filter="url(#flat)">Once upon a time...</text>
          </g>
        )}
        {t >= 9.2 && 'The End'.split('').map((ch, i) => {
          const t0 = 9.2 + i * 0.07;
          const y = ip(t, t0, t0 + 0.3, -150, 0, Easing.out(Easing.back(2)));
          if (ch === ' ') return null;
          return (
            <text key={i} x={470 + i * 78} y={y + 200} textAnchor="middle" fontFamily={fontFamily} fontSize={120}
              fill={['#FFD54A', '#F49AB8', '#7ED3C6', '#FFF6DC'][i % 4]} filter="url(#cut)"
              transform={`rotate(${(random(`te${i}`) - 0.5) * 14} ${470 + i * 78} ${y + 160})`}>{ch}</text>
          );
        })}

        <rect width={W} height={H} fill="url(#spot)" />
      </svg>
      {audio.map((a, i) => (
        <Sequence key={i} from={Math.round(a.at * fps)}>
          <Audio src={staticFile(a.src)} volume={a.volume ?? 1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
