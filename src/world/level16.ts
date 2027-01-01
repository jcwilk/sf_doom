/**
 * Mission 16 gameplay constants — geometry lives in levels/mission16.ts (sector map).
 */
import { CAPTURE_VIEWS as CAPTURE, MISSION16_FARE_GATE as FARE, getMission16Level } from '../../levels/mission16.ts';
import { registerMission16SectorColliders } from '../level/registerColliders.ts';

export const LAYOUT_NOTE = 'Doom-style sector map; see levels/mission16.ts and docs/refs/LAYOUT_SPEC.md.';

export const ROAD_HALF = 8;
export const SIDEWALK_W = 4;
export const CURB_H = 0.15;
export const MEZZ_Y = -8;
export const PLATFORM_Y = -13.5;
export const PLATFORM_Z_MIN = -14;
export const PLATFORM_Z_MAX = 20;

export { FARE as MISSION16_FARE_GATE };
export { CAPTURE as CAPTURE_VIEWS };

export const MURAL_CENTER = { x: -23, z: -6, w: 2, h: 4.5 };

export function ensureMission16Colliders() {
  registerMission16SectorColliders();
}

export function getBuiltMission16() {
  return getMission16Level();
}

export type { PropBillboard } from './buildFromSectorLevel.ts';