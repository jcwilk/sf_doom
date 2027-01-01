import type { AreaName } from '../events/catalog.ts';
import type { LevelLayer } from '../level/layers.ts';

export interface AreaBox {
  id: AreaName;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  priority: number;
}

export const AREAS: AreaBox[] = [
  { id: 'train_car', minX: 4, maxX: 8, minZ: -8, maxZ: 16, priority: 60 },
  { id: 'platform_16th', minX: -9, maxX: 9, minZ: -14, maxZ: 34, priority: 50 },
  { id: 'concourse_16th', minX: -18, maxX: 14, minZ: -33, maxZ: 18, priority: 40 },
  { id: 'stairs_16th', minX: -33, maxX: -15, minZ: -33, maxZ: -24, priority: 30 },
  { id: 'plaza_16th', minX: -42, maxX: 40, minZ: -42, maxZ: 38, priority: 20 },
  { id: 'street_mission', minX: -56, maxX: 56, minZ: -56, maxZ: 56, priority: 10 },
];

export const NAV_BOUNDS = { minX: -46, maxX: 46, minZ: -44, maxZ: 55 };

export function primaryAreaAt(
  px: number,
  pz: number,
  mapId: '16th-plaza' | 'bart-car',
  layer?: LevelLayer,
): AreaName {
  if (mapId === 'bart-car' || layer === 'train') return 'train_car';
  if (layer === 'platform') return 'platform_16th';
  if (layer === 'mezz') return 'concourse_16th';
  // Street layer: check stairs pit first, then plazas, then street.
  if (px >= -33 && px <= -15 && pz >= -33 && pz <= -24) return 'stairs_16th';
  if (px >= 21.1 && px <= 33.7 && pz >= 17.9 && pz <= 26.7) return 'stairs_16th';
  if ((px >= 8 && px <= 40 && pz >= 8 && pz <= 38) || (px >= -42 && px <= -8 && pz >= -42 && pz <= -8)) {
    return 'plaza_16th';
  }
  return 'street_mission';
}

export function insideNavVolume(px: number, pz: number) {
  return (
    px >= NAV_BOUNDS.minX &&
    px <= NAV_BOUNDS.maxX &&
    pz >= NAV_BOUNDS.minZ &&
    pz <= NAV_BOUNDS.maxZ
  );
}
