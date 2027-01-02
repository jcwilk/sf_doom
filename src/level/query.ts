import type { Aabb } from '../world/collision.ts';
import type { BuiltLevel, LevelPortal, LevelSectorDef } from './types.ts';
import { LEVEL_LAYERS, type LevelLayer } from './layers.ts';

export function sectorCeilY(sec: LevelSectorDef, x: number, z: number): number {
  const sl = sec.ceilSlope;
  if (!sl) return sec.ceil;
  const span = sl.c1 - sl.c0;
  if (Math.abs(span) < 1e-6) return sl.y0;
  const coord = sl.axis === 'x' ? x : z;
  const t = (coord - sl.c0) / span;
  return sl.y0 + (sl.y1 - sl.y0) * t;
}

function pointInPoly(px: number, pz: number, verts: number[], vertices: { x: number; z: number }[]) {
  let inside = false;
  const n = verts.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = vertices[verts[i]!]!.x;
    const zi = vertices[verts[i]!]!.z;
    const xj = vertices[verts[j]!]!.x;
    const zj = vertices[verts[j]!]!.z;
    const hit = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

export const STEP_HEIGHT_MAX = 0.65;

export function sectorsAtPoint(
  level: BuiltLevel,
  px: number,
  pz: number,
  layer?: LevelLayer,
): number[] {
  const out: number[] = [];
  const { map } = level;
  for (let si = 0; si < map.sectors.length; si++) {
    const s = map.sectors[si]!;
    if (layer && s.layer !== layer) continue;
    if (pointInPoly(px, pz, s.vertexIndices, map.vertices)) out.push(si);
  }
  return out;
}

export function sampleFloorY(
  level: BuiltLevel,
  px: number,
  pz: number,
  layer?: LevelLayer,
  currentFootY?: number,
): number {
  const hits = sectorsAtPoint(level, px, pz, layer);
  if (!hits.length) {
    if (layer === 'mezz') return -8;
    if (layer === 'platform' || layer === 'train') return -13.5;
    return 0;
  }
  let best = -Infinity;
  for (const si of hits) {
    const s = level.map.sectors[si]!;
    if (s.tag === 'void') continue;
    const h =
      s.deckY !== undefined && currentFootY !== undefined && currentFootY >= s.deckY - 0.8
        ? s.deckY
        : s.floor;
    best = Math.max(best, h);
  }
  return best > -Infinity ? best : 0;
}

/** World ceiling height (meters) at (px, pz) in the active layer. Returns Infinity for open-sky sectors. */
export function sampleCeilY(
  level: BuiltLevel,
  px: number,
  pz: number,
  layer?: LevelLayer,
  currentFootY?: number,
): number {
  const hits = sectorsAtPoint(level, px, pz, layer);
  if (!hits.length) return Infinity;
  let lowest = Infinity;
  for (const si of hits) {
    const s = level.map.sectors[si]!;
    if (s.tag === 'void' || s.sky) continue;
    if (s.deckY !== undefined && currentFootY !== undefined && currentFootY >= s.deckY - 0.8) {
      continue;
    }
    lowest = Math.min(lowest, sectorCeilY(s, px, pz));
  }
  return lowest;
}

export function findPortalTransition(
  level: BuiltLevel,
  currentLayer: LevelLayer,
  px: number,
  pz: number,
  footY?: number,
): LevelPortal | null {
  for (const p of level.map.portals ?? []) {
    if (p.fromLayer !== currentLayer) continue;
    if (px >= p.minX && px <= p.maxX && pz >= p.minZ && pz <= p.maxZ) {
      if (footY !== undefined) {
        if (p.minY !== undefined && footY < p.minY) continue;
        if (p.maxY !== undefined && footY > p.maxY) continue;
      }
      return p;
    }
  }
  return null;
}

export function lineDeckHeightBounds(
  level: BuiltLevel,
  l: import('./types.ts').DerivedLine,
): { minY?: number; maxY?: number; deckRailingMinY?: number } {
  if (!l.back) return {};
  const fSec = level.map.sectors[l.front.sectorIndex]!;
  const bSec = level.map.sectors[l.back.sectorIndex]!;
  const deckSec = fSec.deckY !== undefined ? fSec : bSec.deckY !== undefined ? bSec : null;
  const otherSec = deckSec === fSec ? bSec : fSec;
  if (!deckSec || otherSec.deckY !== undefined) return {};
  const deckY = deckSec.deckY!;
  if (otherSec.floor >= deckY - 0.15) {
    return { maxY: deckY - 0.3 };
  }
  if (otherSec.sky && otherSec.floor < deckY - STEP_HEIGHT_MAX) {
    return { deckRailingMinY: deckY - 0.3 };
  }
  return {};
}

export function buildSectorCollidersByLayer(level: BuiltLevel): Record<LevelLayer, Aabb[]> {
  const byLayer: Record<LevelLayer, Aabb[]> = {
    street: [],
    mezz: [],
    platform: [],
    train: [],
  };
  const halfThick = 0.08;
  for (const layer of LEVEL_LAYERS) {
    const boxes = byLayer[layer];
    for (const l of level.linesByLayer[layer]) {
      const bounds = lineDeckHeightBounds(level, l);
      const dx = l.x2 - l.x1;
      const dz = l.z2 - l.z1;
      const len = Math.hypot(dx, dz);
      if (len < 1e-4) continue;
      if (bounds.deckRailingMinY !== undefined) {
        boxes.push({
          minX: Math.min(l.x1, l.x2) - halfThick,
          maxX: Math.max(l.x1, l.x2) + halfThick,
          minZ: Math.min(l.z1, l.z2) - halfThick,
          maxZ: Math.max(l.z1, l.z2) + halfThick,
          minY: bounds.deckRailingMinY,
        });
      }
      if (!l.blocking) continue;
      // Push collider strip slightly into the solid/blocked side (opposite of front inward normal)
      // for 1-sided lines, or centered for 2-sided blocking lines.
      const nx = -dz / len;
      const nz = dx / len;
      if (!l.back) {
        const offX = -nx * (halfThick * 2);
        const offZ = -nz * (halfThick * 2);
        boxes.push({
          minX: Math.min(l.x1, l.x2, l.x1 + offX, l.x2 + offX),
          maxX: Math.max(l.x1, l.x2, l.x1 + offX, l.x2 + offX),
          minZ: Math.min(l.z1, l.z2, l.z1 + offZ, l.z2 + offZ),
          maxZ: Math.max(l.z1, l.z2, l.z1 + offZ, l.z2 + offZ),
        });
      } else {
        boxes.push({
          minX: Math.min(l.x1, l.x2) - halfThick,
          maxX: Math.max(l.x1, l.x2) + halfThick,
          minZ: Math.min(l.z1, l.z2) - halfThick,
          maxZ: Math.max(l.z1, l.z2) + halfThick,
          ...(bounds.maxY !== undefined ? { maxY: bounds.maxY } : {}),
          ...(bounds.minY !== undefined ? { minY: bounds.minY } : {}),
        });
      }
    }
  }
  if (level.map.id === 'testbox') {
    const m = 0.5;
    byLayer.street.push({ minX: -m, maxX: 21 + m, minZ: -m, maxZ: 0 });
    byLayer.street.push({ minX: -m, maxX: 21 + m, minZ: 25, maxZ: 25 + m });
    byLayer.street.push({ minX: -m, maxX: 0, minZ: -m, maxZ: 25 + m });
    byLayer.street.push({ minX: 20, maxX: 21 + m, minZ: -m, maxZ: 25 + m });
  } else {
    byLayer.street.push({ minX: -62, maxX: 62, minZ: 60, maxZ: 62 });
    byLayer.street.push({ minX: -62, maxX: 62, minZ: -62, maxZ: -60 });
    byLayer.street.push({ minX: -62, maxX: -60, minZ: -62, maxZ: 62 });
    byLayer.street.push({ minX: 60, maxX: 62, minZ: -62, maxZ: 62 });
  }
  return byLayer;
}

export function buildSectorColliders(level: BuiltLevel): Aabb[] {
  return buildSectorCollidersByLayer(level).street;
}
