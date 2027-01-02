import type { LevelLayer } from './layers.ts';
import { lineDeckHeightBounds } from './query.ts';
import type { BuiltLevel, DerivedLine } from './types.ts';
import { allLines } from './types.ts';

function raySegHit(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): number | null {
  const sx = x2 - x1;
  const sz = z2 - z1;
  const denom = dx * sz - dz * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((x1 - ox) * sz - (z1 - oz) * sx) / denom;
  const u = ((x1 - ox) * dz - (z1 - oz) * dx) / denom;
  if (t < 0.001 || u < 0 || u > 1) return null;
  return t;
}

/** Distance along view ray to nearest blocking wall on `layer` (meters), or null if none within maxDist. */
export function nearestBlockingWallDistance(
  level: BuiltLevel,
  px: number,
  pz: number,
  yaw: number,
  maxDist = 80,
  layer: LevelLayer = 'street',
  footY?: number,
): number | null {
  const fx = Math.cos(yaw);
  const fz = Math.sin(yaw);
  let best: number | null = null;
  for (const l of level.linesByLayer[layer]) {
    if (!l.blocking) continue;
    if (footY !== undefined) {
      const bounds = lineDeckHeightBounds(level, l);
      if (bounds.maxY !== undefined && footY > bounds.maxY) continue;
      if (bounds.minY !== undefined && footY < bounds.minY) continue;
    }
    const t = raySegHit(px, pz, fx, fz, l.x1, l.z1, l.x2, l.z2);
    if (t === null || t > maxDist) continue;
    if (best === null || t < best) best = t;
  }
  return best;
}

export function assertCaptureClearance(
  level: BuiltLevel,
  px: number,
  pz: number,
  yaw: number,
  minMeters = 2,
  layer: LevelLayer = 'street',
): { ok: true } | { ok: false; distance: number } {
  const d = nearestBlockingWallDistance(level, px, pz, yaw, 80, layer);
  if (d !== null && d < minMeters) return { ok: false, distance: d };
  return { ok: true };
}

export function allBlockingLines(level: BuiltLevel): DerivedLine[] {
  return allLines(level).filter((l) => l.blocking);
}
