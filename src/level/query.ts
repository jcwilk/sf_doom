import type { Aabb } from '../world/collision.ts';
import type { BuiltLevel } from './types.ts';
import { allLines } from './types.ts';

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

function sectorCentroid(level: BuiltLevel, si: number) {
  const s = level.map.sectors[si]!;
  let x = 0;
  let z = 0;
  for (const vi of s.vertexIndices) {
    x += level.map.vertices[vi]!.x;
    z += level.map.vertices[vi]!.z;
  }
  const n = s.vertexIndices.length;
  return { x: x / n, z: z / n };
}

export const STEP_HEIGHT_MAX = 0.62;

export function sectorsAtPoint(level: BuiltLevel, px: number, pz: number): number[] {
  const out: number[] = [];
  const { map } = level;
  for (let si = 0; si < map.sectors.length; si++) {
    const s = map.sectors[si]!;
    if (pointInPoly(px, pz, s.vertexIndices, map.vertices)) out.push(si);
  }
  return out;
}

export function sampleFloorY(level: BuiltLevel, px: number, pz: number): number {
  const hits = sectorsAtPoint(level, px, pz);
  if (!hits.length) return 0;
  let best = -Infinity;
  for (const si of hits) {
    const s = level.map.sectors[si]!;
    if (s.tag === 'void') continue;
    best = Math.max(best, s.floor);
  }
  return best > -Infinity ? best : 0;
}

export function buildSectorColliders(level: BuiltLevel): Aabb[] {
  const boxes: Aabb[] = [];
  const thick = 0.45;
  for (const l of allLines(level)) {
    if (!l.blocking) continue;
    const mx = (l.x1 + l.x2) / 2;
    const mz = (l.z1 + l.z2) / 2;
    const walkFloor = sampleFloorY(level, mx, mz);
    const frontFloor = level.map.sectors[l.front.sectorIndex]!.floor;
    if (Math.abs(walkFloor - frontFloor) > 0.08) continue;

    const c = sectorCentroid(level, l.front.sectorIndex);
    const dx = l.x2 - l.x1;
    const dz = l.z2 - l.z1;
    const len = Math.hypot(dx, dz) || 1;
    let nx = -dz / len;
    let nz = dx / len;
    if (nx * (c.x - mx) + nz * (c.z - mz) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const offX = nx * thick;
    const offZ = nz * thick;
    const minX = Math.min(l.x1, l.x2, l.x1 + offX, l.x2 + offX);
    const maxX = Math.max(l.x1, l.x2, l.x1 + offX, l.x2 + offX);
    const minZ = Math.min(l.z1, l.z2, l.z1 + offZ, l.z2 + offZ);
    const maxZ = Math.max(l.z1, l.z2, l.z1 + offZ, l.z2 + offZ);
    boxes.push({ minX, maxX, minZ, maxZ });
  }
  if (level.map.id === 'testbox') {
    const m = 0.55;
    boxes.push({ minX: -m, maxX: 21 + m, minZ: -m, maxZ: 0 });
    boxes.push({ minX: -m, maxX: 21 + m, minZ: 20, maxZ: 20 + m });
    boxes.push({ minX: -m, maxX: 0, minZ: -m, maxZ: 20 + m });
    boxes.push({ minX: 21, maxX: 21 + m, minZ: -m, maxZ: 20 + m });
  } else {
    boxes.push({ minX: -52, maxX: 52, minZ: 82, maxZ: 84 });
    boxes.push({ minX: -52, maxX: 52, minZ: -84, maxZ: -82 });
    boxes.push({ minX: -52, maxX: -50, minZ: -82, maxZ: 82 });
    boxes.push({ minX: 50, maxX: 52, minZ: -82, maxZ: 82 });
  }
  return boxes;
}