import React from 'react';
import {AbsoluteFill, Audio, Sequence, OffthreadVideo, Img, Freeze, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {staticFile} from './media';
import {loadFont as loadLato} from '@remotion/google-fonts/Lato';
import {Rocket, Bulb, Person, HeartBubble, Flag} from './wb/Illustrations';

// Whiteboard promo: every shot sits in a hand-drawn frame on a white board. Times are seconds (output = source timeline).
const {fontFamily: LATO} = loadLato('normal', {weights: ['400', '700', '900'], subsets: ['latin']});
const FONT = `${LATO}, sans-serif`;
const K = {orange: '#F37335', yellow: '#FFF392', black: '#171717', grey: '#5A5A5A', white: '#FFFFFF'};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const IO = Easing.bezier(0.45, 0, 0.55, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const prog = (t: number, at: number, d: number) => IO(clamp01((t - at) / d));
export const FRAME = {x: 240, y: 60, w: 1440, h: 810};

type Media = {src: string; type: 'video' | 'photo' | 'source'; from?: number; dur?: number; zoom?: number; rate?: number};
type Line = {text: string; at: number; size?: number; weight?: number; hl?: string; hlColor?: 'yellow' | 'orange'; color?: string; x?: number; y?: number};
// Small supporting picture on the board: framed, slightly rotated, eases in at `at`, fades at `out`.
type Tile = {m: Media; x: number; y: number; w: number; h: number; at: number; out?: number; rot?: number};
type Art = {kind: 'rocket' | 'bulb' | 'person' | 'heart' | 'flag'; x: number; y: number; s?: number; at: number; pose?: 'talk' | 'confused' | 'idle'; shirt?: 'orange' | 'yellow'; hair?: 'curly' | 'long'};
const ArtView: React.FC<{a: Art; t: number}> = ({a, t}) => {
  const p = {x: a.x, y: a.y, s: a.s ?? 1, at: a.at, t};
  if (a.kind === 'rocket') return <Rocket {...p} />;
  if (a.kind === 'bulb') return <Bulb {...p} />;
  if (a.kind === 'heart') return <HeartBubble {...p} />;
  if (a.kind === 'flag') return <Flag {...p} />;
  return <Person {...p} pose={a.pose ?? 'idle'} shirt={a.shirt ?? 'orange'} hair={a.hair ?? 'curly'} />;
};
type Base = {start: number; end: number; fadeIn?: number; drawFrame?: boolean};
export type Scene = Base & (
  | {kind: 'media'; layout: 'single' | 'pair'; items: Media[]; tag?: {text: string; at: number}}
  | {kind: 'testi'; name: string; city: string; cohort: string; first?: boolean; badge?: {text: string; icon: 'up' | 'rocket'}}
  | {kind: 'text'; lines: Line[]; qmarks?: number; align?: 'center' | 'left'; art?: Art[]}
  | {kind: 'split'; media: Media; title?: Line; items: Line[]; big?: boolean}
  | {kind: 'logo'; at: number; logo: string; photo?: Media}
  | {kind: 'board'; lines: Line[]; tiles: Tile[]; tag?: {text: string; at: number; x: number; y: number}}
  | {kind: 'roadmap'; title?: Line; stops: {text: string; at: number}[]}
  | {kind: 'stats'; items: {value: number; suffix: string; label: string; at: number; icon: 'users' | 'calendar' | 'rocket'}[]}
  | {kind: 'end'; lines: Line[]; logo: string; logoAt: number; tagline: Line}
);
export type PromoProps = {timer?: {label: string}; fps: number; durationInFrames: number; src: string; testiSrc?: string; audio: string; logo: string; scenes: Scene[]; captions: {start: number; end: number; text: string}[]};

const SketchFilter: React.FC = () => (
  <svg width="0" height="0" style={{position: 'absolute'}}>
    <filter id="sk" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
      <feDisplacementMap in="SourceGraphic" scale="3" />
    </filter>
    <filter id="wb-sketch" filterUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
      <feDisplacementMap in="SourceGraphic" scale="3.2" />
    </filter>
  </svg>
);
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;

// Hand-drawn marker outline around a box; draws on over 0.6 s unless `drawn`.
const Outline: React.FC<{x: number; y: number; w: number; h: number; t: number; at: number; drawn?: boolean; pad?: number}> = ({x, y, w, h, t, at, drawn, pad = 16}) => {
  const p = drawn ? 1 : prog(t, at, 0.6);
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}} width="1920" height="1080">
      <path d={rr(x - pad, y - pad, w + 2 * pad, h + 2 * pad, 22)} fill="none" stroke={K.black} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter="url(#sk)" />
    </svg>
  );
};

// One picture (video clip, photo or the raw source) cover-fitted into a box. Videos freeze on their last frame.
const MediaBox: React.FC<{m: Media; x: number; y: number; w: number; h: number; t: number; sceneStart: number; sceneEnd: number; fps: number; radius?: number}> = ({m, x, y, w, h, t, sceneStart, sceneEnd, fps, radius = 10}) => {
  const local = t - sceneStart;
  let inner: React.ReactNode;
  if (m.type === 'photo') {
    const z = 1 + (m.zoom ?? 0.06) * IO(clamp01(local / Math.max(0.1, sceneEnd - sceneStart)));
    inner = <Img src={staticFile(m.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z.toFixed(5)})`}} />;
  } else {
    const from = m.type === 'source' ? sceneStart : m.from ?? 0;
    const last = m.type === 'source' ? sceneEnd - sceneStart - 1 / fps : ((m.dur ?? 999) - 0.12 - (m.from ?? 0)) / (m.rate ?? 1);
    const vid = <OffthreadVideo muted src={staticFile(m.src)} startFrom={Math.round(from * fps)} playbackRate={m.rate ?? 1} style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
    inner = local > last ? <Freeze frame={Math.max(0, Math.floor(last * fps))}>{vid}</Freeze> : vid;
  }
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', borderRadius: radius, background: '#EEE'}}>
      {m.type === 'source' ? <div style={{position: 'absolute', inset: 0}}>{inner}</div> : inner}
    </div>
  );
};

// Raw-source testimonial: crop x 656..1264 of the 1920x1080 source, scaled into the box.
const SourceCrop: React.FC<{src: string; testiSrc?: string; x: number; y: number; w: number; h: number; t: number; start: number; end: number; fps: number}> = ({src, testiSrc, x, y, w, h, t, start, end, fps}) => {
  const s = h / 1080;
  const last = end - start - 1 / fps;
  // testiSrc = crop pre-scaled to exactly w x h (lanczos + light unsharp), drawn 1:1 so the browser never resamples it
  const vid = testiSrc
    ? <OffthreadVideo muted src={staticFile(testiSrc)} startFrom={Math.round(start * fps)} style={{position: 'absolute', left: 0, top: 0, width: w, height: h}} />
    : <OffthreadVideo muted src={staticFile(src)} startFrom={Math.round(start * fps)} style={{position: 'absolute', left: -656 * s, top: 0, width: 1920 * s, height: 1080 * s}} />;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden', borderRadius: 10, background: '#000'}}>
      {t - start > last ? <Freeze frame={Math.floor(last * fps)}>{vid}</Freeze> : vid}
    </div>
  );
};

// Lato text that writes on left to right (clip reveal + pen tip), optional highlighter swash behind one phrase.
const writeDur = (s: string) => Math.min(1.1, 0.15 + s.length * 0.035);
const Write: React.FC<{l: Line; t: number; align?: 'center' | 'left'}> = ({l, t, align = 'left'}) => {
  if (t < l.at) return null;
  const p = OUT(clamp01((t - l.at) / writeDur(l.text)));
  const size = l.size ?? 64;
  const hl = l.hl && l.text.includes(l.hl) ? l.hl : null;
  const parts = hl ? l.text.split(hl) : [l.text];
  const swP = OUT(clamp01((t - l.at - writeDur(l.text) * 0.6) / 0.4));
  return (
    <div style={{position: 'relative', display: 'inline-block', fontFamily: FONT, fontSize: size, fontWeight: l.weight ?? 700, color: l.color ?? K.black, whiteSpace: 'pre', lineHeight: 1.15, textAlign: align}}>
      <div style={{clipPath: `inset(-20% ${((1 - p) * 100).toFixed(2)}% -20% -4%)`}}>
        {hl ? (
          <>
            {parts[0]}
            <span style={{position: 'relative', display: 'inline-block'}}>
              <span style={{position: 'absolute', left: -8, right: -10, top: '22%', bottom: '2%', background: l.hlColor === 'orange' ? K.orange : K.yellow, borderRadius: '12px 20px 16px 10px', transform: `rotate(-0.8deg) scaleX(${swP.toFixed(3)})`, transformOrigin: 'left center', opacity: l.hlColor === 'orange' ? 0.8 : 1}} />
              <span style={{position: 'relative'}}>{hl}</span>
            </span>
            {parts.slice(1).join(hl)}
          </>
        ) : l.text}
      </div>
      {p > 0.02 && p < 0.98 && <div style={{position: 'absolute', top: '10%', bottom: '10%', left: `${(p * 100).toFixed(2)}%`, width: 3, borderRadius: 2, background: K.black, opacity: 0.5}} />}
    </div>
  );
};

const Pin: React.FC<{s?: number}> = ({s = 44}) => (
  <svg width={s} height={s} viewBox="0 0 40 40" fill="none"><path d="M20 37s12-11.5 12-21a12 12 0 1 0-24 0c0 9.5 12 21 12 21z" fill={K.orange} /><circle cx="20" cy="16" r="4.6" fill="#fff" /></svg>
);
const Icon: React.FC<{k: 'users' | 'calendar' | 'rocket'; s?: number}> = ({k, s = 110}) => (
  <svg width={s} height={s} viewBox="0 0 60 60" fill="none" stroke={K.orange} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round">
    {k === 'users' && <><circle cx="22" cy="20" r="8" /><path d="M8 48c0-9 6-15 14-15s14 6 14 15" /><circle cx="42" cy="22" r="6" /><path d="M38 34c8 0 14 5 14 13" /></>}
    {k === 'calendar' && <><rect x="8" y="12" width="44" height="40" rx="7" /><path d="M8 24h44M20 6v12M40 6v12M18 34h6M30 34h6M18 43h6" /></>}
    {k === 'rocket' && <><path d="M30 6c10 6 14 18 10 30H20C16 24 20 12 30 6z" /><circle cx="30" cy="22" r="4.5" /><path d="M20 36l-8 8 10-2M40 36l8 8-10-2M25 44l5 10 5-10" /></>}
  </svg>
);

const BadgeIcon: React.FC<{k: 'up' | 'rocket'}> = ({k}) => (
  <svg width="54" height="54" viewBox="0 0 40 40" fill="none" stroke={K.white} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round">
    {k === 'up' ? <><path d="M5 29 L15 19 L22 25 L35 11" /><path d="M26 11 H35 V20" /></>
      : <><path d="M20 4c7 4 9 12 7 21H13C11 16 13 8 20 4z" /><circle cx="20" cy="15" r="3" /><path d="M13 25l-5 6 7-1M27 25l5 6-7-1M17 31l3 6 3-6" /></>}
  </svg>
);

const BigQ: React.FC<{x: number; y: number; at: number; t: number; rot: number; s: number}> = ({x, y, at, t, rot, s}) => {
  if (t < at) return null;
  const p = OUT(clamp01((t - at) / 0.4));
  return <div style={{position: 'absolute', left: x, top: y, fontFamily: FONT, fontWeight: 900, fontSize: s, color: K.orange, opacity: p, transform: `rotate(${rot}deg) scale(${(0.7 + 0.3 * p).toFixed(3)})`}}>?</div>;
};

const SceneView: React.FC<{sc: Scene; p: PromoProps}> = ({sc, p}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = sc.start + f / fps;
  const fi = sc.fadeIn ?? 0.4;
  const op = fi > 0 ? IO(clamp01((t - sc.start) / fi)) : 1;
  const F = FRAME;
  let body: React.ReactNode = null;
  if (sc.kind === 'media') {
    if (sc.layout === 'single') {
      body = <MediaBox m={sc.items[0]} {...F} t={t} sceneStart={sc.start} sceneEnd={sc.end} fps={fps} />;
    } else {
      const h = 770, w = Math.round(h * 9 / 16), gap = 40, x0 = F.x + (F.w - (2 * w + gap)) / 2, y = F.y + (F.h - h) / 2;
      body = <>{sc.items.map((m, i) => <div key={i} style={{position: 'absolute', inset: 0, boxShadow: 'none'}}><MediaBox m={m} x={x0 + i * (w + gap)} y={y} w={w} h={h} t={t} sceneStart={sc.start} sceneEnd={sc.end} fps={fps} radius={14} /></div>)}</>;
    }
    body = (
      <>
        {body}
        <Outline {...F} t={t} at={sc.start} drawn={!sc.drawFrame} />
        {sc.tag && t >= sc.tag.at && (
          <div style={{position: 'absolute', left: F.x - 40, top: F.y + F.h - 70, transform: `rotate(-3deg) scale(${(0.85 + 0.15 * OUT(clamp01((t - sc.tag.at) / 0.35))).toFixed(3)})`, opacity: OUT(clamp01((t - sc.tag.at) / 0.3)), background: K.yellow, padding: '10px 30px', borderRadius: 12, fontFamily: FONT, fontWeight: 900, fontSize: 58, color: K.black, boxShadow: '0 6px 18px rgba(0,0,0,0.12)'}}>{sc.tag.text}</div>
        )}
      </>
    );
  } else if (sc.kind === 'testi') {
    const h = F.h, w = Math.round(h * 608 / 1080), x = 380, y = F.y;
    const a = sc.start + (sc.first ? 0.35 : 0.15);
    body = (
      <>
        <SourceCrop src={p.src} testiSrc={p.testiSrc} x={x} y={y} w={w} h={h} t={t} start={sc.start} end={sc.end} fps={fps} />
        <Outline x={x} y={y} w={w} h={h} t={t} at={sc.start} drawn={!sc.drawFrame} />
        <div style={{position: 'absolute', left: 980, top: sc.badge ? 250 : 300, display: 'flex', flexDirection: 'column', gap: 26}}>
          <div style={{width: 90 * OUT(clamp01((t - a) / 0.4)), height: 8, borderRadius: 4, background: K.orange}} />
          <Write l={{text: sc.name, at: a + 0.1, size: 104, weight: 900}} t={t} />
          {t >= a + 0.55 && (
            <div style={{display: 'flex', alignItems: 'center', gap: 14, opacity: OUT(clamp01((t - a - 0.55) / 0.35))}}>
              <Pin s={52} /><Write l={{text: sc.city, at: a + 0.55, size: 60, weight: 400, color: K.grey}} t={t} />
            </div>
          )}
          <div><Write l={{text: sc.cohort, at: a + 0.95, size: 64, weight: 700, hl: sc.cohort, hlColor: 'yellow'}} t={t} /></div>
          {sc.badge && t >= a + 1.35 && (() => {
            // achievement highlight: orange pill that pops in after the cohort line and stays for the whole testimonial
            const q = OUT(clamp01((t - a - 1.35) / 0.45));
            return (
              <div style={{alignSelf: 'flex-start', marginTop: 10, display: 'flex', alignItems: 'center', gap: 16, padding: '14px 34px 14px 22px', borderRadius: 999, background: K.orange, boxShadow: '0 10px 26px rgba(243,115,53,0.35)', opacity: q, transform: `scale(${(0.82 + 0.18 * q).toFixed(4)})`, transformOrigin: 'left center'}}>
                <BadgeIcon k={sc.badge.icon} />
                <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 54, color: K.white, whiteSpace: 'nowrap', lineHeight: 1.1}}>{sc.badge.text}</div>
              </div>
            );
          })()}
        </div>
      </>
    );
  } else if (sc.kind === 'text') {
    body = (
      <>
        {sc.lines.map((l, i) => (
          <div key={i} style={{position: 'absolute', left: sc.align === 'left' ? l.x ?? 360 : 0, right: sc.align === 'left' ? undefined : 0, top: l.y ?? 300 + i * 110, textAlign: sc.align ?? 'center'}}>
            <Write l={l} t={t} align={sc.align} />
          </div>
        ))}
        {sc.art && <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">{sc.art.map((a, i) => <ArtView key={i} a={a} t={t} />)}</svg>}
        {sc.qmarks !== undefined && <>
          <BigQ x={1330} y={90} at={sc.qmarks} t={t} rot={-12} s={200} />
          <BigQ x={1600} y={60} at={sc.qmarks + 0.25} t={t} rot={10} s={150} />
          <BigQ x={1770} y={250} at={sc.qmarks + 0.5} t={t} rot={14} s={110} />
        </>}
      </>
    );
  } else if (sc.kind === 'split') {
    const w = sc.big ? 1000 : 900, h = Math.round(w * 9 / 16), x = 130, y = (880 - h) / 2 + 20;
    body = (
      <>
        <MediaBox m={sc.media} x={x} y={y} w={w} h={h} t={t} sceneStart={sc.start} sceneEnd={sc.end} fps={fps} />
        <Outline x={x} y={y} w={w} h={h} t={t} at={sc.start} drawn={!sc.drawFrame} />
        <div style={{position: 'absolute', left: x + w + 90, top: sc.title ? 170 : 230, display: 'flex', flexDirection: 'column', gap: 30}}>
          {sc.title && <div style={{marginBottom: 14}}><Write l={sc.title} t={t} /></div>}
          {sc.items.map((l, i) => <div key={i}><Write l={{size: 62, ...l, hl: l.hl ?? l.text, hlColor: i % 2 ? 'orange' : 'yellow'}} t={t} /></div>)}
        </div>
      </>
    );
  } else if (sc.kind === 'board') {
    body = (
      <>
        {sc.tiles.map((tl, i) => {
          const end = tl.out ?? sc.end;
          if (t < tl.at - 0.01 || t > end + 0.45) return null;
          const q = OUT(clamp01((t - tl.at) / 0.45));
          const o = tl.out !== undefined ? 1 - IO(clamp01((t - tl.out) / 0.35)) : 1;
          return (
            <Sequence key={i} from={Math.round((tl.at - sc.start) * fps)} layout="none">
              <div style={{position: 'absolute', inset: 0, opacity: q * o, transform: `translate3d(0, ${((1 - q) * 18).toFixed(2)}px, 0)`}}>
                <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `rotate(${tl.rot ?? 0}deg)`, transformOrigin: `${tl.x + tl.w / 2}px ${tl.y + tl.h / 2}px`}}>
                  <div style={{position: 'absolute', left: tl.x - 10, top: tl.y - 10, width: tl.w + 20, height: tl.h + 20, borderRadius: 16, background: '#fff', boxShadow: '0 10px 28px rgba(0,0,0,0.16)'}} />
                  <MediaBox m={tl.m} x={tl.x} y={tl.y} w={tl.w} h={tl.h} t={t} sceneStart={tl.at} sceneEnd={end} fps={fps} />
                  <Outline x={tl.x} y={tl.y} w={tl.w} h={tl.h} t={t} at={tl.at} pad={10} />
                </div>
              </div>
            </Sequence>
          );
        })}
        {sc.lines.map((l, i) => (
          <div key={'l' + i} style={{position: 'absolute', left: l.x ?? 150, top: l.y ?? 300}}><Write l={l} t={t} /></div>
        ))}
        {sc.tag && t >= sc.tag.at && (
          <div style={{position: 'absolute', left: sc.tag.x, top: sc.tag.y, transform: `rotate(-3deg) scale(${(0.85 + 0.15 * OUT(clamp01((t - sc.tag.at) / 0.35))).toFixed(3)})`, transformOrigin: 'left center', opacity: OUT(clamp01((t - sc.tag.at) / 0.3)), background: K.yellow, padding: '12px 34px', borderRadius: 14, fontFamily: FONT, fontWeight: 900, fontSize: 66, color: K.black, boxShadow: '0 8px 22px rgba(0,0,0,0.18)', whiteSpace: 'nowrap'}}>{sc.tag.text}</div>
        )}
      </>
    );
  } else if (sc.kind === 'logo') {
    const q = OUT(clamp01((t - sc.at) / 0.6));
    const pz = `scale(${(0.9 + 0.1 * q + 0.03 * clamp01((t - sc.at) / 3)).toFixed(4)})`;
    body = sc.photo ? (
      <>
        <div style={{position: 'absolute', inset: 0, opacity: OUT(clamp01((t - sc.start) / 0.45))}}>
          <div style={{position: 'absolute', left: 140, top: 180, width: 900, height: 506, borderRadius: 16, background: '#fff', boxShadow: '0 10px 28px rgba(0,0,0,0.16)', transform: 'rotate(-1.5deg)'}}>
            <MediaBox m={sc.photo} x={10} y={10} w={880} h={486} t={t} sceneStart={sc.start} sceneEnd={sc.end} fps={fps} />
          </div>
        </div>
        <Outline x={150} y={190} w={880} h={486} t={t} at={sc.start} pad={10} />
        <Img src={staticFile(sc.logo)} style={{position: 'absolute', left: 1130, top: 360, width: 640, opacity: q, transform: pz}} />
      </>
    ) : <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 120}}><Img src={staticFile(sc.logo)} style={{height: 300, opacity: q, transform: pz}} /></AbsoluteFill>;
  } else if (sc.kind === 'roadmap') {
    const xs = [250, 600, 960, 1320, 1670], yBase = 470;
    const ys = xs.map((_, i) => yBase + (i % 2 ? 60 : -60));
    let d = `M${xs[0]},${ys[0]}`;
    for (let i = 1; i < xs.length; i++) d += ` C${xs[i - 1] + 180},${ys[i - 1]} ${xs[i] - 180},${ys[i]} ${xs[i]},${ys[i]}`;
    // path progress: reach stop i at its time
    const st = sc.stops.map((s) => s.at);
    let pp = 0;
    for (let i = 1; i < st.length; i++) pp += clamp01((t - st[i - 1]) / Math.max(0.3, st[i] - st[i - 1]) ) / (st.length - 1);
    body = (
      <>
        {sc.title && <div style={{position: 'absolute', left: 0, right: 0, top: 110, textAlign: 'center'}}><Write l={sc.title} t={t} align="center" /></div>}
        <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width="1920" height="1080">
          <path d={d} fill="none" stroke={K.black} strokeWidth={6} strokeDasharray="2 18" strokeLinecap="round" opacity={0.35} />
          <path d={d} fill="none" stroke={K.orange} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - IO(pp)} filter="url(#sk)" />
        </svg>
        {sc.stops.map((s, i) => {
          const q = OUT(clamp01((t - s.at) / 0.4));
          return (
            <React.Fragment key={i}>
              <div style={{position: 'absolute', left: xs[i] - 46, top: ys[i] - 46, width: 92, height: 92, borderRadius: 46, background: t >= s.at ? (i % 2 ? K.orange : K.yellow) : '#fff', border: `5px solid ${K.black}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 44, transform: `scale(${(0.8 + 0.2 * q).toFixed(3)})`, boxSizing: 'border-box'}}>{i + 1}</div>
              <div style={{position: 'absolute', left: xs[i] - 200, width: 400, top: ys[i] + (i % 2 ? 80 : -170), textAlign: 'center'}}><Write l={{text: s.text, at: s.at, size: 46, weight: 700}} t={t} align="center" /></div>
            </React.Fragment>
          );
        })}
      </>
    );
  } else if (sc.kind === 'stats') {
    body = (
      <div style={{position: 'absolute', left: 120, right: 120, top: 210, display: 'flex', justifyContent: 'space-between'}}>
        {sc.items.map((s, i) => {
          const q = OUT(clamp01((t - s.at) / 0.5));
          const n = Math.round(s.value * OUT(clamp01((t - s.at) / 1.6)));
          return (
            <div key={i} style={{width: 520, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, opacity: q, transform: `translateY(${((1 - q) * 30).toFixed(2)}px)`}}>
              <Icon k={s.icon} s={120} />
              <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1, color: K.black, fontVariantNumeric: 'tabular-nums'}}>{n.toLocaleString('en-IN')}{s.suffix}</div>
              <div style={{width: 120 * q, height: 8, borderRadius: 4, background: i % 2 ? K.orange : K.yellow}} />
              <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 46, textAlign: 'center', color: K.grey, whiteSpace: 'pre', lineHeight: 1.2}}>{s.label}</div>
            </div>
          );
        })}
      </div>
    );
  } else if (sc.kind === 'end') {
    const q = OUT(clamp01((t - sc.logoAt) / 0.6));
    const up = OUT(clamp01((t - sc.logoAt) / 0.8));
    body = (
      <>
        <div style={{position: 'absolute', left: 0, right: 0, top: 260 - up * 120, opacity: 1 - 0.65 * up, textAlign: 'center'}}>
          {sc.lines.map((l, i) => <div key={i} style={{marginBottom: 22}}><Write l={l} t={t} align="center" /></div>)}
        </div>
        {t >= sc.logoAt && <div style={{position: 'absolute', left: 0, right: 0, top: 470, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, opacity: q}}>
          <Img src={staticFile(sc.logo)} style={{height: 190, transform: `scale(${(0.92 + 0.08 * q).toFixed(4)})`}} />
          <Write l={sc.tagline} t={t} align="center" />
        </div>}
      </>
    );
  }
  return <AbsoluteFill style={{background: K.white, opacity: op}}>{body}</AbsoluteFill>;
};

// Pre-session countdown: remaining time of the video, bottom-left, on a faint pill.
const Countdown: React.FC<{label: string; total: number}> = ({label, total}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rem = Math.max(0, Math.ceil((total - f) / fps));
  const mm = String(Math.floor(rem / 60)).padStart(2, '0'), ss = String(rem % 60).padStart(2, '0');
  return (
    <div style={{position: 'absolute', left: 36, bottom: 30, padding: '14px 26px 14px 20px', borderRadius: 18, background: 'rgba(23,23,23,0.07)', border: '1.5px solid rgba(23,23,23,0.08)', display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT}}>
      <svg width="46" height="46" viewBox="0 0 40 40" fill="none" stroke={K.orange} strokeWidth={3.2} strokeLinecap="round">
        <circle cx="20" cy="21" r="15" />
        <path d={`M20 21 L${(20 + 9 * Math.sin((rem % 60) / 60 * 2 * Math.PI)).toFixed(2)} ${(21 - 9 * Math.cos((rem % 60) / 60 * 2 * Math.PI)).toFixed(2)}`} />
        <path d="M20 21 V13" opacity={0.5} />
        <path d="M15 3.5 H25" />
      </svg>
      <div style={{display: 'flex', flexDirection: 'column', lineHeight: 1.05}}>
        <div style={{fontSize: 27, fontWeight: 700, color: K.grey, letterSpacing: 0.2}}>{label}</div>
        <div style={{fontSize: 44, fontWeight: 900, color: K.black, fontVariantNumeric: 'tabular-nums', marginTop: 2}}>{mm}:{ss}</div>
      </div>
    </div>
  );
};

const Captions: React.FC<{c: PromoProps['captions']}> = ({c}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps;
  const cue = c.find((x) => t >= x.start && t < x.end);
  if (!cue) return null;
  const a = clamp01((t - cue.start) / 0.12);
  return (
    <div style={{position: 'absolute', left: 120, right: 120, top: 912, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 46, color: K.black, textAlign: 'center', opacity: a, lineHeight: 1.2}}>{cue.text}</div>
    </div>
  );
};

export const Promo: React.FC<PromoProps> = (p) => {
  const {fps} = p;
  return (
    <AbsoluteFill style={{background: K.white}}>
      <SketchFilter />
      {p.scenes.map((sc, i) => {
        const tail = i + 1 < p.scenes.length ? 0.45 : 0;
        const from = Math.round(sc.start * fps);
        const dur = Math.max(1, Math.round((sc.end + tail) * fps) - from);
        return <Sequence key={i} from={from} durationInFrames={dur}><SceneView sc={sc} p={p} /></Sequence>;
      })}
      <Img src={staticFile(p.logo)} style={{position: 'absolute', right: 28, top: 18, height: 96, opacity: 0.85}} />
      <Captions c={p.captions} />
      {p.timer && <Countdown label={p.timer.label} total={p.durationInFrames} />}
      <Audio src={staticFile(p.audio)} />
    </AbsoluteFill>
  );
};
