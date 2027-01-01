/**
 * Mission @ 16th St — top-down layout + collision (headless + browser).
 * Mission St runs north (+z) / south (−z); 16th St crosses at z ≈ PLAZA_Z.
 */
import type { Aabb } from './collision.ts';
import { clearColliders, addCollider } from './collision.ts';
import type { SurfaceId } from './materials.ts';

export const MISSION_Z_MAX = 21;
export const MISSION_Z_MIN = -21;
export const ROAD_HALF_W = 4;
export const SIDEWALK_W = 3.2;
export const CURB_H = 0.14;
export const PLAZA_Z = 3;
export const SIXTEENTH_Z = 2;

export interface FareGateVolume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const MISSION16_FARE_GATE: FareGateVolume = {
  minX: -2.8,
  maxX: 2.8,
  minZ: -9.2,
  maxZ: -7.4,
};

export interface BuildingLot {
  id: string;
  side: 'west' | 'east';
  /** Center Z along Mission St frontage */
  z: number;
  width: number;
  depth: number;
  stories: number;
  facade: SurfaceId;
  storefront?: boolean;
  bayWindow?: boolean;
  awning?: SurfaceId;
}

/** Continuous Mission St façades (west = −x, east = +x). */
export const BUILDING_LOTS: BuildingLot[] = [
  { id: 'w1', side: 'west', z: 17, width: 8, depth: 9, stories: 3, facade: 'facade_stucco_salmon', storefront: true, awning: 'awning_red' },
  { id: 'w2', side: 'west', z: 12, width: 7, depth: 8, stories: 2, facade: 'facade_stucco_cream', bayWindow: true },
  { id: 'w3', side: 'west', z: 7, width: 9, depth: 9, stories: 4, facade: 'facade_stucco_blue', storefront: true, awning: 'awning_green' },
  { id: 'w4', side: 'west', z: -2, width: 10, depth: 10, stories: 3, facade: 'facade_stucco_mint', storefront: true, bayWindow: true },
  { id: 'wMural', side: 'west', z: 6, width: 7, depth: 1.2, stories: 2, facade: 'facade_stucco_gray' },
  { id: 'e1', side: 'east', z: 16, width: 9, depth: 9, stories: 3, facade: 'facade_stucco_gray', storefront: true },
  { id: 'e2', side: 'east', z: 10, width: 7, depth: 8, stories: 2, facade: 'facade_stucco_cream', bayWindow: true },
  { id: 'e3', side: 'east', z: 5, width: 8, depth: 9, stories: 3, facade: 'facade_stucco_blue', storefront: true, awning: 'awning_red' },
  { id: 'e4', side: 'east', z: -1, width: 10, depth: 10, stories: 4, facade: 'facade_stucco_salmon', storefront: true },
];

export interface StreetFeature {
  kind: 'tree' | 'bench' | 'bart_sign' | 'mural_plane';
  x: number;
  z: number;
}

export const PLAZA_FEATURES: StreetFeature[] = [
  { kind: 'tree', x: 4, z: 10 },
  { kind: 'tree', x: -4, z: 8 },
  { kind: 'bench', x: 3, z: 5 },
  { kind: 'bench', x: -3, z: 6 },
  { kind: 'bart_sign', x: -2, z: -1.5 },
];

/** Agent / capture framing (world XZ, yaw radians). */
export interface CaptureView {
  x: number;
  z: number;
  yaw: number;
  label: string;
  mapId?: '16th-plaza' | 'bart-car';
}

export const CAPTURE_VIEWS: Record<string, CaptureView> = {
  street: { x: -5.5, z: 13, yaw: -Math.PI / 2 + 0.08, label: 'Mission St south along asphalt' },
  plaza: { x: -1.2, z: 3.8, yaw: -0.55, label: 'BART plaza + sign' },
  stairs: { x: -5.5, z: -0.8, yaw: -0.35, label: 'Stairwell railing down' },
  concourse: { x: 0, z: -9.8, yaw: Math.PI / 2, label: 'Fare gate row' },
  platform: { x: 0, z: -16.8, yaw: Math.PI / 2 + 0.1, label: 'Platform + yellow car' },
  train: { x: 0, z: -3.5, yaw: Math.PI / 2, label: 'Car aisle + windows', mapId: 'bart-car' },
};

const WEST_ROW_X = -(ROAD_HALF_W + SIDEWALK_W + 4);
const EAST_ROW_X = ROAD_HALF_W + SIDEWALK_W + 4;

function buildingColliders(): Aabb[] {
  const out: Aabb[] = [];
  for (const b of BUILDING_LOTS) {
    if (b.id === 'wMural') continue;
    const inset = 1.8;
    const d = Math.max(2, b.depth - inset);
    const cx =
      b.side === 'west'
        ? WEST_ROW_X - inset - d / 2
        : EAST_ROW_X + inset + d / 2;
    out.push({
      minX: cx - d / 2,
      maxX: cx + d / 2,
      minZ: b.z - b.width / 2 + 0.35,
      maxZ: b.z + b.width / 2 - 0.35,
    });
  }
  return out;
}

const WORLD_BOUNDS: Aabb[] = [
  { minX: -26, maxX: 26, minZ: MISSION_Z_MAX, maxZ: MISSION_Z_MAX + 2 },
  { minX: -26, maxX: 26, minZ: MISSION_Z_MIN - 2, maxZ: MISSION_Z_MIN },
  { minX: -26, maxX: -24, minZ: MISSION_Z_MIN, maxZ: MISSION_Z_MAX },
  { minX: 24, maxX: 26, minZ: MISSION_Z_MIN, maxZ: MISSION_Z_MAX },
];

const STATION_SHELL: Aabb[] = [
  { minX: -11, maxX: -9, minZ: -22, maxZ: -5 },
  { minX: 9, maxX: 11, minZ: -22, maxZ: -5 },
  { minX: -11, maxX: 11, minZ: -23, maxZ: -21 },
];

export const MISSION16_COLLIDERS: readonly Aabb[] = [
  ...WORLD_BOUNDS,
  ...buildingColliders(),
  ...STATION_SHELL,
];

export function sidewalkWestX() {
  return -(ROAD_HALF_W + SIDEWALK_W / 2);
}

export function sidewalkEastX() {
  return ROAD_HALF_W + SIDEWALK_W / 2;
}

export function buildingRowX(side: 'west' | 'east') {
  return side === 'west' ? WEST_ROW_X : EAST_ROW_X;
}

let collidersRegistered = false;

export function registerMission16Colliders() {
  clearColliders();
  for (const b of MISSION16_COLLIDERS) addCollider(b);
  collidersRegistered = true;
}

export function ensureMission16Colliders() {
  if (!collidersRegistered) registerMission16Colliders();
}