import type { SurfaceId } from '../world/materials.ts';
import type { LevelLayer } from './layers.ts';
import { LEVEL_LAYERS } from './layers.ts';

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
  /** Edge index in sector.vertexIndices (for rect: 0=south/minZ, 1=east/maxX, 2=north/maxZ, 3=west/minX) */
  edge: number;
  middleTex?: SurfaceId;
  upperTex?: SurfaceId;
  lowerTex?: SurfaceId;
  /** UV horizontal offset (texture tiles) */
  uOff?: number;
  /** UV vertical offset (texture tiles) */
  vOff?: number;
  /** Fit texture 0..1 across the segment width and height (for signs, mosaics, murals, train front). */
  fit?: boolean;
  /** Fit portalTex 0..1 across the segment (defaults to `fit && !upperTex`). */
  portalFit?: boolean;
  /** Explicit top of lower wall segment (world Y) for window sills on a portal. */
  lowerTop?: number;
  /** Explicit bottom of upper wall segment (world Y) for window lintels on a portal. */
  upperBase?: number;
  /** Explicit 2-sided portal mid-texture (railing, hanging sign, fare gate). Never drawn from 1-sided middleTex. */
  portalTex?: SurfaceId;
  /** World Y bottom/top for a 2-sided portalTex (railing, hanging sign, fare gate). */
  midY0?: number;
  midY1?: number;
  /** Render 2-sided portalTex double-sided (default true for masked/sign panels). */
  midDoubleSided?: boolean;
  /** Push portal mid-quad along the inward wall normal (meters) to avoid z-fighting. */
  midOffset?: number;
  /** Override walkability. Default: true for 1-sided walls, false for 2-sided portals within STEP_HEIGHT_MAX. */
  blocking?: boolean;
  /**
   * Full floor-to-ceiling two-sided wall on a 2-sided edge when both sectors share floor/ceiling
   * (no lower/upper step closure is emitted otherwise).
   */
  solidWall?: boolean;
  /** Texture for `solidWall` (defaults to middleTex, then lowerTex). */
  wallTex?: SurfaceId;
  /** Double-sided rendering for `solidWall` (default true). */
  solidDoubleSided?: boolean;
  /** Suppress wall quad on a 1-sided outer sky edge (world horizon). */
  openSky?: boolean;
}

export interface SectorCeilSlope {
  /** Axis along which the ceiling slopes ('x' or 'z'). */
  axis: 'x' | 'z';
  /** Coordinate along `axis` where ceiling height is `y0`. */
  c0: number;
  y0: number;
  /** Coordinate along `axis` where ceiling height is `y1`. */
  c1: number;
  y1: number;
}

export interface LevelSectorDef {
  id: string;
  /** Closed polygon, counter-clockwise in XZ */
  vertexIndices: number[];
  floor: number;
  ceil: number;
  /** Optional linear sloped ceiling (soffit). Overrides flat `ceil` across the sector. */
  ceilSlope?: SectorCeilSlope;
  /** Optional street/plaza roof deck covering a subterranean covered tunnel sector (e.g., plaza pavers at y=0.15). */
  deckY?: number;
  deckTex?: SurfaceId;
  sky?: boolean;
  floorTex: SurfaceId;
  ceilTex: SurfaceId;
  /** Optional floor UV rotation in radians (e.g., Math.PI/2 for N-S road stripe). */
  floorRot?: number;
  /** Sector light level in [0.1, 1.0]. */
  light: number;
  tag: LevelAreaTag;
  /** Explicit vertical layer; linedefs are derived strictly within each layer. */
  layer: LevelLayer;
  walls?: SectorWallOverride[];
}

/** Explicit vertical / stair transition link between two layers. */
export interface LevelPortal {
  id: string;
  fromLayer: LevelLayer;
  toLayer: LevelLayer;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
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
  /** Optional explicit layer for sprites/things; defaults to 'street'. */
  layer?: LevelLayer;
  /** Optional sprite width/height overrides (meters). */
  w?: number;
  h?: number;
  /** sprite / zombie / collectible subtype */
  subtype?: string;
}

export interface LevelMap {
  id: string;
  note?: string;
  vertices: LevelVertex[];
  sectors: LevelSectorDef[];
  things: LevelThing[];
  portals: LevelPortal[];
}

export interface DerivedSide {
  sectorIndex: number;
  edge: number;
  /** Directed CCW endpoints of this segment on `sectorIndex` (inward normal is (-dz, dx)/len). */
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  /** Cumulative distance (meters) from the left end of this parent edge when viewed from inside `sectorIndex`. */
  uStart: number;
  middleTex: SurfaceId;
  upperTex: SurfaceId;
  lowerTex: SurfaceId;
  uOff: number;
  vOff: number;
  override?: SectorWallOverride;
}

export interface DerivedLine {
  layer: LevelLayer;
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
  linesByLayer: Record<LevelLayer, DerivedLine[]>;
}

export function allLines(level: BuiltLevel): DerivedLine[] {
  return LEVEL_LAYERS.flatMap((k) => level.linesByLayer[k]);
}
