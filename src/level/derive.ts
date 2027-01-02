import type {
  BuiltLevel,
  DerivedLine,
  DerivedSide,
  LevelMap,
  LevelSectorDef,
  SectorWallOverride,
} from './types.ts';
import type { SurfaceId } from '../world/materials.ts';
import { LEVEL_LAYERS, type LevelLayer } from './layers.ts';
import { sectorCeilY, sectorWalkY } from './query.ts';

const STEP_HEIGHT_MAX = 0.65;
const MIN_HEADROOM = 1.75;
const SPLIT_EPS = 1e-3;

function edgeKey(a: number, b: number) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function defaultWallTex(sector: LevelSectorDef): SurfaceId {
  if (sector.tag === 'street' || sector.tag === 'plaza') return 'bart_entrance_wall';
  if (sector.tag === 'stairs') return 'stairs_riser';
  if (sector.tag === 'concourse' || sector.tag === 'platform') return 'station_wall_tile';
  if (sector.tag === 'tunnel') return 'concrete_station';
  if (sector.tag === 'train') return 'train_interior';
  return 'concrete_station';
}

function wallTex(
  sector: LevelSectorDef,
  other: LevelSectorDef | null,
  ov: SectorWallOverride | undefined,
  otherOv: SectorWallOverride | undefined,
  slot: 'middleTex' | 'upperTex' | 'lowerTex',
): SurfaceId {
  if (ov?.[slot]) return ov[slot]!;
  if (slot === 'lowerTex' && other && other.floor > sector.floor + 0.02) {
    if (otherOv?.lowerTex) return otherOv.lowerTex;
    if (otherOv?.middleTex) return otherOv.middleTex;
    if (other.tag === 'stairs') return 'stairs_riser';
  }
  if (slot === 'upperTex' && other && (other.ceil < sector.ceil - 0.02 || other.ceilSlope || sector.ceilSlope)) {
    if (otherOv?.upperTex) return otherOv.upperTex;
  }
  if (ov?.middleTex) return ov.middleTex;
  return defaultWallTex(sector);
}

interface DirectedSeg {
  si: number;
  edge: number;
  v1: number;
  v2: number;
  uStart: number;
}

function sideFor(
  map: LevelMap,
  seg: DirectedSeg,
  other: DirectedSeg | null,
): DerivedSide {
  const s = map.sectors[seg.si]!;
  const otherSec = other ? map.sectors[other.si]! : null;
  const ov = s.walls?.find((w) => w.edge === seg.edge);
  const otherOv = otherSec && other ? otherSec.walls?.find((w) => w.edge === other.edge) : undefined;
  const p1 = map.vertices[seg.v1]!;
  const p2 = map.vertices[seg.v2]!;
  return {
    sectorIndex: seg.si,
    edge: seg.edge,
    x1: p1.x,
    z1: p1.z,
    x2: p2.x,
    z2: p2.z,
    uStart: seg.uStart,
    middleTex: wallTex(s, otherSec, ov, otherOv, 'middleTex'),
    upperTex: wallTex(s, otherSec, ov, otherOv, 'upperTex'),
    lowerTex: wallTex(s, otherSec, ov, otherOv, 'lowerTex'),
    uOff: ov?.uOff ?? 0,
    vOff: ov?.vOff ?? 0,
    override: ov,
  };
}

/** Collider height at a linedef: plaza deck on street, pit tread underground. */
function sectorEdgeY(sec: LevelSectorDef): number {
  if (!sec.sky && sec.floor < 0.1) return sec.floor;
  return sectorWalkY(sec);
}

function computeBlocking(
  frontSec: LevelSectorDef,
  frontOv: SectorWallOverride | undefined,
  backSec: LevelSectorDef | null,
  backOv: SectorWallOverride | undefined,
  p1: { x: number; z: number },
  p2: { x: number; z: number },
): boolean {
  if (frontOv?.blocking === true || backOv?.blocking === true) return true;
  if (frontOv?.blocking === false || backOv?.blocking === false) return false;
  if (!backSec) {
    return !frontOv?.openSky;
  }
  if (Math.abs(sectorEdgeY(frontSec) - sectorEdgeY(backSec)) > STEP_HEIGHT_MAX) return true;
  const openBot = Math.max(
    sectorEdgeY(frontSec),
    sectorEdgeY(backSec),
    frontOv?.lowerTop ?? -Infinity,
    backOv?.lowerTop ?? -Infinity,
  );
  const frontCeil = frontSec.sky
    ? Infinity
    : Math.min(sectorCeilY(frontSec, p1.x, p1.z), sectorCeilY(frontSec, p2.x, p2.z));
  const backCeil = backSec.sky
    ? Infinity
    : Math.min(sectorCeilY(backSec, p1.x, p1.z), sectorCeilY(backSec, p2.x, p2.z));
  const openTop = Math.min(
    frontCeil,
    backCeil,
    frontOv?.upperBase ?? Infinity,
    backOv?.upperBase ?? Infinity,
  );
  if (openTop - openBot < MIN_HEADROOM) return true;
  return false;
}

/**
 * Derive linedefs strictly within one layer.
 * Performs collinear T-junction splitting against all vertices in the same layer so adjacent
 * sectors share exact two-sided linedefs with continuous left-to-right `uStart` (meters).
 */
export function deriveLines(map: LevelMap, layer: LevelLayer): DerivedLine[] {
  const layerVerts = new Set<number>();
  const layerSectors: number[] = [];
  for (let si = 0; si < map.sectors.length; si++) {
    const s = map.sectors[si]!;
    if (s.layer !== layer) continue;
    layerSectors.push(si);
    for (const vi of s.vertexIndices) layerVerts.add(vi);
  }
  const candVerts = [...layerVerts];
  const byUndirected = new Map<string, DirectedSeg[]>();

  for (const si of layerSectors) {
    const s = map.sectors[si]!;
    const verts = s.vertexIndices;
    for (let e = 0; e < verts.length; e++) {
      const va = verts[e]!;
      const vb = verts[(e + 1) % verts.length]!;
      const pa = map.vertices[va]!;
      const pb = map.vertices[vb]!;
      const dx = pb.x - pa.x;
      const dz = pb.z - pa.z;
      const lenSq = dx * dx + dz * dz;
      const edgeLen = Math.sqrt(lenSq);
      if (edgeLen < SPLIT_EPS) continue;

      const splits: { vi: number; t: number }[] = [];
      for (const vk of candVerts) {
        if (vk === va || vk === vb) continue;
        const pk = map.vertices[vk]!;
        const rx = pk.x - pa.x;
        const rz = pk.z - pa.z;
        const t = (rx * dx + rz * dz) / lenSq;
        if (t <= SPLIT_EPS / edgeLen || t >= 1 - SPLIT_EPS / edgeLen) continue;
        const perp = Math.abs(rx * dz - rz * dx) / edgeLen;
        if (perp < SPLIT_EPS) {
          splits.push({ vi: vk, t });
        }
      }
      splits.sort((a, b) => a.t - b.t);

      const chain = [va, ...splits.map((sp) => sp.vi), vb];
      let uFromVa = 0;
      for (let i = 0; i < chain.length - 1; i++) {
        const v1 = chain[i]!;
        const v2 = chain[i + 1]!;
        const p1 = map.vertices[v1]!;
        const p2 = map.vertices[v2]!;
        const segLen = Math.hypot(p2.x - p1.x, p2.z - p1.z);
        if (segLen < SPLIT_EPS) continue;
        // For CCW sector polygon, standing inside looking at edge va->vb, vb is on the LEFT.
        // Distance from left end (vb) to this segment's left vertex (v2) is edgeLen - (uFromVa + segLen).
        const uLeft = Math.max(0, edgeLen - (uFromVa + segLen));
        const key = edgeKey(v1, v2);
        const list = byUndirected.get(key) ?? [];
        list.push({ si, edge: e, v1, v2, uStart: uLeft });
        byUndirected.set(key, list);
        uFromVa += segLen;
      }
    }
  }

  const lines: DerivedLine[] = [];
  for (const [, dirs] of byUndirected) {
    const a = dirs[0]!;
    const b = dirs.find((d) => d.si !== a.si) ?? null;
    const p1 = map.vertices[a.v1]!;
    const p2 = map.vertices[a.v2]!;
    const front = sideFor(map, a, b);
    const back = b ? sideFor(map, b, a) : null;
    const frontSec = map.sectors[a.si]!;
    const backSec = b ? map.sectors[b.si]! : null;
    lines.push({
      layer,
      v1: a.v1,
      v2: a.v2,
      x1: p1.x,
      z1: p1.z,
      x2: p2.x,
      z2: p2.z,
      front,
      back,
      blocking: computeBlocking(frontSec, front.override, backSec, back?.override, p1, p2),
      length: Math.hypot(p2.x - p1.x, p2.z - p1.z),
    });
  }
  return lines;
}

function emptyLinesByLayer(): Record<LevelLayer, DerivedLine[]> {
  return { street: [], mezz: [], platform: [], train: [] };
}

export function buildLevel(map: LevelMap): BuiltLevel {
  const linesByLayer = emptyLinesByLayer();
  for (const layer of LEVEL_LAYERS) {
    linesByLayer[layer] = deriveLines(map, layer);
  }
  return { map, linesByLayer };
}
