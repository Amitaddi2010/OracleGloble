/** The colour of the sky behind the app follows the reader's own clock. */
export type SkyPeriod = 'dawn' | 'day' | 'dusk' | 'night';

export function skyPeriod(hour: number): SkyPeriod {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

/** The turn from one angle to another by the shorter way round, -180 to 180. */
export function shortestTurn(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/**
 * Outline of the unlit part of the Moon on a circle of radius r centred on 0,0,
 * as seen from the northern hemisphere. Phase: 0 new, 90 first quarter, 180 full.
 */
export function moonShadowPath(phaseDeg: number, r: number): string {
  const phase = ((phaseDeg % 360) + 360) % 360;
  const waxing = phase <= 180;
  const p = waxing ? phase : 360 - phase;
  const bulge = Math.abs(Math.cos((p * Math.PI) / 180)) * r;
  const limb = waxing ? 0 : 1;
  const inner = p < 90 ? limb : 1 - limb;
  return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${bulge.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
