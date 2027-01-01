import type { SurfaceId } from '../world/materials.ts';

/** Map-space area tag (Doom sector tag / gameplay zone). */
export type LevelAreaTag =
  | 'street'
  | 'plaza'
  | 'stairs'
  | 'concourse'
  | 'platform'
  | 'tunnel'
  | 'train'
  | 'void';

export interface LevelVertex {
  x: number;
  z: number;
}

export interface SectorWallOverride {
  /** Index of edge start vertex in sector.vertexIndices */
  edge: number;
  middleTex?: SurfaceId;
  upperTex?: SurfaceId;
  lowerTex?: SurfaceId;
  uOff?: number;
  vOff?: number;
  /** If false, player can walk through (portal). Default true for one-sided outer lines. */
  blocking?: boolean;
}

export interface LevelSectorDef {
  id: string;
  /** Closed polygon, counter-clockwise in XZ */
  vertexIndices: number[];
  floor: number;
  ceil: number;
  sky?: boolean;
  floorTex: SurfaceId;
  ceilTex: SurfaceId;
  light: number;
  tag: LevelAreaTag;
  walls?: SectorWallOverride[];
}

export type ThingKind =
  | 'player_start'
  | 'waypoint'
  | 'sprite'
  | 'zombie'
  | 'collectible_ticket'
  | 'collectible_photo'
  | 'train_board';

export interface LevelThing {
  id: string;
  kind: ThingKind;
  x: number;
  z: number;
  yaw?: number;
  /** sprite / zombie / collectible subtype */
  subtype?: string;
}

export interface LevelMap {
  id: string;
  note?: string;
  vertices: LevelVertex[];
  sectors: LevelSectorDef[];
  things: LevelThing[];
}

export interface DerivedSide {
  sectorIndex: number;
  middleTex: SurfaceId;
  upperTex: SurfaceId;
  lowerTex: SurfaceId;
  uOff: number;
  vOff: number;
}

export interface DerivedLine {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  v1: number;
  v2: number;
  front: DerivedSide;
  back: DerivedSide | null;
  blocking: boolean;
  length: number;
}

export interface BuiltLevel {
  map: LevelMap;
  lines: DerivedLine[];
}