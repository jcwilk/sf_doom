import type { AreaName } from '../events/catalog.ts';

export interface AreaBox {
  id: AreaName;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  priority: number;
}

/** Higher priority wins when boxes overlap (train > platform > …). */
export const AREAS: AreaBox[] = [
  { id: 'train_car', minX: -2, maxX: 2, minZ: -20, maxZ: -16, priority: 60 },
  { id: 'platform_16th', minX: -20, maxX: 20, minZ: -22, maxZ: -15, priority: 50 },
  { id: 'concourse_16th', minX: -12, maxX: 12, minZ: -22, maxZ: -4, priority: 40 },
  { id: 'stairs_16th', minX: -9, maxX: 9, minZ: -14, maxZ: -3, priority: 30 },
  { id: 'plaza_16th', minX: -11, maxX: 11, minZ: -2, maxZ: 14, priority: 20 },
  { id: 'street_mission', minX: -25, maxX: 25, minZ: -8, maxZ: 20, priority: 10 },
];

export const NAV_BOUNDS = { minX: -24, maxX: 24, minZ: -23, maxZ: 21 };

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