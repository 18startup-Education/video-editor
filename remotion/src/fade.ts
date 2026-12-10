// Fade in / fade out of a sound: the lower of two straight ramps, 0 -> 1 over fadeIn seconds at the
// start and 1 -> 0 over fadeOut seconds at the end (the same rule as OpenReel Video's clip fade
// envelope, MIT, github.com/Augani/openreel-video). t and total are in seconds.
export const fadeGain = (t: number, total: number, fadeIn?: number, fadeOut?: number): number => {
  let g = 1;
  if (fadeIn && fadeIn > 0) g = Math.min(g, t / fadeIn);
  if (fadeOut && fadeOut > 0) g = Math.min(g, (total - t) / fadeOut);
  return Math.max(0, Math.min(1, g));
};
