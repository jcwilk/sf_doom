/** Sector-like area brightness (0–1); combined with distance bands and time of day. */
export type SectorId =
  | 'street'
  | 'plaza'
  | 'stairs'
  | 'concourse'
  | 'platform'
  | 'tunnel'
  | 'train';

export const SECTOR_BRIGHTNESS: Record<SectorId, number> = {
  street: 1.0,
  plaza: 1.0,
  stairs: 0.98,
  concourse: 0.96,
  platform: 0.95,
  tunnel: 0.8,
  train: 1.0,
};

export function sectorAt(px: number, pz: number): SectorId {
  if (px >= 0 && px <= 22 && pz >= 0 && pz <= 22) return 'plaza';
  if (Math.abs(px) < 5 && pz >= -2 && pz <= 8) return 'platform';
  if (Math.abs(px) < 18 && pz < -2 && pz > -22) return 'concourse';
  if (pz < -8 && pz > -42 && px < 40) return 'stairs';
  if (
    (px > 6 && pz > 6 && pz < 40) ||
    (px < -6 && pz < -6 && pz > -44) ||
    (Math.abs(px) < 14 && Math.abs(pz) < 12)
  ) {
    return 'plaza';
  }
  return 'street';
}

export function distanceLightBand(dist: number): number {
  const t = Math.max(0, Math.min(1, (dist - 10) / 45));
  return 1 - t * 0.24;
}

export interface TodLighting {
  global: number;
  sky: [number, number, number];
  fog: [number, number, number];
}

export function todLighting(t: number): TodLighting {
  const night = t > 0.72 || t < 0.22;
  const dusk = (t > 0.55 && t <= 0.72) || (t >= 0.22 && t < 0.32);
  if (night) {
    return { global: 0.45, sky: [0.06, 0.08, 0.24], fog: [0.05, 0.06, 0.18] };
  }
  if (dusk) {
    return { global: 0.78, sky: [0.68, 0.4, 0.36], fog: [0.5, 0.32, 0.28] };
  }
  return { global: 1, sky: [0.56, 0.6, 1.0], fog: [0.7, 0.74, 1.0] };
}

export function stairStepHeight(pz: number): number {
  const t = Math.min(1, Math.max(0, (-pz - 10) / 26));
  return -t * 8;
}