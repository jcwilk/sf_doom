import type { LevelMap, LevelSectorDef, LevelThing, LevelVertex, SectorWallOverride } from './types.ts';
import type { SurfaceId } from '../world/materials.ts';
import type { LevelAreaTag } from './types.ts';
import type { LevelLayer } from './layers.ts';
import { inferSectorLayer } from './inferLayer.ts';

export class LevelAuthor {
  vertices: LevelVertex[] = [];
  sectors: LevelSectorDef[] = [];
  things: LevelThing[] = [];
  private vertKey = new Map<string, number>();

  constructor(public id: string, public note?: string) {}

  vertex(x: number, z: number): number {
    const key = `${x.toFixed(4)},${z.toFixed(4)}`;
    const hit = this.vertKey.get(key);
    if (hit !== undefined) return hit;
    const i = this.vertices.length;
    this.vertices.push({ x, z });
    this.vertKey.set(key, i);
    return i;
  }

  rectVerts(minX: number, minZ: number, maxX: number, maxZ: number): number[] {
    const a = this.vertex(minX, minZ);
    const b = this.vertex(maxX, minZ);
    const c = this.vertex(maxX, maxZ);
    const d = this.vertex(minX, maxZ);
    return [a, b, c, d];
  }

  sector(
    id: string,
    verts: number[],
    floor: number,
    ceil: number,
    floorTex: SurfaceId,
    ceilTex: SurfaceId,
    tag: LevelAreaTag,
    opts?: { sky?: boolean; light?: number; walls?: SectorWallOverride[]; layer?: LevelLayer },
  ) {
    this.sectors.push({
      id,
      vertexIndices: verts,
      floor,
      ceil,
      sky: opts?.sky,
      floorTex,
      ceilTex,
      light: opts?.light ?? 1,
      tag,
      layer: opts?.layer ?? inferSectorLayer(tag, floor),
      walls: opts?.walls,
    });
  }

  rect(
    id: string,
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    floor: number,
    ceil: number,
    floorTex: SurfaceId,
    ceilTex: SurfaceId,
    tag: LevelAreaTag,
    opts?: { sky?: boolean; light?: number; walls?: SectorWallOverride[]; layer?: LevelLayer },
  ) {
    this.sector(id, this.rectVerts(minX, minZ, maxX, maxZ), floor, ceil, floorTex, ceilTex, tag, opts);
  }

  thing(t: LevelThing) {
    this.things.push(t);
  }

  build(): LevelMap {
    return { id: this.id, note: this.note, vertices: this.vertices, sectors: this.sectors, things: this.things };
  }
}