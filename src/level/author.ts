import type {
  LevelAreaTag,
  LevelMap,
  LevelPortal,
  LevelSectorDef,
  LevelThing,
  LevelVertex,
  SectorCeilSlope,
  SectorWallOverride,
} from './types.ts';
import type { SurfaceId } from '../world/materials.ts';
import type { LevelLayer } from './layers.ts';
import { inferSectorLayer } from './inferLayer.ts';

export interface SectorOpts {
  sky?: boolean;
  light?: number;
  walls?: SectorWallOverride[];
  layer?: LevelLayer;
  floorRot?: number;
  ceilSlope?: SectorCeilSlope;
  deckY?: number;
  deckTex?: SurfaceId;
}

export class LevelAuthor {
  vertices: LevelVertex[] = [];
  sectors: LevelSectorDef[] = [];
  things: LevelThing[] = [];
  portals: LevelPortal[] = [];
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

  /** Counter-clockwise rectangle: edges 0=south(minZ), 1=east(maxX), 2=north(maxZ), 3=west(minX). */
  rectVerts(minX: number, minZ: number, maxX: number, maxZ: number): number[] {
    const a = this.vertex(minX, minZ);
    const b = this.vertex(maxX, minZ);
    const c = this.vertex(maxX, maxZ);
    const d = this.vertex(minX, maxZ);
    return [a, b, c, d];
  }

  private signedAreaXZ(verts: number[]): number {
    let area = 0;
    for (let i = 0; i < verts.length; i++) {
      const a = this.vertices[verts[i]!]!;
      const b = this.vertices[verts[(i + 1) % verts.length]!]!;
      area += a.x * b.z - b.x * a.z;
    }
    return area * 0.5;
  }

  sector(
    id: string,
    verts: number[],
    floor: number,
    ceil: number,
    floorTex: SurfaceId,
    ceilTex: SurfaceId,
    tag: LevelAreaTag,
    opts?: SectorOpts,
  ) {
    const ordered = this.signedAreaXZ(verts) < 0 ? [...verts].reverse() : verts;
    this.sectors.push({
      id,
      vertexIndices: ordered,
      floor: floor,
      ceil,
      ceilSlope: opts?.ceilSlope,
      deckY: opts?.deckY,
      deckTex: opts?.deckTex,
      sky: opts?.sky,
      floorTex,
      ceilTex,
      floorRot: opts?.floorRot,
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
    opts?: SectorOpts,
  ) {
    this.sector(id, this.rectVerts(minX, minZ, maxX, maxZ), floor, ceil, floorTex, ceilTex, tag, opts);
  }

  /** Solid raised building mass (sky-backed roof) so adjacent street/plaza sectors draw a facade to `height`. */
  building(
    id: string,
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    height: number,
    facadeTex: SurfaceId,
    opts?: { walls?: SectorWallOverride[]; floor?: number; skyCeil?: number; light?: number },
  ) {
    const baseWalls: SectorWallOverride[] = opts?.walls ?? [
      { edge: 0, lowerTex: facadeTex, middleTex: facadeTex },
      { edge: 1, lowerTex: facadeTex, middleTex: facadeTex },
      { edge: 2, lowerTex: facadeTex, middleTex: facadeTex },
      { edge: 3, lowerTex: facadeTex, middleTex: facadeTex },
    ];
    // Mark 1-sided outer edges openSky so raised building roofs never extrude floating walls up to skyCeil.
    const walls = baseWalls.map((w) => ({ openSky: true, ...w }));
    this.rect(id, minX, minZ, maxX, maxZ, height, opts?.skyCeil ?? 18, 'asphalt_plain', 'asphalt_plain', 'street', {
      sky: true,
      layer: 'street',
      light: opts?.light ?? 1,
      walls,
    });
  }

  portal(p: LevelPortal) {
    this.portals.push(p);
  }

  thing(t: LevelThing) {
    this.things.push(t);
  }

  build(): LevelMap {
    return {
      id: this.id,
      note: this.note,
      vertices: this.vertices,
      sectors: this.sectors,
      things: this.things,
      portals: this.portals,
    };
  }
}
