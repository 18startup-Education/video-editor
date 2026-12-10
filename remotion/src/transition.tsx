// Transitions between two footage cuts (crossfade, dip to black / white, wipe, slide), after the
// transition set of OpenReel Video (MIT, (c) 2024-2026 Augustus Otu and contributors,
// github.com/Augani/openreel-video). A transition belongs to the incoming cut: segments[i].transition
// is how cut i-1 turns into cut i. It is centred on the cut, so nothing after it moves.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';

export type Transition = {type: 'crossfade' | 'dipBlack' | 'dipWhite' | 'wipe' | 'slide'; dur: number}; // dur in seconds
export const TRANSITIONS: Transition['type'][] = ['crossfade', 'dipBlack', 'dipWhite', 'wipe', 'slide'];

// Half of the transition, in frames (the part on each side of the cut).
export const trFrames = (t: Transition | null | undefined, fps: number): number =>
  t && TRANSITIONS.includes(t.type) && t.dur > 0 ? Math.max(1, Math.round((Math.min(3, t.dur) * fps) / 2)) : 0;

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

// One cut's layer: frame 0 is the start of its own sequence (which starts hIn frames before the cut).
// Coming in (tIn): it appears over the cut before it. Going out (tOut): only a slide moves it (the
// next cut covers it otherwise).
export const TransitionLayer: React.FC<{tIn: Transition | null; hIn: number; tOut: Transition | null; hOut: number; total: number; children: React.ReactNode}> = ({tIn, hIn, tOut, hOut, total, children}) => {
  const f = useCurrentFrame();
  let style: React.CSSProperties = {};
  let dip: string | null = null, dipOpacity = 0;
  if (tIn && hIn && f < 2 * hIn) {
    const p = ease(Math.min(1, Math.max(0, f / (2 * hIn))));
    if (tIn.type === 'crossfade') style = {opacity: p};
    else if (tIn.type === 'wipe') style = {clipPath: `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`};
    else if (tIn.type === 'slide') style = {transform: `translateX(${((1 - p) * 100).toFixed(2)}%)`};
    else { // dip: the colour rises over the old cut, then falls away from the new one
      dip = tIn.type === 'dipWhite' ? '#FFFFFF' : '#000000';
      const raw = Math.min(1, Math.max(0, f / (2 * hIn)));
      dipOpacity = 1 - Math.abs(2 * raw - 1);
      style = {opacity: raw >= 0.5 ? 1 : 0};
    }
  }
  if (tOut && hOut && tOut.type === 'slide' && f >= total - 2 * hOut) {
    const q = ease(Math.min(1, Math.max(0, (f - (total - 2 * hOut)) / (2 * hOut))));
    style = {...style, transform: `translateX(${(-q * 100).toFixed(2)}%)`};
  }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={style}>{children}</AbsoluteFill>
      {dip && dipOpacity > 0 && <AbsoluteFill style={{background: dip, opacity: dipOpacity}} />}
    </AbsoluteFill>
  );
};
