// One-source layouts (Testimonial, AlumniStory): the parts of the source video that play, end to end.
// The Video Editor cuts footage by changing this list (nothing is re-encoded): srcParts = [{from, to}]
// in source seconds, in play order. A part with its own src is other footage put on V1 (shown full
// frame, with its own sound). No srcParts = the whole source from 0, as before.
import React from 'react';
import {Sequence} from 'remotion';

export type SrcPart = {from: number; to: number; src?: string};
export type PartInfo = {trimBefore: number; offset: number; src?: string; index: number};

// Renders children once per part, each in a Sequence at its place on the timeline. offset (frames) is
// where the part starts on the timeline: volume callbacks get frames relative to the part, so add it.
export const SrcChain: React.FC<{parts?: SrcPart[] | null; fps: number; children: (p: PartInfo) => React.ReactNode}> = ({parts, fps, children}) => {
  if (!parts?.length) return <>{children({trimBefore: 0, offset: 0, index: 0})}</>;
  let at = 0;
  return (
    <>
      {parts.map((pt, i) => {
        const a = Math.round(at * fps);
        at += Math.max(0, pt.to - pt.from);
        const b = Math.round(at * fps);
        if (b <= a) return null;
        return (
          <Sequence key={i} from={a} durationInFrames={b - a} layout="none">
            {children({trimBefore: Math.round(pt.from * fps), offset: a, src: pt.src, index: i})}
          </Sequence>
        );
      })}
    </>
  );
};
