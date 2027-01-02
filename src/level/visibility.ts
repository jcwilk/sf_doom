import type { LevelLayer } from './layers.ts';
import type { LevelMap, LevelSectorDef } from './types.ts';

export interface VisibilityBounds {
  layer?: LevelLayer;
  centerX?: number;
  centerY?: number;
  centerZ?: number;
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
}

export interface VisibilityViewer {
  px: number;
  pz: number;
  layer: LevelLayer;
  mapId?: string;
}

/**
 * Single source of truth for layer-scoped mesh visibility + cross-layer portal lookthrough.
 * Shared by the Babylon renderer (`src/babylon/scene.ts`) and headless visibility checks (`src/sim/host.ts`).
 */
export function isLevelMeshVisible(
  meta: VisibilityBounds | undefined,
  viewer: VisibilityViewer,
  inCar = viewer.mapId === 'bart-car' || viewer.layer === 'train',
): boolean {
  const meshLayer: LevelLayer = meta?.layer ?? 'street';
  if ((meta as { alwaysVisibleNeSign?: boolean } | undefined)?.alwaysVisibleNeSign) {
    if (inCar || viewer.layer === 'train') return false;
    if (viewer.layer === 'street') {
      return viewer.px >= 8 && viewer.px <= 38 && viewer.pz >= 16 && viewer.pz <= 29;
    }
    return viewer.layer === 'mezz';
  }
  if (inCar || viewer.layer === 'train') {
    return meshLayer === 'train';
  }
  if (viewer.layer === 'street') {
    if (meshLayer === 'street') return true;
    // Render underground mezzanine arrival hall from anywhere on the SW plaza / pit with sightline down the SW stairs.
    if (
      meshLayer === 'mezz' &&
      viewer.px >= -46 &&
      viewer.px <= -8 &&
      viewer.pz >= -44 &&
      viewer.pz <= -8
    ) {
      return true;
    }
    if (
      meshLayer === 'mezz' &&
      viewer.px >= 18 &&
      viewer.px <= 38 &&
      viewer.pz >= 17 &&
      viewer.pz <= 30
    ) {
      const cx = meta?.centerX ?? 0;
      const cz = meta?.centerZ ?? 0;
      if (cz > 26.2) return false;
      return cx >= 11.8 && cx <= 14.8 && cz >= 19 && cz <= 26.2;
    }
    return false;
  }
  if (viewer.layer === 'mezz') {
    if (meshLayer === 'mezz') {
      // Hide stair-throat BART sign panels when on the north corridor (still in sector, wrong sightline).
      if (viewer.pz > 26.2) {
        const cx = meta?.centerX ?? 0;
        const cz = meta?.centerZ ?? 0;
        const cy = meta?.centerY ?? 0;
        if (cx >= 12.3 && cx <= 13.35 && cz >= 21 && cz <= 24.5 && cy >= -5.1 && cy <= -3.5) {
          return false;
        }
      }
      return true;
    }
    // Keep subterranean SW tunnel steps visible when near the arrival passage so looking back shows stairs up.
    if (
      meshLayer === 'street' &&
      viewer.px < -8 &&
      viewer.pz < -20 &&
      (meta?.centerY ?? 0) < -1.0 &&
      (meta?.centerX ?? 0) < -14 &&
      (meta?.centerZ ?? 0) < -22
    ) {
      return true;
    }
    if (
      meshLayer === 'street' &&
      viewer.px >= 6 &&
      viewer.px <= 20 &&
      viewer.pz >= 17.5 &&
      viewer.pz <= 28 &&
      (meta?.centerY ?? 0) < -1.0 &&
      (meta?.centerX ?? 0) <= 21 &&
      (meta?.centerZ ?? 0) >= 17.5
    ) {
      return true;
    }
    // Seamless mezz -> platform stair transition: render platform deck, edges, walls & train from anywhere in
    // the mezzanine before the stair opening can come into view (all platform geometry sits <= -9.8, 1.8m below
    // the -8.0 mezzanine floor), excluding only the visual south-ascending stair core sharing the stairwell footprint.
    if (meshLayer === 'platform' && viewer.pz > -22) {
      const isSouthStairCore =
        (meta?.minZ ?? -99) >= -2.05 &&
        (meta?.maxZ ?? 99) <= 5.05 &&
        (meta?.minX ?? -99) >= -1.85 &&
        (meta?.maxX ?? 99) <= 1.85;
      if (!isSouthStairCore) return true;
    }
    return false;
  }
  return meshLayer === viewer.layer;
}

export function isLevelPropVisible(
  propLayer: LevelLayer,
  propZ: number,
  viewer: VisibilityViewer,
  inCar = viewer.mapId === 'bart-car' || viewer.layer === 'train',
): boolean {
  if (inCar || viewer.layer === 'train') return propLayer === 'train';
  if (propLayer === viewer.layer) return true;
  if (
    viewer.layer === 'street' &&
    propLayer === 'mezz' &&
    viewer.px >= -46 &&
    viewer.px <= -8 &&
    viewer.pz >= -44 &&
    viewer.pz <= -8
  ) {
    return true;
  }
  if (
    viewer.layer === 'street' &&
    propLayer === 'mezz' &&
    viewer.px >= 18 &&
    viewer.px <= 38 &&
    viewer.pz >= 17 &&
    viewer.pz <= 26.2
  ) {
    return true;
  }
  if (viewer.layer === 'mezz' && propLayer === 'platform' && viewer.pz > -22 && propZ >= 5.0) {
    return true;
  }
  return false;
}

export function sectorVisibilityBounds(map: LevelMap, sec: LevelSectorDef): VisibilityBounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let sumX = 0;
  let sumZ = 0;
  for (const vi of sec.vertexIndices) {
    const v = map.vertices[vi]!;
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
    sumX += v.x;
    sumZ += v.z;
  }
  const n = sec.vertexIndices.length || 1;
  return {
    layer: sec.layer,
    minX,
    maxX,
    minZ,
    maxZ,
    centerX: sumX / n,
    centerY: (sec.floor + sec.ceil) * 0.5,
    centerZ: sumZ / n,
  };
}
