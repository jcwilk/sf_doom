import type { AreaName } from '../events/catalog.ts';
import { PLATFORM_Z_MAX, PLATFORM_Z_MIN } from '../world/level16.ts';

export interface AreaBox {
  id: AreaName;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  priority: number;
}

export const AREAS: AreaBox[] = [
  { id: 'train_car', minX: -3, maxX: 3, minZ: -14, maxZ: -6, priority: 60 },
  { id: 'platform_16th', minX: -14, maxX: 14, minZ: PLATFORM_Z_MIN, maxZ: PLATFORM_Z_MAX, priority: 50 },
  { id: 'concourse_16th', minX: -18, maxX: 18, minZ: -20, maxZ: PLATFORM_Z_MIN + 2, priority: 40 },
  { id: 'stairs_16th', minX: -40, maxX: 36, minZ: -40, maxZ: -8, priority: 30 },
  {
    id: 'plaza_16th',
    minX: -46,
    maxX: 42,
    minZ: -44,
    maxZ: 40,
    priority: 20,
  },
  { id: 'street_mission', minX: -50, maxX: 50, minZ: -50, maxZ: 60, priority: 10 },
];

export const NAV_BOUNDS = { minX: -46, maxX: 46, minZ: -44, maxZ: 55 };

export function primaryAreaAt(px: number, pz: number, mapId: '16th-plaza' | 'bart-car'): AreaName {
  if (mapId === 'bart-car') return 'train_car';
  let best: AreaBox | null = null;
  for (const a of AREAS) {
    if (px >= a.minX && px <= a.maxX && pz >= a.minZ && pz <= a.maxZ) {
      if (!best || a.priority > best.priority) best = a;
    }
  }
  return best?.id ?? 'street_mission';
}

export function insideNavVolume(px: number, pz: number) {
  return (
    px >= NAV_BOUNDS.minX &&
    px <= NAV_BOUNDS.maxX &&
    pz >= NAV_BOUNDS.minZ &&
    pz <= NAV_BOUNDS.maxZ
  );
}