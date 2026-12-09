/** Low-pass cutoff that follows walking speed. Pure so it can be tested. Fully open is 14 kHz. */
export type FilterParams = { stillHz: number; speedStart: number; speedFull: number };
export const FILTER_OPEN_HZ = 14000;
/** Standing still (or slower than speedStart) → stillHz; at speedFull and above → fully open; log-interpolated in between.
 *  Defaults (430 Hz, 0, 2 m/s) reproduce the original hard-coded curve. */
export function filterCutoffHz(speed: number, p: FilterParams): number {
  const span = Math.max(0.1, p.speedFull - p.speedStart);
  const t = Math.min(1, Math.max(0, (Math.max(0, speed) - p.speedStart) / span));
  const still = Math.min(FILTER_OPEN_HZ - 1, Math.max(20, p.stillHz));
  return still * Math.pow(FILTER_OPEN_HZ / still, t);
}
