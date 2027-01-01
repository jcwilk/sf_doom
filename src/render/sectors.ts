/** Sector-like area brightness (0–1); combined with distance bands and time of day. */
import { PLATFORM_Z_MIN } from '../world/level16.ts';

export type SectorId =
  | 'street'
  | 'plaza'
  | 'stairs'
  | 'concourse'
  | 'platform'
  | 'tunnel'
  | 'train';

export const SECTOR_BRIGHTNESS: Record<SectorId, number> = {
  street: 1,
  plaza: 0.94,
  stairs: 0.78,
  concourse: 0.82,
  platform: 0.76,
  tunnel: 0.62,
  train: 0.88,
};

export function sectorAt(px: number, pz: number): SectorId {
  if (Math.abs(px) < 5 && pz >= PLATFORM_Z_MIN - 1 && pz < 52) return 'platform';
  if (Math.abs(px) < 18 && pz < PLATFORM_Z_MIN && pz > -22) return 'concourse';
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
  if (dist < 5) return 1;
  if (dist < 11) return 0.82;
  if (dist < 18) return 0.66;
  if (dist < 26) return 0.52;
  if (dist < 34) return 0.4;
  return 0.32;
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
    return { global: 0.42, sky: [0.1, 0.12, 0.28], fog: [0.08, 0.1, 0.22] };
  }
  if (dusk) {
    return { global: 0.72, sky: [0.45, 0.32, 0.28], fog: [0.38, 0.28, 0.24] };
  }
  return { global: 1, sky: [0.42, 0.52, 0.72], fog: [0.48, 0.56, 0.68] };
}

export function stairStepHeight(pz: number): number {
  const t = Math.min(1, Math.max(0, (-pz - 10) / 26));
  return -t * 8;
}