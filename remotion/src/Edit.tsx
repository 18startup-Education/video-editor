import React from 'react';
import {AbsoluteFill, Audio, Sequence, OffthreadVideo, Img, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont as loadLato} from '@remotion/google-fonts/Lato';
import {fadeGain} from './fade';
import {Grade, gradeTables} from './grade';
import {Transition, TransitionLayer, trFrames} from './transition';
import {El, Elements} from './elements';
import {Fx, FxWrap} from './effects';
export type {Fx} from './effects';
// A sound on the second audio track (A2): placed anywhere, its own volume, fades and effects.
type Sound = {src: string; start: number; end: number; from?: number; volume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null};
import {Whiteboard, WhiteboardProps, SplitTitle, SplitIntroProps, splitProgress} from './Whiteboard';

type T = {start: number; end: number; fx?: Fx}; // seconds on the OUTPUT timeline
// Per-element adjustments from the Video Editor's Edit tab (effects.tsx): move, scale, opacity,
// rotation, 3D tilt, crop, blur / sharpen / glow, chroma key, blend mode and keyframes.
const fxOf = (x: unknown): Fx | undefined => (x && typeof x === 'object' ? (x as {fx?: Fx}).fx : undefined);
// A Sequence whose content takes the element's adjustments.
const FSeq: React.FC<{f?: Fx; from: number; durationInFrames?: number; children: React.ReactNode}> = ({f, children, ...rest}) => (
  <Sequence {...rest}><FxWrap f={f}>{children}</FxWrap></Sequence>
);
type StatCardProps = T & {value: number; label: string; chip?: string; chipAt?: number; countFrom?: number; countTo?: number; suffix?: string; plus?: boolean; viz?: 'people' | 'ring'; side?: 'left' | 'right'};
type ListIcon = 'coin' | 'clock' | 'bolt' | 'users' | 'baby' | 'cap' | 'target' | 'box' | 'x' | 'search' | 'eye' | 'sparkle' | 'chart' | 'phone' | 'rocket' | 'link' | 'star' | 'check' | 'shield';
type ListItem = {text: string; icon: ListIcon; at: number; level?: number; fs?: number; hl?: boolean}; // hl = highlighter swash behind the text (alternates yellow / orange by row)
type TamBoardProps = T & {
  vars: {key: string; title: string; sub: string; at: number}[];
  circles: {key: 'tam' | 'sam' | 'som'; tag: string; letter: string; name: string; expr: string; at: number; nameAt: number}[];
  formulas: {label: 'TAM' | 'SAM' | 'SOM'; expr: string; at: number}[];
  examples?: {text: string; color: 'tam' | 'sam' | 'som'; at: number}[];
  center?: boolean; scale?: number; static?: boolean;
};
type SlideProps = T & {text?: string; img?: string; logo?: string; fadeIn?: number; fadeOut?: number};
export type EditProps = {
  project: string; format: '9:16' | '16:9'; fps: number; durationInFrames: number;
  introPreroll?: number; // seconds of slide time before the first segment starts
  segments: {src: string; from: number; to: number; fx?: Fx; volume?: number; grade?: EditProps['grade']; transition?: Transition | null; speed?: number}[]; // speed: 0.25..4, 1 = as recorded // grade: this cut's own colour grade (else the edit's grade) // source cuts, played back-to-back (volume 1 = as recorded)
  zooms: (T & {scale?: number; ramp?: number})[]; // ramp = seconds to ease in/out (default 0.6)
  captions: (T & {text: string; highlight?: boolean})[];
  captionSize?: number; // caption font px (default 44 landscape / 64 portrait)
  captionRight?: number; // keep captions centred in the area left of this right margin (e.g. clear of the speaker circle)
  highlights: (T & {text: string})[];
  titles: (T & {text: string})[];
  lowerThirds: (T & {name: string; role?: string; bottom?: number})[]; // bottom = px from frame bottom
  broll?: (T & {src: string; kind?: 'video' | 'photo'; from?: number; zoom?: number; fade?: number})[]; // full-frame cutaways, dissolve in/out (fade frames)
  splitScreens: (T & {src: string})[];
  cards: (T & {text: string; slot?: number; side?: 'left' | 'right' | 'bottom'; top?: number; strike?: number; bottom?: number})[]; // side 'bottom' = centred in the caption area // yellow labels stacked top-left; slot = vertical position; strike = seconds after start to strike it through
  defCards?: (T & {title: string; sub: string; icon: ListIcon; top?: number})[]; // big icon + title + one-line definition, right side
  pip?: {start: number; end: number; x: number; y: number; w: number; h: number; radius?: number; focusX?: number; blobs?: boolean}; // speaker shrinks to a rounded frame over a white background
  listCards: (T & {items: ListItem[]; side?: 'left' | 'right'; top?: number; rx?: number; w?: number})[]; // stacked rows, each revealed at its own time (seconds from start); level draws a fill bar
  columnFocus?: (T & {src: string; left?: number; top?: number; h?: number; focus: {at: number; y0: number; y1: number}[]})[]; // real canvas column with a moving outline (y0/y1 = fractions of image height)
  statCards: StatCardProps[]; // animated number card (count-up + icons)
  screenshots: (T & {src: string})[]; // tall column images rendered on the LEFT beside the speaker
  slides: SlideProps[]; // full-screen white slides (text and/or image)
  brandBug?: {src: string; size?: number; opacity?: number; start?: number; end?: number}; // persistent corner logo; start / end in seconds (default: the whole video)
  sfx: {at: number; src: string; volume?: number}[];
  music: {src: string; volume?: number; duckVolume?: number; fadeIn?: number; fadeOut?: number; afxFile?: string | null} | null; // fades in seconds; afxFile: with effects
  badgeCards?: (T & {text: string})[];
  tamSummary?: TamBoardProps[]; // full-frame, no speaker, static recap of the board
  tamBoard?: TamBoardProps[]; // market-size board: variable rows, nested circles, formulas
  baseZoom?: {scale: number; x?: number; y?: number}; // constant punch-in on the speaker layer only (x/y = screen-px shift)
  splitIntro?: SplitIntroProps; // opener: whiteboard title panel slides over the left half, speaker slides to the right half
  whiteboards?: WhiteboardProps[]; // full-frame hand-drawn explainer scenes with the speaker in a round PiP
  // Reel split (9:16): speaker full frame until `at`, then slides down into the bottom half over `dur` s while the
  // top half becomes the whiteboard area. seam = y of the split (px, default height/2); cropY = source row shown at
  // the top of the bottom panel (keeps the face in view); whiteboards are clipped to the top half while it is on.
  // boardH = height the whiteboard scenes were laid out for (scaled to fit seam - boardY); boardY = shift down from the top
  reel?: {at: number; dur?: number; seam?: number; cropY?: number; captionGap?: number; boardH?: number; boardY?: number};
  // Call-to-action end card: plain white frame with one static button (no write-on); a hand cursor glides in and clicks it.
  ctaCard?: {start: number; end: number; text: string; clickAt?: number; y?: number};
  cardBg?: string; // element/card background; default brand yellow, '#FFFFFF' for the white-elements style
  grade: Grade; // exposure in stops; vignette 0-1; mids lifts (+) or lowers (-) the midtones
  elements?: El[]; // text, shapes, images / SVGs, emoji, backgrounds added in the Video Editor (elements.tsx)
  sounds?: Sound[]; // the second audio track (A2)
  voiceAfxFiles?: Record<string, string>; // source file -> the same sound with the voice effects (EQ, denoise…) baked in by the bridge
  captionKaraoke?: {on?: boolean; color?: string}; // captions light up word by word as they are spoken
};

const fr = (s: number, fps: number) => Math.round(s * fps);
const {fontFamily: LATO} = loadLato('normal', {weights: ['400', '700', '900'], subsets: ['latin']});
const FONT = `${LATO}, sans-serif`;
let CARD = '#FFF392'; // set from props.cardBg at the top of Edit, read by every card component
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1); // fast start, long soft landing
const EASE_IO = Easing.bezier(0.45, 0, 0.55, 1); // sine-like in/out

// Smooth enter/exit for any element: eased slide + fade, no spring overshoot.
const Appear: React.FC<{children: React.ReactNode; dur: number; inF?: number; outF?: number; dx?: number; dy?: number; scaleFrom?: number}> = ({children, dur, inF = 10, outF = 10, dx = 0, dy = 0, scaleFrom = 1}) => {
  const f = useCurrentFrame();
  const enter = EASE_OUT(clamp01(f / inF));
  const exit = EASE_IO(clamp01((f - (dur - outF)) / outF));
  const vis = enter * (1 - exit);
  const s = scaleFrom + (1 - scaleFrom) * enter;
  return (
    <div style={{opacity: vis, transform: `translate3d(${((1 - enter) * dx).toFixed(2)}px, ${((1 - enter) * dy - exit * 6).toFixed(2)}px, 0) scale(${s.toFixed(4)})`, willChange: 'transform, opacity'}}>
      {children}
    </div>
  );
};

// Full-screen white slide with a slow, eased pan + zoom. Sub-pixel transforms on a promoted layer with
// geometricPrecision text keep glyphs from snapping to whole pixels (that snapping reads as jitter).
const SlidePanZoom: React.FC<{content: SlideProps; dur: number}> = ({content, dur}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const p = EASE_IO(clamp01(f / Math.max(1, dur)));
  const scale = 1 + 0.08 * p;
  const tx = 0 * p;
  const fi = content.fadeIn ?? 4;
  const fo = content.fadeOut ?? 4;
  const a = (fi > 0 ? clamp01(f / fi) : 1) * (fo > 0 ? clamp01((dur - f) / fo) : 1);
  return (
    <AbsoluteFill style={{background: '#FFFFFF', opacity: a, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, color: '#000'}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transform: `translate3d(${tx.toFixed(3)}px, 0px, 0) scale(${scale.toFixed(5)})`, willChange: 'transform'}}>
        {content.logo && <Img src={staticFile(content.logo)} style={{height: 110, width: 'auto', marginBottom: content.text ? -22 : 0}} />}
        {content.img && <Img src={staticFile(content.img)} style={{maxWidth: width * 0.8, maxHeight: height * 0.78, objectFit: 'contain'}} />}
        {content.text && (
          // laid out at 4x and scaled down by 0.25 so glyph outlines scale smoothly instead of snapping to pixels
          <div style={{width: 0, height: 56, position: 'relative'}}>
            <div style={{position: 'absolute', left: 0, top: '50%', transform: 'translate(-50%, -50%) scale(0.25)', whiteSpace: 'nowrap', fontSize: 184, fontWeight: 600, letterSpacing: -2, textRendering: 'geometricPrecision', WebkitFontSmoothing: 'antialiased', willChange: 'transform'}}>{content.text}</div>
          </div>
        )}
        {content.text && <div style={{marginTop: 2, height: 4, borderRadius: 2, background: '#F37335', width: 120 * EASE_OUT(clamp01(f / 24))}} />}
      </div>
    </AbsoluteFill>
  );
};

const Person: React.FC<{fill: number; size: number}> = ({fill, size}) => {
  const pop = 1 + 0.2 * Math.sin(Math.PI * clamp01(fill));
  const body = 'M4 44c0-10 7-17 16-17s16 7 16 17z';
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 40 46" style={{transform: `scale(${pop.toFixed(4)})`}}>
      <circle cx="20" cy="12" r="9" fill="rgba(0,0,0,0.13)" />
      <path d={body} fill="rgba(0,0,0,0.13)" />
      <g opacity={clamp01(fill)}>
        <circle cx="20" cy="12" r="9" fill="#F37335" />
        <path d={body} fill="#F37335" />
      </g>
    </svg>
  );
};

const CalendarIcon: React.FC = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#F37335" strokeWidth="2.6" strokeLinecap="round">
    <rect x="3.5" y="6" width="23" height="20" rx="4.5" />
    <path d="M3.5 12.5h23M10 3v6M20 3v6" />
  </svg>
);

// Minimal animated number card: count-up, then people icons (one per 10%) or a progress ring, then an optional chip.
const Ring: React.FC<{frac: number}> = ({frac}) => {
  const R = 54, C = 2 * Math.PI * R;
  return (
    <svg width="150" height="150" viewBox="0 0 150 150" fill="none">
      <circle cx="75" cy="75" r={R} stroke="rgba(0,0,0,0.12)" strokeWidth="16" />
      <circle cx="75" cy="75" r={R} stroke="#F37335" strokeWidth="16" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 75 75)" />
    </svg>
  );
};

const StatCard: React.FC<{x: StatCardProps; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = f / fps;
  const cf = x.countFrom ?? 0.4;
  const ct = x.countTo ?? 2.2;
  const p = EASE_OUT(clamp01((t - cf) / (ct - cf)));
  const count = Math.round(p * x.value);
  const chipP = EASE_OUT(clamp01((t - (x.chipAt ?? 999)) / 0.45));
  const N = 10;
  const ring = x.viz === 'ring';
  const right = x.side === 'right';
  return (
    <div style={{position: 'absolute', ...(right ? {right: 80, top: height * 0.17} : {left: 80, top: height * 0.13}), fontFamily: FONT}}>
      <Appear dur={dur} inF={14} outF={10} dx={right ? 30 : 0} dy={right ? 0 : 26} scaleFrom={0.96}>
        <div style={{width: 700, background: CARD, borderRadius: 30, padding: '30px 44px', boxShadow: '0 14px 40px rgba(0,0,0,0.22)'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div>
              <div style={{fontSize: 112, fontWeight: 800, letterSpacing: -3, lineHeight: 1, color: '#000', fontVariantNumeric: 'tabular-nums'}}>
                {count.toLocaleString('en-US')}{x.suffix ?? ''}
                {(x.plus ?? !ring) && <span style={{color: '#F37335', opacity: clamp01((p - 0.96) / 0.04)}}>+</span>}
              </div>
              <div style={{fontSize: 36, fontWeight: 600, color: '#494949', marginTop: 8}}>{x.label}</div>
            </div>
            {ring && <Ring frac={(x.value / 100) * p} />}
          </div>
          {!ring && (
            <div style={{display: 'flex', gap: 14, marginTop: 22}}>
              {Array.from({length: N}, (_, k) => <Person key={k} fill={clamp01(p * N - k)} size={44} />)}
            </div>
          )}
          {x.chip && (
            <div style={{height: chipP * 74, overflow: 'hidden'}}>
              <div style={{marginTop: 22, display: 'inline-flex', alignItems: 'center', gap: 12, background: '#fff', borderRadius: 999, padding: '10px 24px 10px 16px', fontSize: 30, fontWeight: 600, color: '#494949', opacity: chipP}}>
                {!ring && <CalendarIcon />}
                {ring && <span style={{width: 14, height: 14, borderRadius: 7, background: '#F37335', marginLeft: 6}} />}
                {x.chip}
              </div>
            </div>
          )}
        </div>
      </Appear>
    </div>
  );
};

// Full-frame cutaway: dissolves in/out over the speaker, slow eased push-in, muted.
const BRoll: React.FC<{x: T & {src: string; kind?: 'video' | 'photo'; from?: number; zoom?: number; fade?: number}; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const d = x.fade ?? 6;
  const a = Math.min(EASE_IO(clamp01(f / d)), EASE_IO(clamp01((dur - f) / d)));
  const z = 1 + (x.zoom ?? 0.04) * EASE_IO(clamp01(f / dur));
  const media: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover'};
  return (
    <AbsoluteFill style={{opacity: a, overflow: 'hidden', background: '#000'}}>
      <AbsoluteFill style={{transform: `scale(${z.toFixed(5)})`}}>
        {x.kind === 'photo' ? <Img src={staticFile(x.src)} style={media} /> : <OffthreadVideo src={staticFile(x.src)} muted startFrom={fr(x.from ?? 0, fps)} style={media} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Yellow label; with `strike`, an orange line draws across it (eased) and the text dims.
const StrikeLabel: React.FC<{text: string; strike?: number; maxWidth: number}> = ({text, strike, maxWidth}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = strike === undefined ? 0 : EASE_OUT(clamp01((f / fps - strike) / 0.45));
  return (
    <div style={{background: CARD, color: '#000', fontSize: 52, fontWeight: 800, padding: '16px 34px', borderRadius: 22, boxShadow: '0 10px 30px #0004', display: 'inline-block', maxWidth}}>
      <span style={{position: 'relative', opacity: 1 - 0.45 * k}}>
        {text}
        {strike !== undefined && <span style={{position: 'absolute', left: -6, top: '52%', height: 7, borderRadius: 4, background: '#F37335', width: `calc(${(k * 100).toFixed(2)}% + ${(12 * k).toFixed(2)}px)`}} />}
      </span>
    </div>
  );
};

const LTBar: React.FC = () => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', left: 0, top: 0, width: 10, background: '#F37335', height: `${(EASE_OUT(clamp01(f / 20)) * 100).toFixed(1)}%`}} />;
};

const RowIcon: React.FC<{kind: ListIcon}> = ({kind}) => (
  <svg width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="#F37335" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'coin' && (<><circle cx="23" cy="23" r="17" /><path d="M23 13v20M17 19c0-3 12-3 12 1s-12 2-12 6 12 4 12 1" strokeWidth="2.6" /></>)}
    {kind === 'clock' && (<><circle cx="23" cy="23" r="17" /><path d="M23 12v11l8 5" /></>)}
    {kind === 'bolt' && <path d="M26 5L11 26h10l-3 15 16-22H24z" />}
    {kind === 'users' && (<><circle cx="16" cy="16" r="6" /><circle cx="31" cy="16" r="6" /><path d="M4 38c0-7 5-11 12-11s12 4 12 11M26 28c8-1 14 3 14 10" /></>)}
    {kind === 'baby' && (<><circle cx="23" cy="20" r="14" /><circle cx="18" cy="19" r="1.6" fill="#F37335" /><circle cx="28" cy="19" r="1.6" fill="#F37335" /><path d="M17 26c3 3 9 3 12 0M23 6c2-3 5-3 6-1" /></>)}
    {kind === 'cap' && (<><path d="M23 9L3 19l20 10 20-10z" /><path d="M11 24v9c6 5 18 5 24 0v-9M43 19v12" /></>)}
    {kind === 'target' && (<><circle cx="23" cy="23" r="17" /><circle cx="23" cy="23" r="9" /><circle cx="23" cy="23" r="2" fill="#F37335" /></>)}
    {kind === 'box' && (<><path d="M23 5l15 8v18l-15 8-15-8V13z" /><path d="M8 13l15 8 15-8M23 21v18" /></>)}
    {kind === 'x' && (<><circle cx="23" cy="23" r="17" /><path d="M16 16l14 14M30 16L16 30" /></>)}
    {kind === 'shield' && (<><path d="M23 4l15 6v11c0 10-6 17-15 21C14 38 8 31 8 21V10z" /><path d="M16 23l5 5 9-10" /></>)}
    {kind === 'check' && (<><circle cx="23" cy="23" r="17" /><path d="M14 24l6 6 12-13" /></>)}
    {kind === 'search' && (<><circle cx="20" cy="20" r="11" /><path d="M29 29l10 10" /></>)}
    {kind === 'eye' && (<><path d="M3 23c6-10 14-14 20-14s14 4 20 14c-6 10-14 14-20 14S9 33 3 23z" /><circle cx="23" cy="23" r="6" /></>)}
    {kind === 'sparkle' && <path d="M23 4l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" />}
    {kind === 'star' && <path d="M23 5l5.5 11.5 12.5 1.5-9.2 8.6 2.4 12.4L23 33l-11.2 6 2.4-12.4L5 17.99 17.5 16.5z" />}
    {kind === 'chart' && (<><path d="M9 38V27M21 38V15M33 38V22" strokeWidth="5" /><path d="M4 41h38" /></>)}
    {kind === 'phone' && (<><rect x="13" y="4" width="20" height="38" rx="4" /><path d="M20 36h6" /></>)}
    {kind === 'rocket' && (<><path d="M23 4c7 5 10 13 8 22l-8 6-8-6c-2-9 1-17 8-22z" /><circle cx="23" cy="17" r="3" /><path d="M15 30l-6 8 8-3M31 30l6 8-8-3" /></>)}
    {kind === 'link' && <path d="M19 27l8-8M17 21l-4 4a6 6 0 008.5 8.5l4-4M29 25l4-4a6 6 0 00-8.5-8.5l-4 4" />}
  </svg>
);

// Rows reveal one by one; an optional bar fills to a low level = "limited". Rows grow the card (no blank band).
const ListCard: React.FC<{x: T & {items: ListItem[]; side?: 'left' | 'right'; top?: number; rx?: number; w?: number}; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = f / fps;
  const right = x.side === 'right';
  return (
    <div style={{position: 'absolute', ...(right ? {right: x.rx ?? 80, top: height * (x.top ?? 0.17)} : {left: 80, top: height * (x.top ?? 0.13)}), fontFamily: FONT}}>
      <Appear dur={dur} inF={12} outF={10} dx={right ? 30 : -30}>
        <div style={{width: x.w ?? (right ? 600 : 640), background: CARD, borderRadius: 30, padding: '10px 36px', boxShadow: '0 14px 40px rgba(0,0,0,0.22)'}}>
          {x.items.map((it, i) => {
            const rp = EASE_OUT(clamp01((t - it.at) / 0.5));
            const hasBar = it.level !== undefined;
            const bar = EASE_OUT(clamp01((t - it.at - 0.2) / 0.9)) * (it.level ?? 0);
            const rh = hasBar ? 104 : 88;
            return (
              <div key={i} style={{height: rp * rh, overflow: 'hidden', opacity: rp}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 20, height: rh}}>
                  <RowIcon kind={it.icon} />
                  <div style={{flex: 1}}>
                    <div style={{fontSize: it.fs ?? 44, fontWeight: 800, color: '#000', lineHeight: 1.1, whiteSpace: 'nowrap'}}>
                      <span style={{position: 'relative', display: 'inline-block'}}>
                        {it.hl && <span style={{position: 'absolute', left: -10, right: -12, top: '12%', bottom: '-4%', borderRadius: '10px 16px 12px 8px', background: i % 2 === 0 ? '#FFF392' : '#F37335', transform: `scaleX(${EASE_OUT(clamp01((t - it.at - 0.3) / 0.45)).toFixed(3)})`, transformOrigin: 'left center'}} />}
                        <span style={{position: 'relative'}}>{it.text}</span>
                      </span>
                    </div>
                    {hasBar && (
                      <div style={{height: 10, borderRadius: 5, background: 'rgba(0,0,0,0.1)', marginTop: 10}}>
                        <div style={{height: 10, borderRadius: 5, background: '#F37335', width: `${(bar * 100).toFixed(1)}%`}} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Appear>
    </div>
  );
};

// Real canvas column on the left with an orange outline that glides to each card as it is named.
const ColumnFocus: React.FC<{x: T & {src: string; left?: number; top?: number; h?: number; focus: {at: number; y0: number; y1: number}[]}; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = f / fps;
  let idx = -1;
  x.focus.forEach((fo, i) => { if (t >= fo.at) idx = i; });
  const cur = x.focus[Math.max(0, idx)];
  const prev = x.focus[Math.max(0, idx - 1)];
  const k = idx <= 0 ? 1 : EASE_OUT(clamp01((t - cur.at) / 0.55));
  const y0 = prev.y0 + (cur.y0 - prev.y0) * k;
  const y1 = prev.y1 + (cur.y1 - prev.y1) * k;
  const on = idx >= 0 ? EASE_OUT(clamp01((t - x.focus[0].at) / 0.4)) : 0;
  return (
    <div style={{position: 'absolute', left: x.left ?? 40, top: x.top ?? 30, height: x.h ?? height - 60, display: 'flex', alignItems: 'center'}}>
      <Appear dur={dur} inF={12} outF={10} dx={-36}>
        <div style={{position: 'relative', height: x.h ?? height - 60}}>
          <Img src={staticFile(x.src)} style={{height: x.h ?? height - 60, width: 'auto', borderRadius: 16, boxShadow: '0 12px 36px #0005', background: '#fff', display: 'block'}} />
          <div style={{position: 'absolute', left: '2.5%', right: '2.5%', top: `${(y0 * 100).toFixed(2)}%`, height: `${((y1 - y0) * 100).toFixed(2)}%`, border: '6px solid #F37335', borderRadius: 16, boxShadow: '0 0 0 5px rgba(243,115,53,0.25)', opacity: on}} />
        </div>
      </Appear>
    </div>
  );
};

// Founder icon turns orange, a check ring draws itself, a small rising bar chart grows: "fundable".
const BadgeCard: React.FC<{x: T & {text: string}; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps, height} = useVideoConfig();
  const t = f / fps;
  const fill = EASE_OUT(clamp01((t - 0.2) / 0.5));
  const ring = EASE_IO(clamp01((t - 0.5) / 0.6));
  const tick = EASE_OUT(clamp01((t - 0.95) / 0.35));
  const bars = [0.35, 0.55, 0.8].map((h, i) => EASE_OUT(clamp01((t - 0.6 - i * 0.15) / 0.5)) * h);
  const R = 34, C = 2 * Math.PI * R;
  return (
    <div style={{position: 'absolute', left: 80, top: height * 0.13, fontFamily: FONT}}>
      <Appear dur={dur} inF={12} outF={10} dx={-30}>
        <div style={{display: 'flex', alignItems: 'center', gap: 28, background: CARD, borderRadius: 30, padding: '26px 40px', boxShadow: '0 14px 40px rgba(0,0,0,0.22)'}}>
          <div style={{position: 'relative', width: 92, height: 92}}>
            <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
              <circle cx="46" cy="46" r={R} stroke="rgba(0,0,0,0.12)" strokeWidth="6" />
              <circle cx="46" cy="46" r={R} stroke="#F37335" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - ring)} transform="rotate(-90 46 46)" />
              <path d="M30 47l11 11 21-23" stroke="#F37335" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset={60 * (1 - tick)} />
            </svg>
          </div>
          <div>
            <div style={{fontSize: 50, fontWeight: 800, color: '#000', lineHeight: 1.1}}>{x.text}</div>
            <div style={{display: 'flex', alignItems: 'flex-end', gap: 8, height: 40, marginTop: 10}}>
              {bars.map((h, i) => <div key={i} style={{width: 18, height: 8 + h * 32, borderRadius: 5, background: i === 2 ? '#F37335' : 'rgba(243,115,53,0.45)'}} />)}
              <div style={{marginLeft: 6, fontSize: 28, fontWeight: 600, color: '#494949', opacity: fill}}>investor-ready</div>
            </div>
          </div>
        </div>
      </Appear>
    </div>
  );
};

// Big icon + title + one-line definition (right side), used while a canvas component is being explained.
const DefCard: React.FC<{x: T & {title: string; sub: string; icon: ListIcon; top?: number}; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {height} = useVideoConfig();
  const pop = EASE_OUT(clamp01((f - 6) / 14));
  return (
    <div style={{position: 'absolute', right: 80, top: height * (x.top ?? 0.17), fontFamily: FONT}}>
      <Appear dur={dur} inF={14} outF={10} dx={36}>
        <div style={{width: 600, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 22, background: CARD, borderRadius: 30, padding: '24px 32px', boxShadow: '0 14px 40px rgba(0,0,0,0.22)'}}>
          <div style={{width: 80, height: 80, borderRadius: 40, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', transform: `scale(${(0.6 + 0.4 * pop).toFixed(3)})`}}>
            <div style={{transform: 'scale(1.3)'}}><RowIcon kind={x.icon} /></div>
          </div>
          <div>
            <div style={{fontSize: 44, fontWeight: 800, color: '#000', lineHeight: 1.1}}>{x.title}</div>
            <div style={{fontSize: 28, fontWeight: 600, color: '#494949', marginTop: 8, lineHeight: 1.2}}>{x.sub}</div>
          </div>
        </div>
      </Appear>
    </div>
  );
};

// Market-size board: variable rows, nested TAM/SAM/SOM circles with examples above, and the formulas.
const CIRCLE = {tam: {bg: '#FFF392', ring: 'rgba(243,115,53,0.55)', size: 500, left: 20, top: 20, fg: '#000', dot: '#FFE04A'},
                sam: {bg: '#FFC9A3', ring: 'rgba(243,115,53,0.7)', size: 350, left: 95, top: 170, fg: '#000', dot: '#FFB07A'},
                som: {bg: '#F37335', ring: '#F37335', size: 200, left: 170, top: 320, fg: '#fff', dot: '#F37335'}};
const Expr: React.FC<{text: string}> = ({text}) => (
  <>{text.split(/([A-D])/).map((part, i) => (/^[A-D]$/.test(part) ? <span key={i} style={{color: '#F37335'}}>{part}</span> : <span key={i}>{part}</span>))}</>
);
const TamBoard: React.FC<{x: TamBoardProps; dur: number}> = ({x, dur}) => {
  const f = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const t = f / fps + (x.static ? 1000 : 0);
  const pos: React.CSSProperties = x.center
    ? {position: 'absolute', left: '50%', top: 125, width: 1204, transform: `translateX(-50%) scale(${x.scale ?? 1.2})`, transformOrigin: 'top center', fontFamily: FONT}
    : {position: 'absolute', left: 620, top: 110, width: width - 620 - 60, fontFamily: FONT};
  return (
    <div style={pos}>
      <Appear dur={dur} inF={14} outF={10} dx={30}>
        <div style={{display: 'flex', gap: 64}}>
          <div style={{width: 600}}>
            {x.vars.map((v) => {
              const rp = EASE_OUT(clamp01((t - v.at) / 0.5));
              return (
                <div key={v.key} style={{height: rp * 110, overflow: 'hidden', opacity: rp}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 26, height: 110}}>
                    <div style={{width: 72, height: 72, borderRadius: 36, background: '#F37335', color: '#fff', fontSize: 42, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none'}}>{v.key}</div>
                    <div>
                      <div style={{fontSize: 34, fontWeight: 800, color: '#000', lineHeight: 1.15}}>{v.title}</div>
                      <div style={{fontSize: 26, fontWeight: 600, color: '#494949', marginTop: 8, lineHeight: 1.2}}>{v.sub}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div style={{height: 22}} />
            {x.formulas.map((fm) => {
              const rp = EASE_OUT(clamp01((t - fm.at) / 0.5));
              const c = CIRCLE[fm.label.toLowerCase() as 'tam' | 'sam' | 'som'];
              return (
                <div key={fm.label} style={{height: rp * 88, overflow: 'hidden', opacity: rp}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 24, height: 88}}>
                    <div style={{minWidth: 136, textAlign: 'center', padding: '8px 18px', borderRadius: 16, background: c.bg, color: c.fg, fontSize: 40, fontWeight: 800, border: `3px solid ${c.ring}`}}>{fm.label}</div>
                    <div style={{fontSize: 56, fontWeight: 800, color: '#000'}}>= <Expr text={fm.expr} /></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{width: 540}}>
            <div style={{height: 150, paddingTop: 6}}>
              <div style={{fontSize: 26, fontWeight: 800, color: '#F37335', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 10, opacity: EASE_OUT(clamp01((t - ((x.examples ?? [{at: 0}])[0].at)) / 0.5))}}>Example</div>
              {(x.examples ?? []).map((ex, i) => {
                const rp = EASE_OUT(clamp01((t - ex.at) / 0.5));
                return (
                  <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, height: 36, opacity: rp, transform: `translateX(${((1 - rp) * 24).toFixed(1)}px)`}}>
                    <div style={{width: 18, height: 18, borderRadius: 9, background: CIRCLE[ex.color].dot, flex: 'none'}} />
                    <div style={{fontSize: 25, fontWeight: 700, color: '#000', whiteSpace: 'nowrap'}}>{ex.text}</div>
                  </div>
                );
              })}
            </div>
            <div style={{position: 'relative', height: 540}}>
              {x.circles.map((c) => {
                const cs = CIRCLE[c.key];
                const p = EASE_OUT(clamp01((t - c.at) / 0.7));
                const pulse = 1 + 0.04 * Math.sin(Math.PI * clamp01((t - c.nameAt) / 0.7));
                const sw = EASE_IO(clamp01((t - c.nameAt) / 0.4));
                return (
                  <div key={c.key} style={{position: 'absolute', left: cs.left, top: cs.top, width: cs.size, height: cs.size, borderRadius: '50%', background: cs.bg, border: `4px solid ${cs.ring}`, boxSizing: 'border-box', opacity: p, transform: `scale(${((0.55 + 0.45 * p) * pulse).toFixed(4)})`, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', color: cs.fg, textAlign: 'center'}}>
                    <div style={{position: 'absolute', left: 0, right: 0, top: c.key === 'som' ? '34%' : 26, opacity: 1 - sw}}>
                      <div style={{fontSize: 30, fontWeight: 700}}>{c.tag}</div>
                      <div style={{display: 'inline-block', marginTop: 6, width: 46, height: 46, lineHeight: '46px', borderRadius: 23, background: c.key === 'som' ? '#fff' : '#F37335', color: c.key === 'som' ? '#F37335' : '#fff', fontSize: 28, fontWeight: 800}}>{c.letter}</div>
                    </div>
                    <div style={{position: 'absolute', left: 0, right: 0, top: c.key === 'som' ? '30%' : 26, opacity: sw}}>
                      <div style={{fontSize: 48, fontWeight: 800}}>{c.name}</div>
                      <div style={{fontSize: 30, fontWeight: 700, marginTop: 2}}>{c.expr}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Appear>
    </div>
  );
};

// Hand cursor (pointing finger), tip at (0,0) of its box; white fill, black outline, brand style.
const HandCursor: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 80 100" style={{overflow: 'visible'}}>
    <path d="M22 6c0-5 9-5 9 0v34c0-5 9-5 9 0v4c0-5 9-5 9 0v4c0-5 9-5 9 0v20c0 14-9 26-24 26h-4c-10 0-16-6-21-14L1 64c-3-5 3-10 8-6l13 12z"
      fill="#FFFFFF" stroke="#171717" strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" transform="translate(-26,0)" />
    <path d="M14 44v14M23 48v12M32 52v10" stroke="#171717" strokeWidth={3} strokeLinecap="round" transform="translate(-4,6)" opacity={0} />
  </svg>
);

const CtaCard: React.FC<{x: NonNullable<EditProps['ctaCard']>}> = ({x}) => {
  const f = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = f / fps;
  const click = (x.clickAt ?? 1.4);
  const cy = x.y ?? height * 0.48;
  const bw = 660, bh = 180;
  // cursor glides in from the lower right and lands on the button's lower-right area
  const arrive = EASE_OUT(clamp01((t - 0.35) / (click - 0.5)));
  const tipX = width / 2 + 292, tipY = cy + 48;
  const cx = tipX + (1 - arrive) * 380, cyy = tipY + (1 - arrive) * 520;
  const press = Math.sin(Math.PI * clamp01((t - click) / 0.22)); // 0 -> 1 -> 0 over the click
  const ring = clamp01((t - click) / 0.5);
  return (
    <AbsoluteFill style={{background: '#FFFFFF', fontFamily: FONT}}>
      <div style={{position: 'absolute', left: (width - bw) / 2, top: cy - bh / 2, width: bw, height: bh, transform: `translateY(${(press * 6).toFixed(2)}px) scale(${(1 - press * 0.035).toFixed(4)})`}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: bh / 2, background: '#171717', transform: `translate(${(10 - press * 6).toFixed(2)}px, ${(10 - press * 6).toFixed(2)}px)`}} />
        <div style={{position: 'absolute', inset: 0, borderRadius: bh / 2, background: '#FFF392', border: '6px solid #171717', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 86, fontWeight: 900, color: '#171717', letterSpacing: -0.5}}>{x.text}</div>
      </div>
      {t >= click && ring < 1 && (
        <div style={{position: 'absolute', left: tipX - 20 - ring * 70, top: tipY - 20 - ring * 70, width: 40 + ring * 140, height: 40 + ring * 140, borderRadius: '50%', border: `${(7 * (1 - ring)).toFixed(2)}px solid #F37335`, opacity: 1 - ring}} />
      )}
      <div style={{position: 'absolute', left: cx, top: cyy, transform: `scale(${(1 - press * 0.12).toFixed(4)})`, transformOrigin: '0 0', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.18))'}}>
        <HandCursor size={165} />
      </div>
    </AbsoluteFill>
  );
};

const SummaryBg: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: '#FFFFFF', opacity: clamp01(f / 8)}} />;
};

// A caption whose words light up one by one over its time (by length of the words before).
const Karaoke: React.FC<{text: string; len: number; color: string}> = ({text, len, color}) => {
  const f = useCurrentFrame();
  const words = text.split(/(\s+)/);
  const total = text.replace(/\s+/g, '').length || 1;
  const done = (f / len) * total * 1.08;
  let n = 0;
  return <>{words.map((w, i) => {
    if (!w.trim()) return <span key={i}>{w}</span>;
    const on = n + w.length * 0.5 <= done;
    n += w.length;
    return <span key={i} style={{color: on ? color : undefined}}>{w}</span>;
  })}</>;
};

export const Edit: React.FC<EditProps> = (p) => {
  CARD = p.cardBg ?? '#FFF392';
  const {fps, width, height} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const portrait = p.format === '9:16';
  const safeBottom = portrait ? height * 0.2 : height * 0.06;

  // Punch-ins ease in and out over 0.6 s each (no abrupt jump at either end).
  const scale = p.zooms.reduce((m, z) => {
    const ramp = z.ramp ?? 0.6;
    const k = Math.min(EASE_IO(clamp01((t - z.start) / ramp)), EASE_IO(clamp01((z.end - t) / ramp)));
    return Math.max(m, 1 + ((z.scale ?? 1.06) - 1) * k);
  }, 1);
  const g = p.grade;
  // Colour grade per footage cut: its own (from the Color tab) or else the edit's. Same grades share
  // one SVG tone-curve filter.
  const gradeOf = (s: {grade?: EditProps['grade']}) => s.grade ?? g;
  const curveIds = new Map<string, {id: string; r: string; g: string; b: string; matrix: string | null}>();
  const curveId = (gr: EditProps['grade']) => {
    const key = JSON.stringify([gr.curve ?? null, gr.wheels ?? null, gr.curves ?? null, gr.lut ?? null]);
    if (!curveIds.has(key)) {
      const tb = gradeTables(gr);
      if (!tb) return null;
      curveIds.set(key, {id: `grade-${curveIds.size}`, ...tb});
    }
    return curveIds.get(key)!.id;
  };
  const filterOf = (gr: EditProps['grade']) => {
    const id = curveId(gr);
    return `${id ? `url(#${id}) ` : ''}contrast(${gr.contrast ?? 1.05}) saturate(${gr.saturate ?? 1.05}) brightness(${((gr.brightness ?? 1) * Math.pow(2, gr.exposure ?? 0) * (1 + (gr.light ?? 0))).toFixed(4)})${gr.hue ? ` hue-rotate(${gr.hue}deg)` : ''}`;
  };

  const pip = p.pip;
  const pk = pip ? Math.min(EASE_IO(clamp01((t - pip.start) / 0.7)), EASE_IO(clamp01((pip.end - t) / 0.7))) : 0;
  const rect = pip ? {left: pip.x * pk, top: pip.y * pk, w: width + (pip.w - width) * pk, h: height + (pip.h - height) * pk, r: (pip.radius ?? 28) * pk} : {left: 0, top: 0, w: width, h: height, r: 0};

  let cursor = fr(p.introPreroll ?? 0, fps);
  const segs = p.segments.map((s) => {
    const start = cursor;
    const sp = Math.max(0.25, Math.min(4, s.speed ?? 1));
    const len = fr((s.to - s.from) / sp, fps); // on the timeline: the source length / its speed
    cursor += len;
    return {...s, start, len, sp};
  });
  // Transitions keep every cut where it is: at a transition the outgoing cut plays on for half of it
  // and the incoming cut starts half of it early (from its own file), and they overlap there.
  const hIn = segs.map((s, i) => (i > 0 ? Math.min(trFrames(s.transition, fps), Math.floor(segs[i - 1].len / 2), Math.floor(s.len / 2), Math.floor(fr(s.from, fps) / s.sp)) : 0));
  const hOut = segs.map((_, i) => (i + 1 < segs.length ? hIn[i + 1] : 0));

  // music bed ducks under the voice whenever a caption (speech) is on screen
  const speaking = p.captions.some((c) => t >= c.start && t < c.end);
  const musicVol = p.music ? (speaking ? p.music.duckVolume ?? 0.08 : p.music.volume ?? 0.25) * fadeGain(t, p.durationInFrames / p.fps, p.music.fadeIn, p.music.fadeOut) : 0;

  const reel = p.reel;
  const seam = reel?.seam ?? height / 2;
  const rk = reel ? EASE_IO(clamp01((t - reel.at) / (reel.dur ?? 0.8))) : 0;
  // captions dip out while the speaker slides down and come back at the seam (never ride over the moving face)
  const capBottom = (portrait ? height * 0.2 : height * 0.08) * (1 - rk) + (height - seam + (reel?.captionGap ?? 18)) * rk;
  const capU = reel ? clamp01((t - reel.at) / (reel.dur ?? 0.8)) : 0;
  const capOpacity = reel ? EASE_IO(clamp01((Math.abs(capU - 0.5) - 0.3) / 0.2)) : 1; // hidden for the middle 60% of the slide
  const box: React.CSSProperties = {position: 'absolute', left: 0, right: 0, display: 'flex', justifyContent: 'center', fontFamily: FONT};
  const dur = (x: T) => fr(x.end - x.start, fps);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {(() => { p.segments.forEach((x) => curveId(gradeOf(x))); return curveIds.size > 0; })() && (
        <svg width="0" height="0" style={{position: 'absolute'}}>
          {[...curveIds.values()].map(({id, r, g: gt, b, matrix}) => (
            <filter key={id} id={id} colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="table" tableValues={r} />
                <feFuncG type="table" tableValues={gt} />
                <feFuncB type="table" tableValues={b} />
              </feComponentTransfer>
              {matrix && <feColorMatrix type="matrix" values={matrix} />}
            </filter>
          ))}
        </svg>
      )}
      {pip && (
        <AbsoluteFill style={{background: '#FFFFFF', opacity: clamp01(pk * 2.5)}}>
          {pip.blobs !== false && <div style={{position: 'absolute', left: -190, top: -230, width: 560, height: 560, borderRadius: '50%', background: '#FFF392'}} />}
          {pip.blobs !== false && <div style={{position: 'absolute', right: -210, bottom: -270, width: 660, height: 660, borderRadius: '50%', background: '#FFF392'}} />}
        </AbsoluteFill>
      )}
      {reel && <AbsoluteFill style={{background: '#FFFFFF'}} />}
      <div style={reel
        ? {position: 'absolute', left: 0, top: seam * rk, width, height: height - seam * rk, overflow: 'hidden', boxShadow: rk > 0.01 ? `0 -10px 30px rgba(0,0,0,${(0.18 * rk).toFixed(3)})` : undefined}
        : {position: 'absolute', left: rect.left + splitProgress(p.splitIntro, t) * width / 4, top: rect.top, width: rect.w, height: rect.h, borderRadius: rect.r, overflow: 'hidden', boxShadow: pk > 0.01 ? `0 14px 44px rgba(0,0,0,${(0.3 * pk).toFixed(3)})` : undefined}}>
        <div style={reel ? {position: 'absolute', left: 0, top: -(reel.cropY ?? 0) * rk, width, height} : {position: 'absolute', inset: 0}}>
        <AbsoluteFill style={{transform: `translate(${p.baseZoom?.x ?? 0}px, ${p.baseZoom?.y ?? 0}px) scale(${((pk > 0.01 ? 1 : scale) * (p.baseZoom?.scale ?? 1)).toFixed(5)})`}}>
          {segs.map((s, i) => {
            const a = hIn[i], b = hOut[i], total = s.len + a + b;
            return (
              <FSeq f={fxOf(s)} key={i} from={s.start - a} durationInFrames={total}>
                <TransitionLayer tIn={a ? s.transition ?? null : null} hIn={a} tOut={b ? segs[i + 1].transition ?? null : null} hOut={b} total={total}>
                  <AbsoluteFill style={{filter: filterOf(gradeOf(s))}}>
                    {p.voiceAfxFiles?.[s.src] && (
                      <Audio src={staticFile(p.voiceAfxFiles[s.src])} startFrom={fr(s.from, fps) - Math.round(a * s.sp)} playbackRate={s.sp}
                        volume={(f) => (s.volume ?? 1) * Math.min(1, a ? f / (2 * a) : 1, b ? (total - f) / (2 * b) : 1)} />
                    )}
                    <OffthreadVideo src={staticFile(s.src)} startFrom={fr(s.from, fps) - Math.round(a * s.sp)} playbackRate={s.sp} muted={!!p.voiceAfxFiles?.[s.src]}
                      volume={(f) => (s.volume ?? 1) * Math.min(1, a ? f / (2 * a) : 1, b ? (total - f) / (2 * b) : 1)}
                      style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${(50 + ((pip?.focusX ?? 50) - 50) * pk).toFixed(2)}% 50%`}} />
                  </AbsoluteFill>
                </TransitionLayer>
              </FSeq>
            );
          })}
        </AbsoluteFill>
        {/* Vignette, per cut, outside the punch-in so the corners stay put. */}
        {segs.map((s, i) => {
          const v = gradeOf(s).vignette ?? 0;
          return v > 0 ? (
            <Sequence key={'vg' + i} from={s.start} durationInFrames={s.len}>
              <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${(0.85 * v).toFixed(3)}) 100%)`}} />
            </Sequence>
          ) : null;
        })}
        </div>
      </div>

      {p.splitIntro && (
        <FSeq f={fxOf(p.splitIntro)} from={fr(p.splitIntro.start, fps)} durationInFrames={dur(p.splitIntro)}>
          <SplitTitle x={p.splitIntro} />
        </FSeq>
      )}

      {(p.broll ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'br' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <BRoll x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {p.splitScreens.map((x, i) => (
        <FSeq f={fxOf(x)} key={'ss' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: height / 2, overflow: 'hidden'}}>
            <OffthreadVideo src={staticFile(x.src)} muted style={{width, height: height / 2, objectFit: 'cover'}} />
          </div>
        </FSeq>
      ))}

      {p.screenshots.map((x, i) => (
        <FSeq f={fxOf(x)} key={'sh' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <div style={{position: 'absolute', left: 40, top: 30, bottom: 30, display: 'flex', alignItems: 'center'}}>
            <Appear dur={dur(x)} inF={12} outF={10} dx={-36}>
              <Img src={staticFile(x.src)} style={{height: height - 60, width: 'auto', borderRadius: 16, boxShadow: '0 12px 36px #0005', background: '#fff'}} />
            </Appear>
          </div>
        </FSeq>
      ))}

      {(p.columnFocus ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'cf' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <ColumnFocus x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {(p.whiteboards ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'wb' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          {reel && !x.full
            ? <div style={{position: 'absolute', left: 0, top: 0, width, height: seam, overflow: 'hidden'}}>
                {/* scenes are laid out on a width x boardH canvas and scaled to fit the top area, centred */}
                <div style={{position: 'absolute', left: 0, top: reel?.boardY ?? 0, width, height: reel?.boardH ?? seam, transformOrigin: 'top center', transform: `scale(${((seam - (reel?.boardY ?? 0)) / (reel?.boardH ?? seam)).toFixed(4)})`}}>
                  <Whiteboard x={x} dur={dur(x)} />
                </div>
              </div>
            : <Whiteboard x={x} dur={dur(x)} />}
        </FSeq>
      ))}

      {p.slides.map((x, i) => (
        <FSeq f={fxOf(x)} key={'sl' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <SlidePanZoom content={x} dur={dur(x)} />
        </FSeq>
      ))}

      {p.titles.map((x, i) => (
        <FSeq f={fxOf(x)} key={'t' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <AbsoluteFill style={{background: '#FFF392'}} />
          <div style={{...box, top: height * 0.4}}>
            <Appear dur={dur(x)} inF={12} outF={10} dy={20}>
              <div style={{fontSize: portrait ? 110 : 140, fontWeight: 900, color: '#000', textAlign: 'center', padding: '0 60px', fontFamily: FONT, letterSpacing: -1}}>{x.text}</div>
            </Appear>
          </div>
        </FSeq>
      ))}

      {p.cards.map((x, i) => (
        <FSeq f={fxOf(x)} key={'c' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <div style={x.side === 'bottom'
            ? {position: 'absolute', left: 0, right: 0, bottom: x.bottom ?? (portrait ? height * 0.2 : height * 0.08), display: 'flex', justifyContent: 'center', fontFamily: FONT}
            : {position: 'absolute', ...(x.side === 'right' ? {right: 80} : {left: 80}), top: height * (x.top ?? (x.side === 'right' ? 0.17 : 0.14)) + (x.slot ?? 0) * 104, fontFamily: FONT}}>
            <Appear dur={dur(x)} inF={12} outF={10} dx={x.side === 'bottom' ? 0 : x.side === 'right' ? 30 : -30} dy={x.side === 'bottom' ? 20 : 0}>
              <StrikeLabel text={x.text} strike={x.strike} maxWidth={x.side === 'bottom' ? width * 0.7 : width * 0.42} />
            </Appear>
          </div>
        </FSeq>
      ))}

      {p.listCards.map((x, i) => (
        <FSeq f={fxOf(x)} key={'lc' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <ListCard x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {(p.defCards ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'df' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <DefCard x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {(p.tamBoard ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'tb' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <TamBoard x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {(p.tamSummary ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'ts' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <SummaryBg />
          <TamBoard x={{...x, center: true, static: true}} dur={dur(x)} />
        </FSeq>
      ))}

      {(p.badgeCards ?? []).map((x, i) => (
        <FSeq f={fxOf(x)} key={'bd' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <BadgeCard x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {p.statCards.map((x, i) => (
        <FSeq f={fxOf(x)} key={'st' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <StatCard x={x} dur={dur(x)} />
        </FSeq>
      ))}

      {p.highlights.map((x, i) => (
        <FSeq f={fxOf(x)} key={'h' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <div style={{position: 'absolute', left: 80, top: height * 0.14, fontFamily: FONT}}>
            <Appear dur={dur(x)} inF={12} outF={10} dy={14}>
              <div style={{background: '#F37335', color: '#fff', fontSize: 72, fontWeight: 900, padding: '12px 32px', borderRadius: 14, display: 'inline-block'}}>{x.text}</div>
            </Appear>
          </div>
        </FSeq>
      ))}

      {p.lowerThirds.map((x, i) => (
        <FSeq f={fxOf(x)} key={'l' + i} from={fr(x.start, fps)} durationInFrames={dur(x)}>
          <div style={{position: 'absolute', left: 60, bottom: x.bottom ?? safeBottom + 160, fontFamily: FONT}}>
            <Appear dur={dur(x)} inF={12} outF={10} dx={-30}>
              <div style={{color: '#000', background: CARD, padding: '18px 32px', borderRadius: 16, boxShadow: '0 8px 24px #0003', position: 'relative', overflow: 'hidden'}}>
                <LTBar />
                <div style={{fontSize: 44, fontWeight: 800}}>{x.name}</div>
                {x.role && <div style={{fontSize: 28, color: '#494949'}}>{x.role}</div>}
              </div>
            </Appear>
          </div>
        </FSeq>
      ))}

      <Elements items={p.elements} />

      {p.captions.map((c, i) => (
        <FSeq f={fxOf(c)} key={'cap' + i} from={fr(c.start, fps)} durationInFrames={Math.max(1, dur(c))}>
          <div style={{...box, bottom: capBottom, opacity: capOpacity, right: p.captionRight ?? 0}}>
            <div style={{fontSize: p.captionSize ?? (portrait ? 64 : 44), fontWeight: 800, color: c.highlight ? '#FFF392' : '#fff', background: '#000', padding: '10px 18px', borderRadius: 6, textAlign: 'center'}}>
              {p.captionKaraoke?.on ? <Karaoke text={c.text} len={Math.max(1, dur(c))} color={p.captionKaraoke.color ?? '#FFD60A'} /> : c.text}
            </div>
          </div>
        </FSeq>
      ))}

      {p.ctaCard && (
        <Sequence from={fr(p.ctaCard.start, fps)} durationInFrames={fr(p.ctaCard.end - p.ctaCard.start, fps)}>
          <CtaCard x={p.ctaCard} />
        </Sequence>
      )}

      {/* Persistent brand bug, top-right, at the configured opacity. */}
      {p.brandBug && t >= (p.brandBug.start ?? 0) && t < (p.brandBug.end ?? Infinity) && !p.slides.some((s) => t >= s.start && t < s.end) && !(p.ctaCard && t >= p.ctaCard.start) && (
        <Img src={staticFile(p.brandBug.src)} style={{position: 'absolute', top: 32, right: 32, width: p.brandBug.size ?? 110, height: p.brandBug.size ?? 110, opacity: p.brandBug.opacity ?? 0.7, pointerEvents: 'none'}} />
      )}

      {p.sfx.map((s, i) => (
        <FSeq f={fxOf(s)} key={'sfx' + i} from={fr(s.at, fps)}>
          <Audio src={staticFile(s.src)} volume={s.volume ?? 0.6} />
        </FSeq>
      ))}
      {p.music && <Audio src={staticFile(p.music.afxFile || p.music.src)} volume={musicVol} loop />}
      {(p.sounds ?? []).map((x, i) => (
        <Sequence key={'snd' + i} from={fr(x.start, fps)} durationInFrames={Math.max(1, fr(x.end - x.start, fps))}>
          <Audio src={staticFile(x.afxFile || x.src)} startFrom={fr(x.from ?? 0, fps)}
            volume={(f) => (x.volume ?? 1) * fadeGain(f / fps, x.end - x.start, x.fadeIn, x.fadeOut)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
