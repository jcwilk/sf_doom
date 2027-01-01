/**
 * 16th St & Mission — layout from docs/refs/LAYOUT_SPEC.md (axis-aligned v1).
 * Origin: intersection center. +X east, +Z north. Street Y=0, mezzanine −8 m, platform −13.5 m.
 * Mission St runs along Z; 4.4° off north omitted in this slice (see AGENTS.md).
 */
import type { Aabb } from './collision.ts';
import { clearColliders, addCollider } from './collision.ts';
import type { SurfaceId } from './materials.ts';

export const LAYOUT_NOTE =
  'Axis-aligned Mission (Z) / 16th (X); real bearings ~4.4° deferred. See docs/refs/LAYOUT_SPEC.md.';

export const ROAD_HALF = 8;
export const SIDEWALK_W = 4;
export const CURB_H = 0.15;
export const MEZZ_Y = -8;
export const PLATFORM_Y = -13.5;
export const PLATFORM_Z_MIN = -12;
export const PLATFORM_Z_MAX = 48;

export interface FareGateVolume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Spec ticket-gate node ≈ (−0.5, −10.7). */
export const MISSION16_FARE_GATE: FareGateVolume = {
  minX: -4,
  maxX: 4,
  minZ: -12.5,
  maxZ: -8.5,
};

export const NE_PLAZA = { minX: 7.5, maxX: 39, minZ: 7.5, maxZ: 37 };
export const SW_PLAZA = { minX: -43.5, maxX: -7.5, minZ: -41.5, maxZ: -7.5 };

/** NE open pit (descend west). */
export const NE_PIT = { minX: 21, maxX: 34, minZ: 18, maxZ: 27 };
/** SW open pit (descend northeast). */
export const SW_PIT = { minX: -35, maxX: -18, minZ: -38, maxZ: -22 };

export interface FacadeSlot {
  id: string;
  /** Center along block run */
  along: number;
  /** Which street arm */
  arm: 'mission_w' | 'mission_e' | '16th_n' | '16th_s';
  width: number;
  height: number;
  facade: SurfaceId;
  mirror?: boolean;
}

const FACADE_IDS: SurfaceId[] = [
  'facade_mission_a',
  'facade_mission_b',
  'facade_mission_c',
  'facade_mission_d',
];

function facadeWall(arm: FacadeSlot['arm'], along: number, width: number, height: number, i: number): FacadeSlot {
  return {
    id: `${arm}_${along}`,
    arm,
    along,
    width,
    height,
    facade: FACADE_IDS[i % 4]!,
    mirror: i % 2 === 1,
  };
}

/** Continuous street walls — tiled segments with slight overlap along Mission. */
export const FACADE_WALLS: FacadeSlot[] = [
  ...Array.from({ length: 17 }, (_, i) => {
    const z = -78 + i * 10;
    return facadeWall('mission_w', z, 11.5, 9 + (i % 5), i);
  }),
  ...Array.from({ length: 17 }, (_, i) => {
    const z = -74 + i * 10;
    return facadeWall('mission_e', z, 12, 10 + (i % 4), i + 3);
  }),
  ...[14, 28, 42, 56].map((x, i) => facadeWall('16th_n', x, 13, 10 + (i % 2) * 2, i + 2)),
  ...[-36, -20, -4, 12, 28, 44].map((x, i) => facadeWall('16th_s', x, 14, 9 + (i % 3), i)),
];

export type SpriteKind =
  | 'zombie_a'
  | 'zombie_b'
  | 'zombie_c'
  | 'pedestrian_a'
  | 'pedestrian_b'
  | 'pedestrian_c'
  | 'palm_tree'
  | 'street_tree'
  | 'bus_shelter'
  | 'trash_can'
  | 'newspaper_box'
  | 'streetlight_blue'
  | 'clipper_card';

export interface SpritePlacement {
  id: string;
  kind: SpriteKind;
  x: number;
  z: number;
  scale?: number;
  sector: 'street' | 'plaza';
}

export const SPRITE_PLACEMENTS: SpritePlacement[] = [
  { id: 'palm_ne1', kind: 'palm_tree', x: 28, z: 22, sector: 'plaza' },
  { id: 'palm_ne2', kind: 'palm_tree', x: 18, z: 32, sector: 'plaza' },
  { id: 'palm_sw1', kind: 'palm_tree', x: -28, z: -18, sector: 'plaza' },
  { id: 'tree_ne', kind: 'street_tree', x: 12, z: 10, sector: 'plaza' },
  { id: 'tree_sw', kind: 'street_tree', x: -15, z: -12, sector: 'plaza' },
  { id: 'shelter_ne_m', kind: 'bus_shelter', x: 7, z: 26, sector: 'plaza' },
  { id: 'shelter_ne_16', kind: 'bus_shelter', x: 25, z: 9, sector: 'plaza' },
  { id: 'shelter_sw_m', kind: 'bus_shelter', x: -9, z: -24, sector: 'plaza' },
  { id: 'shelter_sw_16', kind: 'bus_shelter', x: -24, z: -6, sector: 'plaza' },
  { id: 'light1', kind: 'streetlight_blue', x: 14, z: 14, sector: 'plaza' },
  { id: 'light2', kind: 'streetlight_blue', x: -12, z: -20, sector: 'plaza' },
  { id: 'light3', kind: 'streetlight_blue', x: 0, z: 22, sector: 'street' },
  { id: 'trash_sw', kind: 'trash_can', x: -20, z: -10, sector: 'plaza' },
  { id: 'news_sw', kind: 'newspaper_box', x: -11, z: -14, sector: 'plaza' },
  { id: 'ped1', kind: 'pedestrian_a', x: -10, z: 16, sector: 'street' },
  { id: 'ped2', kind: 'pedestrian_b', x: 11, z: -3, sector: 'street' },
  { id: 'ped3', kind: 'pedestrian_c', x: -6, z: -5, sector: 'street' },
  { id: 'clipper_prop', kind: 'clipper_card', x: 8, z: 11, sector: 'plaza' },
];

export const CAPTURE_VIEWS: Record<
  string,
  { x: number; z: number; yaw: number; label: string; mapId?: '16th-plaza' | 'bart-car' }
> = {
  street: { x: -9.8, z: 14, yaw: Math.PI + 0.04, label: 'Mission St — west facades + southbound' },
  plaza: { x: 22, z: 22, yaw: Math.PI * 0.85, label: 'NE plaza + entrance pit' },
  stairs: { x: -21.5, z: -12.5, yaw: -2.15, label: 'SW BART entrance pit' },
  concourse: { x: 4.5, z: -11.4, yaw: Math.PI + 0.35, label: 'Fare gates + mezzanine arches' },
  platform: { x: 1.2, z: -0.8, yaw: -Math.PI / 2 + 0.12, label: 'Platform + BART train' },
  train: { x: 0, z: 0.4, yaw: Math.PI + 0.35, label: 'Train car interior', mapId: 'bart-car' },
};

function buildingColliders(): Aabb[] {
  const out: Aabb[] = [];
  const depth = 1.1;
  for (const f of FACADE_WALLS) {
    // 16th-arm facades are visual streetwalls; collision blocks plaza paths (see LAYOUT_SPEC).
    if (f.arm === '16th_n' || f.arm === '16th_s') continue;
    let minX = 0;
    let maxX = 0;
    let minZ = 0;
    let maxZ = 0;
    if (f.arm === 'mission_w') {
      minX = facadeMissionWestX() - depth;
      maxX = facadeMissionWestX() - 0.15;
      minZ = f.along - f.width / 2 + 0.4;
      maxZ = f.along + f.width / 2 - 0.4;
    } else if (f.arm === 'mission_e') {
      minX = facadeMissionEastX() + 0.15;
      maxX = facadeMissionEastX() + depth;
      minZ = f.along - f.width / 2 + 0.4;
      maxZ = f.along + f.width / 2 - 0.4;
    } else if (f.arm === '16th_n') {
      minZ = facade16thNorthZ() + 0.15;
      maxZ = facade16thNorthZ() + depth;
      minX = f.along - f.width / 2 + 0.4;
      maxX = f.along + f.width / 2 - 0.4;
    } else {
      minZ = facade16thSouthZ() - depth;
      maxZ = facade16thSouthZ() - 0.15;
      minX = f.along - f.width / 2 + 0.4;
      maxX = f.along + f.width / 2 - 0.4;
    }
    out.push({ minX, maxX, minZ, maxZ });
  }
  return out;
}

const WORLD_BOUNDS: Aabb[] = [
  { minX: -48, maxX: 48, minZ: 80, maxZ: 82 },
  { minX: -48, maxX: 48, minZ: -82, maxZ: -80 },
  { minX: -48, maxX: -46, minZ: -80, maxZ: 80 },
  { minX: 46, maxX: 48, minZ: -80, maxZ: 80 },
];

const STATION_SHELL: Aabb[] = [{ minX: -6, maxX: 6, minZ: PLATFORM_Z_MAX, maxZ: PLATFORM_Z_MAX + 2 }];

export const MISSION16_COLLIDERS: readonly Aabb[] = [...WORLD_BOUNDS, ...buildingColliders(), ...STATION_SHELL];

export function sidewalkMissionWestX() {
  return -(ROAD_HALF + SIDEWALK_W / 2);
}

export function sidewalkMissionEastX() {
  return ROAD_HALF + SIDEWALK_W / 2;
}

export function facadeMissionWestX() {
  return -(ROAD_HALF + SIDEWALK_W + 3);
}

export function facadeMissionEastX() {
  return ROAD_HALF + SIDEWALK_W + 3;
}

export function facade16thNorthZ() {
  return ROAD_HALF + 3.5;
}

export function facade16thSouthZ() {
  return -(ROAD_HALF + 3.5);
}

/** @deprecated */ export function sidewalkWestX() {
  return sidewalkMissionWestX();
}
/** @deprecated */ export function sidewalkEastX() {
  return sidewalkMissionEastX();
}
/** @deprecated */ export function buildingRowX(side: 'west' | 'east') {
  return side === 'west' ? facadeMissionWestX() : facadeMissionEastX();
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

/** Mural plane on Mission west, south of intersection. */
export const MURAL_CENTER = { x: facadeMissionWestX() - 0.4, z: -6, w: 8, h: 4.5 };