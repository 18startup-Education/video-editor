import React from 'react';
import {AbsoluteFill, Freeze, OffthreadVideo, Img, Sequence, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont as loadLatoWB} from '@remotion/google-fonts/Lato';
import {loadFont as loadHand} from '@remotion/google-fonts/PatrickHand';
import {C, Person, PersonProps, Laptop, Phone, HeartBubble, SpeechDots, ThoughtScribble, QMark, Flag, Road, Rocket, AlarmClock, Cab, Office, Meeting, House, Shoe, Shop, Notebook, Tick, Cross, Bulb, TV, Podium, Newspaper} from './wb/Illustrations';
import {MoneyBag, Coins, RupeeCoin, Gear, Book, Car, Tree, Snake, Mini, MiniProps, Scale} from './wb/OrientationArt';
import {Bus, F1, Wheel, Stopwatch, Chip, Play, Ambulance, Medkit, Heart, Badge, Star, Plaster, Bank, Pie, GoldBar, Jewel, Trend, Palette, Calculator, Crack, Cape, Handshake, Tile} from './wb/InvestorArt';
import {Ruler, Train, Plane, Cotton, Steel, Couch, Nested, Engine} from './wb/ValidationArt';
import {Shield, Hourglass, Megaphone, Magnifier, Castle, Copy, Scooter, Times} from './wb/Validation2Art';
import {Mic, Stage, Door, Deck, VideoCall, Hero, Robot, Memory, Chick, Gauge} from './wb/TestimonialArt';
import {Stick, ProductBox, StickProps, Skateboard, Bicycle} from './wb/StickArt';

const {fontFamily: HAND} = loadHand('normal', {weights: ['400'], subsets: ['latin']});
const {fontFamily: LATO_WB} = loadLatoWB('normal', {weights: ['700', '900'], subsets: ['latin']});
// Whiteboard lettering: Patrick Hand (older videos) or Lato bold (`font: 'lato'` on the scene).
const FontCtx = React.createContext<{family: string; weight: number; scale: number}>({family: HAND, weight: 400, scale: 1});

// Brand palette only: box fill + outline/text ink.
const PAL = {
  white: {fill: C.white, ink: C.black},
  yellow: {fill: C.yellow, ink: C.black},
  orange: {fill: C.orange, ink: C.black},
  ink: {fill: C.white, ink: C.black},
  grey: {fill: C.white, ink: C.grey},
  accent: {fill: C.white, ink: C.orange},
} as const;
type Col = keyof typeof PAL;

// All `at` values are seconds on the OUTPUT timeline (same as the rest of edit.json).
export type WBNode = {text: string; sub?: string; x: number; y: number; w: number; h: number; color: Col; at: number; shape?: 'box' | 'circle'; size?: number};
export type WBArrow = {from: [number, number]; to: [number, number]; at: number; color?: Col; bend?: number; dur?: number};
export type WBText = {text: string; x: number; y: number; at: number; size?: number; color?: Col; underline?: Col; caps?: boolean; swash?: boolean; swashColor?: 'yellow' | 'orange'};
// Screenshot pinned on the whiteboard: hand-drawn frame draws on, image eases in; `out` = time it dissolves away.
export type WBShot = {src: string; x: number; y: number; w: number; h: number; at: number; out?: number; rot?: number; video?: boolean; videoAt?: number}; // video: muted clip, its frame 0 plays at videoAt (output s)
// Orange hand-drawn ring around a spot (canvas px), drawn on at `at`, gone at `out`.
export type WBRing = {x: number; y: number; w: number; h: number; at: number; out?: number; shape?: 'ring' | 'box'};
export type WBAccent = {x: number; y: number; at: number; color?: Col; angle?: number; spread?: number};
export type WBArt =
  | ({kind: 'person'} & Omit<PersonProps, 't'>)
  | {kind: 'laptop' | 'phone' | 'heart' | 'speech' | 'thought' | 'flag' | 'rocket' | 'alarm' | 'cab' | 'office' | 'meeting' | 'house' | 'shop' | 'notebook' | 'tick' | 'cross' | 'bulb' | 'tv' | 'podium' | 'newspaper'; x: number; y: number; s?: number; at: number}
  | {kind: 'shoe'; x: number; y: number; s?: number; at: number; pain?: number}
  | {kind: 'q'; x: number; y: number; s?: number; at: number; rot?: number}
  | {kind: 'road'; d: string; at: number; dur?: number}
  | {kind: 'bag' | 'coin' | 'gear' | 'book' | 'car' | 'tree' | 'snake'; x: number; y: number; s?: number; at: number; flip?: boolean}
  | {kind: 'coins'; x: number; y: number; s?: number; at: number; n?: number}
  | ({kind: 'mini'} & Omit<MiniProps, 't'>)
  | {kind: 'bus' | 'f1' | 'wheel' | 'stopwatch' | 'chip' | 'play' | 'ambulance' | 'medkit' | 'star' | 'plaster' | 'bank' | 'pie' | 'goldbar' | 'jewel' | 'palette' | 'calculator' | 'crack' | 'cape' | 'handshake'; x: number; y: number; s?: number; at: number}
  | {kind: 'heart2'; x: number; y: number; s?: number; at: number; crack?: boolean}
  | {kind: 'badge'; x: number; y: number; s?: number; at: number; color?: 'yellow' | 'orange'}
  | {kind: 'trend'; x: number; y: number; s?: number; at: number; down?: boolean}
  | {kind: 'ruler' | 'train' | 'cotton' | 'steel' | 'couch' | 'engine'; x: number; y: number; s?: number; at: number}
  | {kind: 'plane'; x: number; y: number; s?: number; at: number; jet?: boolean}
  | {kind: 'mic' | 'hero' | 'stage' | 'door' | 'deck' | 'videocall' | 'shield' | 'hourglass' | 'megaphone' | 'magnifier' | 'castle' | 'copy' | 'scooter' | 'times' | 'robot' | 'memory' | 'chick' | 'gauge'; x: number; y: number; s?: number; at: number}
  | ({kind: 'stick'} & Omit<StickProps, 't'>)
  | {kind: 'productbox'; x: number; y: number; s?: number; at: number; basic?: boolean}
  | {kind: 'skateboard' | 'bicycle'; x: number; y: number; s?: number; at: number}
  | {kind: 'nested'; x: number; y: number; s?: number; at: number; samAt?: number; somAt?: number}
  | {kind: 'tile'; x: number; y: number; s?: number; at: number; fill?: 'white' | 'yellow' | 'orange' | 'grey'}
  | {kind: 'scale'; x: number; y: number; s?: number; at: number; tilt?: number; tiltAt?: number; left?: {text: string; at: number}[]; right?: {text: string; at: number}[]};
export type WhiteboardProps = {
  start: number; end: number;
  src: string; // speaker clip for the round picture-in-picture
  noPip?: boolean; // true = pure whiteboard, no speaker circle
  full?: boolean; // reel layout: this scene covers the whole frame (end card), not just the top area
  font?: 'hand' | 'lato'; // lettering font (default hand)
  pipHolds?: [number, number, number][]; // [from, to, holdAt] output seconds: show the frame at holdAt instead (source glitches)
  pipScale?: number; pipCx?: number; pipCy?: number; // speaker circle framing: scale + source point at the circle centre (defaults 0.42, 960, 560)
  srcOffset?: number; // source time minus output time (0 when the cut starts at 0)
  fadeIn?: number; fadeOut?: number; // frames (default 8); 0 = no fade. Back-to-back scenes: incoming fadeIn 0, outgoing overlaps it and fades out on top (dissolve on white, speaker never shows)
  nodes: WBNode[]; arrows: WBArrow[]; texts: WBText[]; accents?: WBAccent[]; art?: WBArt[]; shots?: WBShot[]; rings?: WBRing[];
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const prog = (t: number, at: number, dur: number) => EASE(clamp01((t - at) / dur));
const writeDur = (s: string) => Math.min(1.3, 0.12 + s.length * 0.045);

// Hand-drawn wobble on every stroke.
const SketchFilter: React.FC = () => (
  // userSpaceOnUse region: perfectly straight strokes have a zero-width bbox and would vanish otherwise
  <filter id="wb-sketch" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
    <feDisplacementMap in="SourceGraphic" scale="3.2" />
  </filter>
);

const roundRect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx},${cy} A${rx},${ry} 0 1,1 ${cx + rx},${cy} A${rx},${ry} 0 1,1 ${cx - rx},${cy - 2}`;

// Text that writes itself on left-to-right with a pen tip riding the edge.
const WriteOn: React.FC<{text: string; t: number; at: number; size: number; color: string; center?: boolean; caps?: boolean}> = ({text, t, at, size, color, center, caps}) => {
  const F = React.useContext(FontCtx);
  const p = clamp01((t - at) / writeDur(text));
  const lines = text.split('\n');
  return (
    <div style={{position: 'relative', display: 'inline-block', fontFamily: F.family, fontWeight: F.weight, fontSize: size * F.scale, lineHeight: 1.12, color, textAlign: center ? 'center' : 'left', whiteSpace: 'pre', letterSpacing: caps ? 1.5 : 0.3, textTransform: caps ? 'uppercase' : 'none'}}>
      <div style={{clipPath: `inset(-10% ${((1 - p) * 100).toFixed(2)}% -10% -2%)`}}>
        {lines.map((l, i) => <div key={i}>{l}</div>)}
      </div>
      {p > 0 && p < 1 && <div style={{position: 'absolute', top: '8%', bottom: '8%', left: `${(p * 100).toFixed(2)}%`, width: 3, borderRadius: 2, background: color, opacity: 0.55}} />}
    </div>
  );
};

const Node: React.FC<{n: WBNode; t: number}> = ({n, t}) => {
  const c = PAL[n.color];
  const outline = prog(t, n.at, 0.45);
  const fill = OUT(clamp01((t - n.at - 0.32) / 0.3));
  if (t < n.at) return null;
  const circle = n.shape === 'circle';
  const d = circle ? ellipse(n.x + n.w / 2, n.y + n.h / 2, n.w / 2, n.h / 2) : roundRect(n.x, n.y, n.w, n.h, 22);
  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
        <path d={d} fill={c.fill} fillOpacity={fill} stroke="none" />
        <path d={d} fill="none" stroke={c.ink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - outline} filter="url(#wb-sketch)" />
      </svg>
      {n.text && (
        <div style={{position: 'absolute', left: n.x, top: n.y, width: n.w, height: n.h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
          <WriteOn text={n.text} t={t} at={n.at + 0.3} size={n.size ?? 46} color={C.black} center />
          {n.sub && <WriteOn text={n.sub} t={t} at={n.at + 0.3 + writeDur(n.text)} size={(n.size ?? 46) * 0.7} color={C.grey} center />}
        </div>
      )}
    </>
  );
};

const Arrow: React.FC<{a: WBArrow; t: number}> = ({a, t}) => {
  const [x1, y1] = a.from;
  const [x2, y2] = a.to;
  const bend = a.bend ?? 0;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend;
  const my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const p = prog(t, a.at, a.dur ?? 0.55);
  const head = clamp01((p - 0.82) / 0.18);
  const ang = Math.atan2(y2 - my, x2 - mx);
  const L = 24;
  const h1 = [x2 - L * Math.cos(ang - 0.5), y2 - L * Math.sin(ang - 0.5)];
  const h2 = [x2 - L * Math.cos(ang + 0.5), y2 - L * Math.sin(ang + 0.5)];
  const ink = PAL[a.color ?? 'ink'].ink;
  if (t < a.at) return null;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
      <g filter="url(#wb-sketch)" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        <path d={`M${h1[0]},${h1[1]} L${x2},${y2} L${h2[0]},${h2[1]}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - head} />
      </g>
    </svg>
  );
};

// Label: optional yellow highlighter swash swipes in behind the words first, then the text writes on.
const Label: React.FC<{x: WBText; t: number}> = ({x, t}) => {
  if (t < x.at) return null;
  const size = x.size ?? 44;
  const ink = PAL[x.color ?? 'ink'].ink;
  const sw = x.swash ? 0.3 : 0;
  const swP = OUT(clamp01((t - x.at) / 0.35));
  const u = prog(t, x.at + sw + writeDur(x.text), 0.4);
  return (
    <div style={{position: 'absolute', left: x.x, top: x.y}}>
      {x.swash && <div style={{position: 'absolute', left: -14, right: -18, top: '18%', bottom: '4%', background: x.swashColor === 'orange' ? C.orange : C.yellow, borderRadius: '14px 22px 18px 12px', transform: `rotate(-0.8deg) scaleX(${swP.toFixed(3)})`, transformOrigin: 'left center'}} />}
      <div style={{position: 'relative'}}><WriteOn text={x.text} t={t} at={x.at + sw} size={size} color={ink} caps={x.caps} /></div>
      {x.underline && (
        <svg style={{position: 'absolute', left: 0, top: '96%', overflow: 'visible'}} width="100%" height="18" viewBox="0 0 700 18" preserveAspectRatio="none">
          <path d="M4,9 C 120,3 240,15 360,7 S 600,5 696,9" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - u}
            stroke={PAL[x.underline].ink} strokeWidth={6} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
};

const Shot: React.FC<{x: WBShot; t: number; start: number}> = ({x, t, start}) => {
  const {fps} = useVideoConfig();
  if (t < x.at) return null;
  const o = x.out !== undefined ? 1 - EASE(clamp01((t - x.out) / 0.4)) : 1;
  if (o <= 0) return null;
  const frame = prog(t, x.at, 0.5);
  const img = OUT(clamp01((t - x.at - 0.25) / 0.5));
  const pad = 14;
  const d = roundRect(-pad, -pad, x.w + 2 * pad, x.h + 2 * pad, 18);
  return (
    <div style={{position: 'absolute', left: x.x, top: x.y, width: x.w, height: x.h, opacity: o, transform: `rotate(${x.rot ?? 0}deg)`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 8, overflow: 'hidden', opacity: img, transform: `scale(${(0.97 + 0.03 * img).toFixed(4)})`, boxShadow: '0 10px 30px rgba(0,0,0,0.12)'}}>
        {x.video ? (() => {
          const st = {width: '100%', height: '100%', objectFit: 'cover' as const, display: 'block'};
          const v0 = x.videoAt ?? x.at;
          return t < v0
            ? <Freeze frame={0}><OffthreadVideo src={staticFile(x.src)} muted style={st} /></Freeze>
            : <Sequence from={Math.round((v0 - start) * fps)} layout="none"><OffthreadVideo src={staticFile(x.src)} muted style={st} /></Sequence>;
        })() : <Img src={staticFile(x.src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />}
      </div>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={x.w} height={x.h}>
        <path d={d} fill="none" stroke={C.black} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - frame} filter="url(#wb-sketch)" />
      </svg>
    </div>
  );
};

const Ring: React.FC<{r: WBRing; t: number}> = ({r, t}) => {
  if (t < r.at) return null;
  const o = r.out !== undefined ? 1 - EASE(clamp01((t - r.out) / 0.3)) : 1;
  if (o <= 0) return null;
  const p = prog(t, r.at, 0.55);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  // marker loop: one ellipse pass plus a short overshoot (~400 deg), drawn as a polyline
  const rx = r.w / 2, ry = r.h / 2;
  const pts: string[] = [];
  for (let k = 0; k <= 60; k++) {
    const th = (-100 + (k / 60) * 400) * Math.PI / 180;
    const grow = 1 + 0.06 * (k / 60);
    pts.push(`${(cx + Math.cos(th) * rx * grow).toFixed(1)},${(cy + Math.sin(th) * ry * grow).toFixed(1)}`);
  }
  const d = r.shape === 'box' ? roundRect(r.x, r.y, r.w, r.h, 12) : 'M' + pts.join(' L');
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: o}} width="1920" height="1080">
      <path d={d} fill="none" stroke={C.orange} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#wb-sketch)" />
    </svg>
  );
};

// Three short rays that burst in over ~3 frames.
const Accent: React.FC<{a: WBAccent; t: number; fps: number}> = ({a, t, fps}) => {
  if (t < a.at) return null;
  const f = (t - a.at) * fps;
  const s = f < 3 ? f / 3 * 1.18 : f < 6 ? 1.18 - (f - 3) / 3 * 0.18 : 1;
  const ink = PAL[a.color ?? 'accent'].ink;
  const base = a.angle ?? -90;
  const spread = a.spread ?? 32;
  return (
    <svg style={{position: 'absolute', left: a.x - 60, top: a.y - 60, overflow: 'visible', transform: `scale(${s.toFixed(3)})`, transformOrigin: '60px 60px'}} width="120" height="120">
      {[-1, 0, 1].map((k) => {
        const r = ((base + k * spread) * Math.PI) / 180;
        return <line key={k} x1={60 + Math.cos(r) * 22} y1={60 + Math.sin(r) * 22} x2={60 + Math.cos(r) * 50} y2={60 + Math.sin(r) * 50} stroke={ink} strokeWidth={6} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const Art: React.FC<{a: WBArt; t: number}> = ({a, t}) => {
  const F = React.useContext(FontCtx);
  switch (a.kind) {
    case 'person': return <Person {...a} t={t} />;
    case 'laptop': return <Laptop {...a} t={t} />;
    case 'phone': return <Phone {...a} t={t} />;
    case 'heart': return <HeartBubble {...a} t={t} />;
    case 'speech': return <SpeechDots {...a} t={t} />;
    case 'thought': return <ThoughtScribble {...a} t={t} />;
    case 'flag': return <Flag {...a} t={t} />;
    case 'rocket': return <Rocket {...a} t={t} />;
    case 'alarm': return <AlarmClock {...a} t={t} />;
    case 'cab': return <Cab {...a} t={t} />;
    case 'office': return <Office {...a} t={t} />;
    case 'meeting': return <Meeting {...a} t={t} />;
    case 'house': return <House {...a} t={t} />;
    case 'shoe': return <Shoe {...a} t={t} />;
    case 'shop': return <Shop {...a} t={t} />;
    case 'notebook': return <Notebook {...a} t={t} />;
    case 'tick': return <Tick {...a} t={t} />;
    case 'cross': return <Cross {...a} t={t} />;
    case 'bulb': return <Bulb {...a} t={t} />;
    case 'tv': return <TV {...a} t={t} />;
    case 'podium': return <Podium {...a} t={t} />;
    case 'newspaper': return <Newspaper {...a} t={t} />;
    case 'q': return <QMark {...a} t={t} font={F.family} />;
    case 'road': return <Road d={a.d} at={a.at} dur={a.dur} t={t} />;
    case 'bag': return <MoneyBag {...a} t={t} />;
    case 'coins': return <Coins {...a} t={t} />;
    case 'coin': return <RupeeCoin {...a} t={t} />;
    case 'gear': return <Gear {...a} t={t} />;
    case 'book': return <Book {...a} t={t} />;
    case 'car': return <Car {...a} t={t} />;
    case 'tree': return <Tree {...a} t={t} />;
    case 'snake': return <Snake {...a} t={t} />;
    case 'mini': return <Mini {...a} t={t} />;
    case 'scale': return <Scale {...a} t={t} font={F.family} />;
    case 'bus': return <Bus {...a} t={t} />;
    case 'f1': return <F1 {...a} t={t} />;
    case 'wheel': return <Wheel {...a} t={t} />;
    case 'stopwatch': return <Stopwatch {...a} t={t} />;
    case 'chip': return <Chip {...a} t={t} />;
    case 'play': return <Play {...a} t={t} />;
    case 'ambulance': return <Ambulance {...a} t={t} />;
    case 'medkit': return <Medkit {...a} t={t} />;
    case 'heart2': return <Heart {...a} t={t} />;
    case 'badge': return <Badge {...a} t={t} />;
    case 'star': return <Star {...a} t={t} />;
    case 'plaster': return <Plaster {...a} t={t} />;
    case 'bank': return <Bank {...a} t={t} />;
    case 'pie': return <Pie {...a} t={t} />;
    case 'goldbar': return <GoldBar {...a} t={t} />;
    case 'jewel': return <Jewel {...a} t={t} />;
    case 'trend': return <Trend {...a} t={t} />;
    case 'palette': return <Palette {...a} t={t} />;
    case 'calculator': return <Calculator {...a} t={t} />;
    case 'crack': return <Crack {...a} t={t} />;
    case 'cape': return <Cape {...a} t={t} />;
    case 'handshake': return <Handshake {...a} t={t} />;
    case 'tile': return <Tile {...a} t={t} />;
    case 'ruler': return <Ruler {...a} t={t} />;
    case 'train': return <Train {...a} t={t} />;
    case 'plane': return <Plane {...a} t={t} />;
    case 'cotton': return <Cotton {...a} t={t} />;
    case 'steel': return <Steel {...a} t={t} />;
    case 'couch': return <Couch {...a} t={t} />;
    case 'nested': return <Nested {...a} t={t} />;
    case 'engine': return <Engine {...a} t={t} />;
    case 'shield': return <Shield {...a} t={t} />;
    case 'hourglass': return <Hourglass {...a} t={t} />;
    case 'megaphone': return <Megaphone {...a} t={t} />;
    case 'magnifier': return <Magnifier {...a} t={t} />;
    case 'castle': return <Castle {...a} t={t} />;
    case 'copy': return <Copy {...a} t={t} />;
    case 'scooter': return <Scooter {...a} t={t} />;
    case 'times': return <Times {...a} t={t} />;
    case 'mic': return <Mic {...a} t={t} />;
    case 'robot': return <Robot {...a} t={t} />;
    case 'memory': return <Memory {...a} t={t} />;
    case 'chick': return <Chick {...a} t={t} />;
    case 'gauge': return <Gauge {...a} t={t} />;
    case 'door': return <Door {...a} t={t} />;
    case 'deck': return <Deck {...a} t={t} />;
    case 'videocall': return <VideoCall {...a} t={t} />;
    case 'stage': return <Stage {...a} t={t} />;
    case 'hero': return <Hero {...a} t={t} />;
    case 'stick': return <Stick {...a} t={t} />;
    case 'productbox': return <ProductBox {...a} t={t} />;
    case 'skateboard': return <Skateboard {...a} t={t} />;
    case 'bicycle': return <Bicycle {...a} t={t} />;
  }
};

export const Whiteboard: React.FC<{x: WhiteboardProps; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = x.start + f / fps; // absolute output time
  const fi = x.fadeIn ?? 8;
  const fo = x.fadeOut ?? 8;
  const a = Math.min(fi > 0 ? EASE(clamp01(f / fi)) : 1, fo > 0 ? EASE(clamp01((dur - f) / fo)) : 1);
  // Round speaker frame: whole source frame scaled to 0.42 so head-to-hands fits inside the circle.
  const pip = 440;
  const s = x.pipScale ?? 0.42;
  const pcx = x.pipCx ?? 960, pcy = x.pipCy ?? 560;
  const roads = (x.art ?? []).filter((r) => r.kind === 'road');
  const rest = (x.art ?? []).filter((r) => r.kind !== 'road');
  const fontVal = x.font === 'lato' ? {family: LATO_WB, weight: 700, scale: 0.9} : {family: HAND, weight: 400, scale: 1};
  return (
    <FontCtx.Provider value={fontVal}>
    <AbsoluteFill style={{opacity: a}}>
      <AbsoluteFill style={{background: C.white}} />
      <svg width="0" height="0" style={{position: 'absolute'}}><SketchFilter /></svg>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">{roads.map((r, i) => <Art key={'r' + i} a={r} t={t} />)}</svg>
      {x.arrows.map((ar, i) => <Arrow key={'a' + i} a={ar} t={t} />)}
      {(x.shots ?? []).map((sh, i) => <Shot key={'s' + i} x={sh} t={t} start={x.start} />)}
      {x.nodes.map((n, i) => <Node key={'n' + i} n={n} t={t} />)}
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">{rest.map((r, i) => { const out = (r as {out?: number}).out; const o = out !== undefined ? 1 - EASE(clamp01((t - out) / 0.4)) : 1; return o > 0 ? <g key={'p' + i} opacity={o}><Art a={r} t={t} /></g> : null; })}</svg>
      {x.texts.map((tx, i) => <Label key={'x' + i} x={tx} t={t} />)}
      {(x.rings ?? []).map((r, i) => <Ring key={'g' + i} r={r} t={t} />)}
      {(x.accents ?? []).map((ac, i) => <Accent key={'c' + i} a={ac} t={t} fps={fps} />)}
      {!x.noPip && <div style={{position: 'absolute', right: 40, bottom: 40, width: pip, height: pip, borderRadius: '50%', overflow: 'hidden', border: `6px solid ${C.black}`, background: C.black}}>
        {(() => {
          const v = <OffthreadVideo src={staticFile(x.src)} muted startFrom={Math.round((x.start + (x.srcOffset ?? 0)) * fps)}
            style={{position: 'absolute', width: 1920 * s, height: 1080 * s, left: pip / 2 - pcx * s, top: pip / 2 - pcy * s, maxWidth: 'none'}} />;
          const h = (x.pipHolds ?? []).find((q) => t >= q[0] && t < q[1]);
          return h ? <Freeze frame={Math.max(0, Math.round((h[2] - x.start) * fps))}>{v}</Freeze> : v;
        })()}
      </div>}
    </AbsoluteFill>
    </FontCtx.Provider>
  );
};

// Split-screen opener: a white whiteboard panel slides in over the LEFT half while the speaker layer
// slides right (Edit.tsx shifts the base video by sp * width/4). Title wraps to lines that write on over swashes.
export type SplitIntroProps = {start: number; end: number; lines: string[]; at?: number; inDur?: number; outDur?: number; size?: number; qmarks?: boolean;
  sub?: {text: string; at: number; size?: number; color?: 'ink' | 'grey' | 'accent'}[]}; // sub = smaller lines written under the title (e.g. speaker name + role instead of a lower-third card)
export const splitProgress = (x: SplitIntroProps | undefined, t: number) => {
  if (!x) return 0;
  return Math.min(EASE(clamp01((t - x.start) / (x.inDur ?? 0.7))), EASE(clamp01((x.end - t) / (x.outDur ?? 0.7))));
};
export const SplitTitle: React.FC<{x: SplitIntroProps}> = ({x}) => {
  const f = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = x.start + f / fps;
  const sp = splitProgress(x, t);
  const pw = width / 2;
  const size = x.size ?? 96;
  const at0 = x.at ?? x.start + 0.5;
  return (
    <FontCtx.Provider value={{family: LATO_WB, weight: 700, scale: 0.9}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: pw, height, background: C.white, transform: `translate3d(${(-pw * (1 - sp)).toFixed(2)}px,0,0)`, boxShadow: '12px 0 40px rgba(0,0,0,0.18)', overflow: 'hidden'}}>
      <svg width="0" height="0" style={{position: 'absolute'}}><SketchFilter /></svg>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={pw} height={height}>
        <Bulb x={pw / 2 - 70} y={190} s={1.05} at={x.start + 0.25} t={t} />
        {x.qmarks !== false && <>
        <QMark x={pw / 2 - 190} y={330} s={1.1} at={at0 + 1.1} t={t} font={HAND} rot={-12} />
        <QMark x={pw / 2 + 190} y={320} s={1.1} at={at0 + 1.3} t={t} font={HAND} rot={14} />
        </>}
      </svg>
      <div style={{position: 'absolute', left: 0, width: pw, top: 470, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
        {x.lines.map((l, i) => {
          const la = at0 + i * 0.75;
          const swP = OUT(clamp01((t - la) / 0.35));
          return (
            <div key={i} style={{position: 'relative'}}>
              <div style={{position: 'absolute', left: -18, right: -22, top: '18%', bottom: '2%', background: i % 2 ? C.orange : C.yellow, borderRadius: '16px 24px 20px 14px', transform: `rotate(-0.8deg) scaleX(${swP.toFixed(3)})`, transformOrigin: 'left center'}} />
              <div style={{position: 'relative'}}><WriteOn text={l} t={t} at={la + 0.25} size={size} color={C.black} /></div>
            </div>
          );
        })}
        {(x.sub ?? []).map((u, i) => (
          <div key={'s' + i} style={{position: 'relative', marginTop: i === 0 ? 36 : 0}}><WriteOn text={u.text} t={t} at={u.at} size={u.size ?? 44} color={PAL[u.color ?? 'ink'].ink} /></div>
        ))}
      </div>
    </div>
    </FontCtx.Provider>
  );
};
