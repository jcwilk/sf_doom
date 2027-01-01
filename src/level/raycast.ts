import { activeLayerAtFloor } from './layers.ts';
import type { BuiltLevel, DerivedLine } from './types.ts';
import { allLines } from './types.ts';
import { sampleFloorY } from './query.ts';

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
  if (t < 0.05 || u < 0 || u > 1) return null;
  return t;
}

function linesForPlayer(level: BuiltLevel, px: number, pz: number, yaw: number): DerivedLine[] {
  const floor = sampleFloorY(level, px, pz);
  const layer = activeLayerAtFloor(floor);
  const pool = level.linesByLayer[layer];
  const fx = Math.cos(yaw);
  const fz = Math.sin(yaw);
  return pool.filter((l) => {
    if (!l.blocking) return false;
    const mx = (l.x1 + l.x2) / 2;
    const mz = (l.z1 + l.z2) / 2;
    const walkFloor = sampleFloorY(level, mx, mz);
    const frontFloor = level.map.sectors[l.front.sectorIndex]!.floor;
    if (Math.abs(walkFloor - frontFloor) > 0.12) return false;
  void fx;
  void fz;
    return true;
  });
}

/** Distance along view ray to nearest blocking wall at player floor (meters), or null if none within maxDist. */
export function nearestBlockingWallDistance(
  level: BuiltLevel,
  px: number,
  pz: number,
  yaw: number,
  maxDist = 80,
): number | null {
  const fx = Math.cos(yaw);
  const fz = Math.sin(yaw);
  let best: number | null = null;
  for (const l of linesForPlayer(level, px, pz, yaw)) {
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
): { ok: true } | { ok: false; distance: number } {
  const d = nearestBlockingWallDistance(level, px, pz, yaw);
  if (d !== null && d < minMeters) return { ok: false, distance: d };
  return { ok: true };
}

export function allBlockingLines(level: BuiltLevel): DerivedLine[] {
  return allLines(level).filter((l) => l.blocking);
}