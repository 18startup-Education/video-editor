// The Color tab's grade for a layout that plays one source video (Testimonial, AlumniStory): the SVG
// filter (tone curve, wheels, RGB curves, LUT) plus the CSS part (contrast, saturation, brightness,
// exposure, lightness, hue) and the vignette, the same as the Edit layout draws per footage cut.
import React from 'react';
import {Grade, gradeTables} from './grade';

export const GradeDefs: React.FC<{gr?: Grade | null; id: string}> = ({gr, id}) => {
  const tb = gr ? gradeTables(gr) : null;
  if (!tb) return null;
  return (
    <svg width="0" height="0" style={{position: 'absolute'}}>
      <filter id={id} colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={tb.r} />
          <feFuncG type="table" tableValues={tb.g} />
          <feFuncB type="table" tableValues={tb.b} />
        </feComponentTransfer>
        {tb.matrix && <feColorMatrix type="matrix" values={tb.matrix} />}
      </filter>
    </svg>
  );
};

// The CSS filter string (undefined when there is no grade). Neutral values here are 1 (as recorded).
export const gradeCss = (gr: Grade | null | undefined, id: string): string | undefined => {
  if (!gr) return undefined;
  const svg = gradeTables(gr) ? `url(#${id}) ` : '';
  return `${svg}contrast(${gr.contrast ?? 1}) saturate(${gr.saturate ?? 1}) brightness(${((gr.brightness ?? 1) * Math.pow(2, gr.exposure ?? 0) * (1 + (gr.light ?? 0))).toFixed(4)})${gr.hue ? ` hue-rotate(${gr.hue}deg)` : ''}`;
};

export const Vignette: React.FC<{gr?: Grade | null}> = ({gr}) =>
  gr?.vignette ? <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${(0.85 * gr.vignette).toFixed(3)}) 100%)`}} /> : null;
