/**
 * Mission 16 level data — single source for collision and gameplay volumes.
 * Used by headless SimHost and browser render (meshes built separately from this).
 */
import type { Aabb } from './collision.ts';
import { clearColliders, addCollider } from './collision.ts';

export interface FareGateVolume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const MISSION16_FARE_GATE: FareGateVolume = {
  minX: -3.2,
  maxX: 3.2,
  minZ: -9.5,
  maxZ: -7.2,
};

/** World border — keep player inside playable volume. */
const WORLD_BOUNDS: Aabb[] = [
  { minX: -26, maxX: 26, minZ: 22, maxZ: 24 },
  { minX: -26, maxX: 26, minZ: -24, maxZ: -22 },
  { minX: -26, maxX: -24, minZ: -22, maxZ: 22 },
  { minX: 24, maxX: 26, minZ: -22, maxZ: 22 },
];

/** Far street fabric — never blocks the plaza→station throat (|x| < 9, z > -18). */
const STREET_BUILDINGS: Aabb[] = [
  { minX: -25, maxX: -12, minZ: -20, maxZ: -9 },
  { minX: 12, maxX: 27, minZ: -20, maxZ: -9 },
  { minX: -25, maxX: -11, minZ: 11, maxZ: 22 },
  { minX: 11, maxX: 25, minZ: 11, maxZ: 22 },
];

/** Concourse / platform shell (open center aisle). */
const STATION_SHELL: Aabb[] = [
  { minX: -13, maxX: -9.5, minZ: -22.5, maxZ: -5 },
  { minX: 9.5, maxX: 13, minZ: -22.5, maxZ: -5 },
  { minX: -20, maxX: 20, minZ: -23.5, maxZ: -21.5 },
];

export const MISSION16_COLLIDERS: readonly Aabb[] = [
  ...WORLD_BOUNDS,
  ...STREET_BUILDINGS,
  ...STATION_SHELL,
];

let collidersRegistered = false;

export function registerMission16Colliders() {
  clearColliders();
  for (const b of MISSION16_COLLIDERS) addCollider(b);
  collidersRegistered = true;
}

export function ensureMission16Colliders() {
  if (!collidersRegistered) registerMission16Colliders();
}