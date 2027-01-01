import type { BuiltLevel, DerivedLine, DerivedSide, LevelMap, LevelSectorDef } from './types.ts';
import type { SurfaceId } from '../world/materials.ts';
import { LEVEL_LAYERS, type LevelLayer } from './layers.ts';

function edgeKey(a: number, b: number) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function wallTex(
  sector: LevelSectorDef,
  edge: number,
  slot: 'middleTex' | 'upperTex' | 'lowerTex',
  fallback: SurfaceId,
): SurfaceId {
  const ov = sector.walls?.find((w) => w.edge === edge);
  if (ov?.[slot]) return ov[slot]!;
  if (sector.tag === 'street' || sector.tag === 'plaza') return 'bart_entrance_wall';
  if (sector.tag === 'concourse' || sector.tag === 'platform') return 'station_wall_tile';
  if (sector.tag === 'train') return 'train_interior';
  return fallback;
}

function sideFor(map: LevelMap, sectorIndex: number, edge: number): DerivedSide {
  const s = map.sectors[sectorIndex]!;
  const ov = s.walls?.find((w) => w.edge === edge);
  return {
    sectorIndex,
    middleTex: wallTex(s, edge, 'middleTex', 'concrete_station'),
    upperTex: wallTex(s, edge, 'upperTex', 'concrete_station'),
    lowerTex: wallTex(s, edge, 'lowerTex', 'concrete_station'),
    uOff: ov?.uOff ?? 0,
    vOff: ov?.vOff ?? 0,
  };
}

function isBlocking(
  map: LevelMap,
  sector: LevelSectorDef,
  edge: number,
  twoSided: boolean,
  backIndex: number | null,
): boolean {
  const ov = sector.walls?.find((w) => w.edge === edge);
  if (ov?.blocking === false) return false;
  if (ov?.blocking === true) return true;
  if (twoSided && backIndex !== null) {
    const other = map.sectors[backIndex]!;
    if (Math.abs(sector.floor - other.floor) <= 0.62) return false;
  }
  return !twoSided;
}

export function deriveLines(map: LevelMap, layer: LevelLayer): DerivedLine[] {
  type Directed = { si: number; edge: number; v1: number; v2: number };
  const byUndirected = new Map<string, Directed[]>();

  for (let si = 0; si < map.sectors.length; si++) {
    const s = map.sectors[si]!;
    if (s.layer !== layer) continue;
    const verts = s.vertexIndices;
    for (let e = 0; e < verts.length; e++) {
      const v1 = verts[e]!;
      const v2 = verts[(e + 1) % verts.length]!;
      const key = edgeKey(v1, v2);
      const list = byUndirected.get(key) ?? [];
      list.push({ si, edge: e, v1, v2 });
      byUndirected.set(key, list);
    }
  }

  const lines: DerivedLine[] = [];
  for (const [, dirs] of byUndirected) {
    const a = dirs[0]!;
    const p1 = map.vertices[a.v1]!;
    const p2 = map.vertices[a.v2]!;
    const front = sideFor(map, a.si, a.edge);
    let back: DerivedSide | null = null;
    let twoSided = false;
    const other = dirs.find((d) => d.si !== a.si);
    if (other) {
      twoSided = true;
      back = sideFor(map, other.si, other.edge);
    }
    const sector = map.sectors[a.si]!;
    const backIndex = back?.sectorIndex ?? null;
    lines.push({
      v1: a.v1,
      v2: a.v2,
      x1: p1.x,
      z1: p1.z,
      x2: p2.x,
      z2: p2.z,
      front,
      back,
      blocking: isBlocking(map, sector, a.edge, twoSided, backIndex),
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