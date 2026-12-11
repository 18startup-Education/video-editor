// Overlay elements added from the Video Editor: text, shapes, images / SVGs, emoji and backgrounds,
// with in / out animations, keyframes and blend modes. The feature set follows OpenReel Video
// (MIT, (c) 2024-2026 Augustus Otu and contributors, github.com/Augani/openreel-video): its text
// editor and text animations, shape tools, SVG import with tinting, stickers / emoji, background
// generator and keyframe animation with easing curves. Rebuilt here for Remotion.
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {staticFile} from './media';

export type Key = {t: number; x?: number; y?: number; scale?: number; rotation?: number; opacity?: number; ease?: string}; // t: seconds from the element's start
export type El = {
  kind: 'text' | 'shape' | 'image' | 'emoji' | 'background' | 'video'; // video: picture in picture
  start: number; end: number; layer?: number;
  x?: number; y?: number; w?: number; h?: number; // centre and size, frame pixels
  rotation?: number; rotX?: number; rotY?: number; scale?: number; opacity?: number; blend?: string;
  // text / emoji
  text?: string; font?: string; size?: number; weight?: number; color?: string; align?: 'left' | 'center' | 'right'; italic?: boolean;
  letter?: number; lineH?: number; upper?: boolean;
  stroke?: {color?: string; width?: number} | null; shadow?: {color?: string; blur?: number; x?: number; y?: number} | null;
  gradient?: {from?: string; to?: string; angle?: number} | null; box?: {color?: string; radius?: number; pad?: number} | null;
  // shape
  shape?: 'rect' | 'circle' | 'arrow' | 'polygon' | 'star' | 'line'; fill?: string; line?: string; lineW?: number; radius?: number; sides?: number;
  // video (picture in picture): from = seconds into the file, volume 0..4 (0 = silent)
  from?: number; volume?: number;
  // image / svg
  src?: string; tint?: string | null; fit?: 'contain' | 'cover';
  // background
  bg?: 'solid' | 'linear' | 'radial' | 'mesh' | 'dots' | 'grid' | 'stripes'; colors?: string[]; angle?: number;
  anim?: {in?: string; out?: string; inDur?: number; outDur?: number; loop?: string} | null;
  keys?: Key[] | null;
};

// ---------- easing (20+ curves) ----------
const c1 = 1.70158, c3 = c1 + 1, c4 = (2 * Math.PI) / 3;
const bounceOut = (x: number) => {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
};
export const EASINGS: Record<string, (x: number) => number> = {
  linear: (x) => x,
  easeIn: (x) => x * x, easeOut: (x) => 1 - (1 - x) * (1 - x), easeInOut: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
  sineIn: (x) => 1 - Math.cos((x * Math.PI) / 2), sineOut: (x) => Math.sin((x * Math.PI) / 2), sineInOut: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  cubicIn: (x) => x ** 3, cubicOut: (x) => 1 - (1 - x) ** 3, cubicInOut: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - Math.pow(-2 * x + 2, 3) / 2),
  quartIn: (x) => x ** 4, quartOut: (x) => 1 - (1 - x) ** 4,
  expoIn: (x) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10)), expoOut: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  circIn: (x) => 1 - Math.sqrt(1 - x * x), circOut: (x) => Math.sqrt(1 - (x - 1) ** 2),
  backIn: (x) => c3 * x ** 3 - c1 * x * x, backOut: (x) => 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2,
  elasticOut: (x) => (x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1),
  bounceOut, bounceIn: (x) => 1 - bounceOut(1 - x),
  step: (x) => (x < 1 ? 0 : 1),
};
const ease = (name: string | undefined, x: number) => (EASINGS[name ?? 'easeInOut'] ?? EASINGS.easeInOut)(Math.max(0, Math.min(1, x)));

// Keyframes: each property is interpolated between the keyframes that set it; the ease of the
// keyframe being moved toward shapes that stretch. Before the first / after the last: held.
export const keyAt = (keys: Key[] | null | undefined, t: number, base: Required<Pick<Key, 'x' | 'y' | 'scale' | 'rotation' | 'opacity'>>) => {
  if (!keys || !keys.length) return base;
  const ks = [...keys].sort((a, b) => a.t - b.t);
  const out = {...base};
  for (const p of ['x', 'y', 'scale', 'rotation', 'opacity'] as const) {
    const pts = ks.filter((k) => typeof k[p] === 'number');
    if (!pts.length) continue;
    if (t <= pts[0].t) { out[p] = pts[0][p]!; continue; }
    if (t >= pts[pts.length - 1].t) { out[p] = pts[pts.length - 1][p]!; continue; }
    const i = pts.findIndex((k) => k.t > t);
    const a = pts[i - 1], b = pts[i];
    out[p] = a[p]! + (b[p]! - a[p]!) * ease(b.ease, (t - a.t) / Math.max(1e-6, b.t - a.t));
  }
  return out;
};

// ---------- in / out animations (22) ----------
export const ANIMATIONS = ['none', 'fade', 'slideUp', 'slideDown', 'slideLeft', 'slideRight', 'zoomIn', 'zoomOut', 'pop', 'bounce', 'elastic',
  'spin', 'flip', 'blurIn', 'drop', 'rise', 'swing', 'wipe', 'typewriter', 'letters', 'words', 'glitch'] as const;
export const LOOPS = ['none', 'pulse', 'float', 'wave', 'shake', 'spin', 'glow'] as const;
type Look = {opacity: number; tx: number; ty: number; scale: number; rot: number; rotY: number; blur: number; clip: number; chars: number; glitch: number};
const still = (): Look => ({opacity: 1, tx: 0, ty: 0, scale: 1, rot: 0, rotY: 0, blur: 0, clip: 1, chars: 1, glitch: 0});
// p: 0 = hidden, 1 = fully in. Text-only kinds (typewriter, letters, words) reveal characters.
const animLook = (name: string | undefined, p: number, w: number, h: number): Look => {
  const L = still();
  if (!name || name === 'none' || p >= 1) return L;
  const e = EASINGS.cubicOut(p);
  switch (name) {
    case 'fade': L.opacity = e; break;
    case 'slideUp': L.opacity = e; L.ty = (1 - e) * 120; break;
    case 'slideDown': L.opacity = e; L.ty = -(1 - e) * 120; break;
    case 'slideLeft': L.opacity = e; L.tx = (1 - e) * 200; break;
    case 'slideRight': L.opacity = e; L.tx = -(1 - e) * 200; break;
    case 'zoomIn': L.opacity = e; L.scale = 0.3 + 0.7 * e; break;
    case 'zoomOut': L.opacity = e; L.scale = 1.8 - 0.8 * e; break;
    case 'pop': L.opacity = Math.min(1, p * 3); L.scale = EASINGS.backOut(p); break;
    case 'bounce': L.opacity = Math.min(1, p * 4); L.ty = -(1 - bounceOut(p)) * 220; break;
    case 'elastic': L.opacity = Math.min(1, p * 4); L.scale = Math.max(0, EASINGS.elasticOut(p)); break;
    case 'spin': L.opacity = e; L.rot = (1 - e) * -180; L.scale = 0.5 + 0.5 * e; break;
    case 'flip': L.opacity = Math.min(1, p * 2); L.rotY = (1 - e) * 90; break;
    case 'blurIn': L.opacity = e; L.blur = (1 - e) * 24; break;
    case 'drop': L.opacity = Math.min(1, p * 3); L.ty = -(1 - EASINGS.backOut(p)) * Math.max(160, h); break;
    case 'rise': L.opacity = e; L.ty = (1 - e) * Math.max(80, h * 0.6); L.scale = 0.92 + 0.08 * e; break;
    case 'swing': L.opacity = e; L.rot = (1 - EASINGS.elasticOut(p)) * 25; break;
    case 'wipe': L.clip = e; break;
    case 'typewriter': L.chars = p; break;
    case 'letters': L.chars = p; break;
    case 'words': L.chars = p; break;
    case 'glitch': L.opacity = p < 0.15 ? 0 : 1; L.glitch = 1 - p; break;
  }
  void w;
  return L;
};
const loopLook = (name: string | undefined, t: number, L: Look) => {
  if (!name || name === 'none') return L;
  if (name === 'pulse') L.scale *= 1 + 0.05 * Math.sin(t * Math.PI * 2);
  else if (name === 'float') L.ty += 10 * Math.sin(t * Math.PI);
  else if (name === 'shake') { L.tx += 4 * Math.sin(t * 60); L.rot += 1.2 * Math.sin(t * 47); }
  else if (name === 'spin') L.rot += t * 90;
  return L;
};

const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

// The characters / words shown so far, for the reveal animations.
const Reveal: React.FC<{text: string; how?: string; p: number; t: number; loop?: string; gs?: React.CSSProperties}> = ({text, how, p, t, loop, gs}) => {
  if (how === 'words') {
    const words = text.split(/(\s+)/);
    const n = words.filter((w) => w.trim()).length;
    let k = 0;
    return <>{words.map((w, i) => {
      if (!w.trim()) return <span key={i}>{w}</span>;
      const q = Math.max(0, Math.min(1, p * n - k++));
      return <span key={i} style={{...gs, display: 'inline-block', opacity: q, transform: `translateY(${((1 - EASINGS.cubicOut(q)) * 24).toFixed(1)}px)`}}>{w}</span>;
    })}</>;
  }
  const chars = [...text];
  if (how === 'typewriter') return <>{chars.slice(0, Math.round(p * chars.length)).join('')}{p < 1 ? <span style={{opacity: 0.8}}>|</span> : null}</>;
  if (how === 'letters' || loop === 'wave') {
    return <>{chars.map((ch, i) => {
      const q = how === 'letters' ? Math.max(0, Math.min(1, p * (chars.length + 4) / 5 - i / 5)) : 1;
      const wave = loop === 'wave' ? Math.sin(t * 6 - i * 0.5) * 8 : 0;
      return <span key={i} style={{...gs, display: 'inline-block', whiteSpace: 'pre', opacity: q, transform: `translateY(${((1 - EASINGS.backOut(q)) * 30 + wave).toFixed(1)}px)`}}>{ch}</span>;
    })}</>;
  }
  return <>{text}</>;
};

const polygonPts = (n: number, w: number, h: number, star: boolean) => {
  const pts: string[] = [];
  const count = star ? n * 2 : n;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const r = star && i % 2 ? 0.45 : 1;
    pts.push(`${(w / 2 + (w / 2) * r * Math.cos(a)).toFixed(1)},${(h / 2 + (h / 2) * r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
};

const Shape: React.FC<{el: El; w: number; h: number}> = ({el, w, h}) => {
  const fill = el.fill ?? '#F37335', line = el.line ?? 'none', lw = el.lineW ?? 0;
  const s = el.shape ?? 'rect';
  return (
    <svg width={w} height={h} viewBox={`${-lw} ${-lw} ${w + 2 * lw} ${h + 2 * lw}`} style={{overflow: 'visible', display: 'block'}}>
      {s === 'rect' && <rect x={0} y={0} width={w} height={h} rx={el.radius ?? 16} fill={fill} stroke={line} strokeWidth={lw} />}
      {s === 'circle' && <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={fill} stroke={line} strokeWidth={lw} />}
      {s === 'polygon' && <polygon points={polygonPts(Math.max(3, el.sides ?? 6), w, h, false)} fill={fill} stroke={line} strokeWidth={lw} strokeLinejoin="round" />}
      {s === 'star' && <polygon points={polygonPts(Math.max(3, el.sides ?? 5), w, h, true)} fill={fill} stroke={line} strokeWidth={lw} strokeLinejoin="round" />}
      {s === 'line' && <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke={el.fill ?? '#F37335'} strokeWidth={Math.max(2, lw || 8)} strokeLinecap="round" />}
      {s === 'arrow' && (() => {
        const t = Math.max(6, lw || 14), head = Math.min(w * 0.4, h * 1.2, 90);
        return <path d={`M0 ${h / 2 - t / 2} H${w - head} V${h / 2 - Math.max(t, h / 2)} L${w} ${h / 2} L${w - head} ${h / 2 + Math.max(t, h / 2)} V${h / 2 + t / 2} H0 Z`} fill={fill} stroke={line === 'none' ? undefined : line} />;
      })()}
    </svg>
  );
};

const bgCss = (el: El): React.CSSProperties => {
  const c = el.colors?.length ? el.colors : ['#F37335', '#FFD166'];
  const a = el.angle ?? 135;
  switch (el.bg ?? 'linear') {
    case 'solid': return {background: c[0]};
    case 'radial': return {background: `radial-gradient(circle at 50% 40%, ${c[0]}, ${c[1] ?? c[0]})`};
    case 'mesh': return {background: [
      `radial-gradient(at 15% 20%, ${c[0]} 0, transparent 55%)`, `radial-gradient(at 85% 15%, ${c[1] ?? c[0]} 0, transparent 55%)`,
      `radial-gradient(at 75% 85%, ${c[2] ?? c[0]} 0, transparent 55%)`, `radial-gradient(at 20% 90%, ${c[3] ?? c[1] ?? c[0]} 0, transparent 55%)`, c[4] ?? '#FFFFFF'].join(', ')};
    case 'dots': return {backgroundColor: c[1] ?? '#FFFFFF', backgroundImage: `radial-gradient(${c[0]} 18%, transparent 19%)`, backgroundSize: '48px 48px'};
    case 'grid': return {backgroundColor: c[1] ?? '#FFFFFF', backgroundImage: `linear-gradient(${c[0]} 2px, transparent 2px), linear-gradient(90deg, ${c[0]} 2px, transparent 2px)`, backgroundSize: '64px 64px'};
    case 'stripes': return {background: `repeating-linear-gradient(${a}deg, ${c[0]} 0 40px, ${c[1] ?? '#FFFFFF'} 40px 80px)`};
    default: return {background: `linear-gradient(${a}deg, ${c.join(', ')})`};
  }
};

const One: React.FC<{el: El; dur: number}> = ({el, dur}) => {
  const f = useCurrentFrame();
  const {fps, width: W, height: H} = useVideoConfig();
  const t = f / fps;
  const full = el.kind === 'background';
  const w = full ? W : el.w ?? 600, h = full ? H : el.h ?? 200;
  const k = keyAt(el.keys, t, {x: full ? W / 2 : el.x ?? W / 2, y: full ? H / 2 : el.y ?? H / 2, scale: el.scale ?? 1, rotation: el.rotation ?? 0, opacity: el.opacity ?? 1});
  const inD = Math.max(1, Math.round((el.anim?.inDur ?? 0.5) * fps)), outD = Math.max(1, Math.round((el.anim?.outDur ?? 0.4) * fps));
  const pin = Math.min(1, f / inD), pout = Math.min(1, (dur - f) / outD);
  const textAnim = ['typewriter', 'letters', 'words'];
  const A = animLook(el.anim?.in, pin, w, h);
  const B = animLook(el.anim?.out && !textAnim.includes(el.anim.out) ? el.anim.out : el.anim?.out ? 'fade' : undefined, pout, w, h);
  const L = loopLook(el.anim?.loop, t, {
    opacity: A.opacity * B.opacity, tx: A.tx + B.tx, ty: A.ty + B.ty, scale: A.scale * B.scale, rot: A.rot + B.rot, rotY: A.rotY + B.rotY,
    blur: A.blur + B.blur, clip: Math.min(A.clip, B.clip), chars: A.chars, glitch: Math.max(A.glitch, B.glitch),
  });
  const gl = L.glitch > 0 ? Math.sin(f * 12.9898) * 43758.5453 % 1 : 0;
  const glowLoop = el.anim?.loop === 'glow' ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2) : 0;
  const filters = [L.blur > 0.2 ? `blur(${L.blur.toFixed(1)}px)` : '', glowLoop ? `drop-shadow(0 0 ${(8 + 16 * glowLoop).toFixed(1)}px ${el.color ?? el.fill ?? '#FFFFFF'})` : ''].filter(Boolean).join(' ');
  const style: React.CSSProperties = {
    position: 'absolute', left: k.x - w / 2, top: k.y - h / 2, width: w, height: h,
    opacity: Math.max(0, Math.min(1, k.opacity * L.opacity)),
    transform: `translate(${(L.tx + gl * 30 * L.glitch).toFixed(1)}px, ${L.ty.toFixed(1)}px) perspective(1400px) rotateX(${el.rotX ?? 0}deg) rotateY(${((el.rotY ?? 0) + L.rotY).toFixed(1)}deg) rotate(${(k.rotation + L.rot).toFixed(2)}deg) scale(${(k.scale * L.scale).toFixed(4)})`,
    filter: filters || undefined, mixBlendMode: (el.blend as React.CSSProperties['mixBlendMode']) || undefined,
    clipPath: L.clip < 1 ? `inset(0 ${((1 - L.clip) * 100).toFixed(2)}% 0 0)` : undefined,
    display: 'flex', alignItems: 'center', justifyContent: el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
  };
  if (el.kind === 'background') return <div style={{...style, ...bgCss(el)}} />;
  if (el.kind === 'shape') return <div style={style}><Shape el={el} w={w} h={h} /></div>;
  if (el.kind === 'video') {
    if (!el.src) return null;
    const vol = el.volume ?? 1;
    return (
      <div style={{...style, overflow: 'hidden', borderRadius: el.radius ?? 24, boxShadow: '0 10px 34px rgba(0,0,0,0.35)', border: el.line && el.line !== 'none' ? `${el.lineW ?? 6}px solid ${el.line}` : undefined}}>
        <OffthreadVideo src={staticFile(el.src)} trimBefore={Math.round((el.from ?? 0) * fps)} muted={vol <= 0} volume={vol} useWebAudioApi={vol > 1} allowAmplificationDuringRender
          style={{width: '100%', height: '100%', objectFit: el.fit ?? 'cover'}} />
      </div>
    );
  }
  if (el.kind === 'image') {
    if (!el.src) return null;
    // Tint: every solid pixel takes the tint colour (an icon or logo in one colour), via an SVG filter.
    const tid = `tint-${(el.tint ?? '').replace(/[^0-9a-z]/gi, '')}`;
    return (
      <div style={style}>
        {el.tint && (
          <svg width="0" height="0" style={{position: 'absolute'}}>
            <filter id={tid} colorInterpolationFilters="sRGB"><feFlood floodColor={el.tint} /><feComposite in2="SourceAlpha" operator="in" /></filter>
          </svg>
        )}
        <Img src={staticFile(el.src)} style={{width: '100%', height: '100%', objectFit: el.fit ?? 'contain', filter: el.tint ? `url(#${tid})` : undefined}} />
      </div>
    );
  }
  // text / emoji
  const how = textAnim.includes(el.anim?.in ?? '') ? el.anim!.in : undefined;
  const text = (el.upper ? (el.text ?? '').toUpperCase() : el.text ?? '');
  const grad = el.gradient && el.kind === 'text'
    ? {backgroundImage: `linear-gradient(${el.gradient.angle ?? 90}deg, ${el.gradient.from ?? '#F37335'}, ${el.gradient.to ?? '#FFD166'})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} as React.CSSProperties
    : {};
  const shadow = el.shadow ? `${el.shadow.x ?? 0}px ${el.shadow.y ?? 4}px ${el.shadow.blur ?? 12}px ${el.shadow.color ?? 'rgba(0,0,0,0.5)'}` : undefined;
  const glitchShadow = L.glitch > 0 ? `${(gl * 8).toFixed(1)}px 0 #FF004D, ${(-gl * 8).toFixed(1)}px 0 #00E5FF` : undefined;
  return (
    <div style={style}>
      <div style={{
        fontFamily: el.kind === 'emoji' ? EMOJI_FONT : el.font ? `"${el.font}", Lato, sans-serif` : 'Lato, sans-serif',
        fontSize: el.size ?? (el.kind === 'emoji' ? 160 : 72), fontWeight: el.weight ?? 800, fontStyle: el.italic ? 'italic' : 'normal',
        color: el.color ?? '#FFFFFF', textAlign: el.align ?? 'center', letterSpacing: el.letter ?? 0, lineHeight: el.lineH ?? 1.15,
        WebkitTextStroke: el.stroke?.width ? `${el.stroke.width}px ${el.stroke.color ?? '#000000'}` : undefined,
        textShadow: [shadow, glitchShadow].filter(Boolean).join(', ') || undefined,
        background: el.box ? el.box.color ?? '#000000' : undefined, borderRadius: el.box?.radius ?? 12, padding: el.box ? el.box.pad ?? 18 : 0,
        whiteSpace: 'pre-wrap', maxWidth: w, ...grad,
      }}>
        <Reveal text={text} how={how} p={how ? Math.min(1, f / inD) : 1} t={t} loop={el.anim?.loop} gs={grad} />
      </div>
    </div>
  );
};

// All elements, lowest layer first (later ones are drawn on top).
export const Elements: React.FC<{items?: El[] | null}> = ({items}) => {
  const {fps} = useVideoConfig();
  if (!items?.length) return null;
  const order = items.map((el, i) => ({el, i})).sort((a, b) => (a.el.layer ?? 0) - (b.el.layer ?? 0) || a.i - b.i);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {order.map(({el, i}) => {
        const from = Math.round(el.start * fps), dur = Math.max(1, Math.round((el.end - el.start) * fps));
        return <Sequence key={i} from={from} durationInFrames={dur}><One el={el} dur={dur} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
