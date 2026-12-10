// The Edit tab's adjustments on any timed clip (footage cuts, B-roll, cards, captions…): move, scale,
// opacity, rotation, 3D tilt, crop, blur, sharpen, glow, chroma key, blend mode and keyframes. The
// effect set follows OpenReel Video (MIT, (c) 2024-2026 Augustus Otu and contributors,
// github.com/Augani/openreel-video): video effects, blend modes, crop & transform, keyframes.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Key, keyAt} from './elements';

export type Fx = {
  x?: number; y?: number; scale?: number; opacity?: number;
  rotation?: number; rotX?: number; rotY?: number; // degrees
  cropL?: number; cropT?: number; cropR?: number; cropB?: number; // fractions of the frame
  blur?: number; sharpen?: number; glow?: number; // blur in px, sharpen / glow 0..1
  chroma?: 'green' | 'blue' | null; chromaAmt?: number; // chroma key: make the green / blue screen see-through
  blend?: string; // CSS mix-blend-mode
  keys?: Key[] | null; // keyframes (seconds from the clip's start) for x, y, scale, rotation, opacity
};

const plain = (f?: Fx) => !f || (
  (f.x ?? 0) === 0 && (f.y ?? 0) === 0 && (f.scale ?? 1) === 1 && (f.opacity ?? 1) === 1 && !f.rotation && !f.rotX && !f.rotY &&
  !f.cropL && !f.cropT && !f.cropR && !f.cropB && !f.blur && !f.sharpen && !f.glow && !f.chroma && !f.blend && !f.keys?.length);

let seq = 0;
const Inner: React.FC<{f: Fx; children: React.ReactNode}> = ({f, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [id] = React.useState(() => `fx${++seq}`);
  const k = keyAt(f.keys, frame / fps, {x: f.x ?? 0, y: f.y ?? 0, scale: f.scale ?? 1, rotation: f.rotation ?? 0, opacity: f.opacity ?? 1});
  const svgFx = (f.sharpen ?? 0) > 0 || (f.glow ?? 0) > 0 || !!f.chroma;
  const a = Math.min(1, f.sharpen ?? 0) * 1.2;
  const s = 1 + 4 * Math.max(0, Math.min(1, f.chromaAmt ?? 0.6)); // chroma key strength
  // Alpha from colour: 1 + s * ((other two) / 2 - key channel): a pure green (or blue) pixel goes clear,
  // greys, skin and whites stay solid.
  const alpha = f.chroma === 'blue' ? `${s / 2} ${s / 2} ${-s} 0 1` : `${s / 2} ${-s} ${s / 2} 0 1`;
  const crop = (f.cropL || f.cropT || f.cropR || f.cropB)
    ? `inset(${((f.cropT ?? 0) * 100).toFixed(2)}% ${((f.cropR ?? 0) * 100).toFixed(2)}% ${((f.cropB ?? 0) * 100).toFixed(2)}% ${((f.cropL ?? 0) * 100).toFixed(2)}%)` : undefined;
  const filter = [(f.blur ?? 0) > 0 ? `blur(${f.blur}px)` : '', svgFx ? `url(#${id})` : ''].filter(Boolean).join(' ');
  return (
    <AbsoluteFill style={{
      transform: `translate(${k.x}px, ${k.y}px) perspective(1600px) rotateX(${f.rotX ?? 0}deg) rotateY(${f.rotY ?? 0}deg) rotate(${k.rotation}deg) scale(${k.scale})`,
      opacity: k.opacity, clipPath: crop, filter: filter || undefined, mixBlendMode: (f.blend as React.CSSProperties['mixBlendMode']) || undefined,
    }}>
      {svgFx && (
        <svg width="0" height="0" style={{position: 'absolute'}}>
          <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            {a > 0 && <feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix={`0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`} result="sharp" />}
            {(f.glow ?? 0) > 0 && <>
              <feGaussianBlur in={a > 0 ? 'sharp' : 'SourceGraphic'} stdDeviation={6 + 18 * (f.glow ?? 0)} result="soft" />
              <feComponentTransfer in="soft" result="bright"><feFuncR type="linear" slope={1 + f.glow!} /><feFuncG type="linear" slope={1 + f.glow!} /><feFuncB type="linear" slope={1 + f.glow!} /></feComponentTransfer>
              <feBlend in={a > 0 ? 'sharp' : 'SourceGraphic'} in2="bright" mode="screen" result="glowed" />
            </>}
            {f.chroma && <feColorMatrix type="matrix" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  ${alpha}`} />}
          </filter>
        </svg>
      )}
      {children}
    </AbsoluteFill>
  );
};

export const FxWrap: React.FC<{f?: Fx; children: React.ReactNode}> = ({f, children}) => (plain(f) ? <>{children}</> : <Inner f={f!}>{children}</Inner>);
