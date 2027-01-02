import earcut from 'earcut';
import type { BuiltLevel } from './types.ts';
import type { LevelLayer } from './layers.ts';
import { sectorCeilY } from './query.ts';

export type SightSurface = 'floor' | 'deck' | 'wall';

export interface SightlineHit {
  sectorId: string;
  surface: SightSurface;
  distance: number;
  /** World Y of hit point. */
  y: number;
  floorTex: string;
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

function rayTri(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): number | null {
  const e1x = bx - ax;
  const e1y = by - ay;
  const e1z = bz - az;
  const e2x = cx - ax;
  const e2y = cy - ay;
  const e2z = cz - az;
  const px = dy * e2z - dz * e2y;
  const py = dz * e2x - dx * e2z;
  const pz = dx * e2y - dy * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-9) return null;
  const inv = 1 / det;
  const tx = ox - ax;
  const ty = oy - ay;
  const tz = oz - az;
  const u = (tx * px + ty * py + tz * pz) * inv;
  if (u < 0 || u > 1) return null;
  const qx = ty * e1z - tz * e1y;
  const qy = tz * e1x - tx * e1z;
  const qz = tx * e1y - ty * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < 0 || u + v > 1) return null;
  const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
  return t > 0.02 ? t : null;
}

function pickHorizontals(
  level: BuiltLevel,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  layer: LevelLayer,
  surface: 'floor' | 'deck',
  yAt: (secIndex: number) => number | null,
  maxDist: number,
): SightlineHit | null {
  let best: SightlineHit | null = null;
  const { map } = level;
  for (let si = 0; si < map.sectors.length; si++) {
    const s = map.sectors[si]!;
    if (s.layer !== layer || s.tag === 'void') continue;
    const y = yAt(si);
    if (y === null) continue;
    const flat: number[] = [];
    const pos: { x: number; z: number }[] = [];
    for (const vi of s.vertexIndices) {
      const v = map.vertices[vi]!;
      flat.push(v.x, v.z);
      pos.push(v);
    }
    const tris = earcut(flat);
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i]!;
      const b = tris[i + 1]!;
      const c = tris[i + 2]!;
      const ax = pos[a]!.x;
      const az = pos[a]!.z;
      const bx = pos[b]!.x;
      const bz = pos[b]!.z;
      const cx = pos[c]!.x;
      const cz = pos[c]!.z;
      const t = rayTri(ox, oy, oz, dx, dy, dz, ax, y, az, bx, y, bz, cx, y, cz);
      if (t === null || t > maxDist) continue;
      if (best !== null && t >= best.distance) continue;
      best = {
        sectorId: s.id,
        surface,
        distance: t,
        y,
        floorTex: s.floorTex,
      };
    }
  }
  return best;
}

/** Analytic mesh pick for headless sightline tests (floor/deck only). */
export function pickSightline(
  level: BuiltLevel,
  px: number,
  eyeY: number,
  pz: number,
  yaw: number,
  pitch: number,
  layer: LevelLayer = 'street',
  maxDist = 40,
): SightlineHit | null {
  const cp = Math.cos(pitch);
  const dx = Math.cos(yaw) * cp;
  const dy = -Math.sin(pitch);
  const dz = Math.sin(yaw) * cp;
  const ox = px;
  const oy = eyeY;
  const oz = pz;

  const deckHit = pickHorizontals(level, ox, oy, oz, dx, dy, dz, layer, 'deck', (si) => {
    const s = level.map.sectors[si]!;
    if (s.deckY === undefined || !s.deckTex || s.floor < s.deckY - 0.35) return null;
    return s.deckY;
  }, maxDist);

  const floorHit = pickHorizontals(level, ox, oy, oz, dx, dy, dz, layer, 'floor', (si) => {
    const s = level.map.sectors[si]!;
    return s.floor;
  }, maxDist);

  const wallHit = pickWalls(level, ox, oy, oz, dx, dy, dz, layer, maxDist);

  let best: SightlineHit | null = null;
  for (const h of [deckHit, floorHit, wallHit]) {
    if (!h) continue;
    if (!best || h.distance < best.distance) best = h;
  }
  return best;
}

function pickWalls(
  level: BuiltLevel,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  layer: LevelLayer,
  maxDist: number,
): SightlineHit | null {
  let best: SightlineHit | null = null;
  for (const l of level.linesByLayer[layer]) {
    if (!l.blocking) continue;
    const sx = l.x2 - l.x1;
    const sz = l.z2 - l.z1;
    const len = Math.hypot(sx, sz);
    if (len < 1e-4) continue;
    const tx = ((l.x1 - ox) * sz - (l.z1 - oz) * sx) / (dx * sz - dz * sx + 1e-12);
    const u = ((l.x1 - ox) * dz - (l.z1 - oz) * dx) / (dx * sz - dz * sx + 1e-12);
    if (tx < 0.02 || tx > maxDist || u < 0 || u > 1) continue;
    const hitX = ox + dx * tx;
    const hitZ = oz + dz * tx;
    const frontSec = level.map.sectors[l.front.sectorIndex]!;
    const backSec = l.back ? level.map.sectors[l.back.sectorIndex]! : null;
    const y0 = Math.max(frontSec.floor, backSec?.floor ?? -Infinity);
    const y1 = Math.min(
      sectorCeilY(frontSec, hitX, hitZ),
      backSec ? sectorCeilY(backSec, hitX, hitZ) : Infinity,
    );
    const hitY = oy + dy * tx;
    if (hitY < y0 - 0.05 || hitY > y1 + 0.05) continue;
    if (best !== null && tx >= best.distance) continue;
    best = {
      sectorId: frontSec.id,
      surface: 'wall',
      distance: tx,
      y: hitY,
      floorTex: frontSec.floorTex,
    };
  }
  return best;
}

/** Hit point xz inside sector polygon (for deck-walk assertions). */
export function sectorAtXZ(level: BuiltLevel, px: number, pz: number, layer: LevelLayer): string | null {
  for (let si = 0; si < level.map.sectors.length; si++) {
    const s = level.map.sectors[si]!;
    if (s.layer !== layer) continue;
    if (pointInPoly(px, pz, s.vertexIndices, level.map.vertices)) return s.id;
  }
  return null;
}