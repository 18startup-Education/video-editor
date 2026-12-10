// Colour grade -> SVG filter tables (one per channel) and a colour matrix. The tools follow OpenReel
// Video's colour grading (MIT, (c) 2024-2026 Augustus Otu and contributors,
// github.com/Augani/openreel-video): lift / gamma / gain wheels, RGB + master curves and LUTs.
// Order per channel: wheels -> channel curve -> master curve -> tone sliders -> LUT (its per-channel
// part), then the LUT's colour matrix. A .cube LUT is a 3D table, which SVG filters cannot apply, so
// the Studio page fits it as three channel curves (its grey axis) plus a 3 x 3 matrix (the colour
// cross-talk). Contrast, saturation and brightness stay CSS filters after this.

export type Pt = [number, number];
export type GradeCurve = {contrast?: number; brightness?: number; highlights?: number; blacks?: number; whites?: number; mids?: number};
export type Grade = {
  contrast?: number; saturate?: number; brightness?: number; exposure?: number; vignette?: number;
  hue?: number; light?: number; // HSL: hue shift in degrees, lightness -1..1
  curve?: GradeCurve; // the tone sliders
  wheels?: {lift?: number[]; gamma?: number[]; gain?: number[]} | null; // [r, g, b] offsets, about -0.3..0.3
  curves?: {m?: Pt[]; r?: Pt[]; g?: Pt[]; b?: Pt[]} | null; // control points 0..1 (the ends are 0,0 and 1,1 unless given)
  lut?: {name?: string; r: number[]; g: number[]; b: number[]; m?: number[]; mix?: number} | null;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// The tone sliders (contrast, brightness, mids, highlights, blacks, whites are fractions: 0.05 = +5%).
export const tone = (c: GradeCurve | undefined) => (x: number) => {
  if (!c) return x;
  let y = (x - 0.5) * (1 + (c.contrast ?? 0)) + 0.5;
  y *= 1 + (c.brightness ?? 0);
  y += (c.mids ?? 0) * x * (1 - x);
  y += (c.highlights ?? 0) * sm(0.5, 1, x);
  y += (c.blacks ?? 0) * (1 - sm(0, 0.3, x));
  y += (c.whites ?? 0) * sm(0.75, 1, x);
  y = y < 0.85 ? y : 0.85 + 0.15 * Math.tanh((y - 0.85) / 0.15); // soft shoulder, no hard clipping
  return clamp01(y);
};

// A smooth curve through control points that never overshoots (monotone cubic, Fritsch-Carlson).
export const curveFn = (raw: Pt[] | undefined) => {
  if (!raw || !raw.length) return (x: number) => x;
  const pts = [...raw].map(([x, y]) => [clamp01(x), clamp01(y)] as Pt).sort((a, b) => a[0] - b[0]);
  if (pts[0][0] > 0) pts.unshift([0, 0]);
  if (pts[pts.length - 1][0] < 1) pts.push([1, 1]);
  const n = pts.length;
  const d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / Math.max(1e-6, pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x: number) => {
    x = clamp01(x);
    let i = 0;
    while (i < n - 2 && x > pts[i + 1][0]) i++;
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = Math.max(1e-6, x1 - x0), t = (x - x0) / h;
    const t2 = t * t, t3 = t2 * t;
    return clamp01((2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1]);
  };
};

// Linear look-up in evenly spaced samples (a LUT channel).
const sample = (s: number[], x: number) => {
  if (!s || s.length < 2) return x;
  const p = clamp01(x) * (s.length - 1), i = Math.min(s.length - 2, Math.floor(p)), f = p - i;
  return s[i] * (1 - f) + s[i + 1] * f;
};

const hasWheels = (w: Grade['wheels']) => !!w && ['lift', 'gamma', 'gain'].some((k) => (w as Record<string, number[] | undefined>)[k]?.some((v) => Math.abs(v) > 1e-4));
const hasCurves = (c: Grade['curves']) => !!c && (['m', 'r', 'g', 'b'] as const).some((k) => (c[k]?.length ?? 0) > 0);

// The three channel tables for an SVG feComponentTransfer, or null when the grade needs none.
export const gradeTables = (gr: Grade): {r: string; g: string; b: string; matrix: string | null} | null => {
  const lut = gr.lut && gr.lut.r?.length > 1 ? gr.lut : null;
  if (!gr.curve && !hasWheels(gr.wheels) && !hasCurves(gr.curves) && !lut) return null;
  const t = tone(gr.curve), master = curveFn(gr.curves?.m);
  const mix = lut ? clamp01(lut.mix ?? 1) : 0;
  const ch = (c: 0 | 1 | 2) => {
    const lift = gr.wheels?.lift?.[c] ?? 0, gamma = gr.wheels?.gamma?.[c] ?? 0, gain = gr.wheels?.gain?.[c] ?? 0;
    const own = curveFn(gr.curves?.[(['r', 'g', 'b'] as const)[c]]);
    const lc = lut ? [lut.r, lut.g, lut.b][c] : null;
    const out: string[] = [];
    for (let i = 0; i <= 64; i++) {
      let v = i / 64;
      v = clamp01(v * (1 + gain) + lift * (1 - v)); // lift moves the shadows, gain the highlights
      v = Math.pow(v, 1 / Math.max(0.2, 1 + gamma * 2)); // gamma bends the midtones
      v = t(master(own(v)));
      if (lc) v = v * (1 - mix) + sample(lc, v) * mix;
      out.push(clamp01(v).toFixed(4));
    }
    return out.join(' ');
  };
  let matrix: string | null = null;
  if (lut?.m && lut.m.length === 9 && mix > 0) {
    const M = lut.m.map((v, i) => v * mix + (i % 4 === 0 ? 1 - mix : 0));
    matrix = [M[0], M[1], M[2], 0, 0, M[3], M[4], M[5], 0, 0, M[6], M[7], M[8], 0, 0, 0, 0, 0, 1, 0].map((v) => Number(v.toFixed(5))).join(' ');
  }
  return {r: ch(0), g: ch(1), b: ch(2), matrix};
};
