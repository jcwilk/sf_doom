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
      viewer.px >= 12 &&
      viewer.px <= 38 &&
      viewer.pz >= 17.5 &&
      viewer.pz <= 27.5
    ) {
      const cx = meta?.centerX ?? 0;
      const cz = meta?.centerZ ?? 0;
      // Show NE landing/north corridor (cz >= 17.5) plus paid concourse west of spine (cx <= 14.2) while in covered flight;
      // exclude mezz_ne_spine (x=14.5..18.5, cz=7.35) so its -3.2m ceiling never pokes into the covered stairs above.
      if (cz >= 17.5 && cz <= 31.0) return cx >= 6.5 && cx <= 18.8;
      if (viewer.px <= 23.5 && cz >= -2.5 && cz < 17.5) return cx >= -14.5 && cx <= 14.2;
      return false;
    }
    return false;
  }
  if (viewer.layer === 'mezz') {
    if (meshLayer === 'mezz') return true;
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
      viewer.px < 14.5 &&
      viewer.pz >= 17.5 &&
      viewer.pz <= 27.2 &&
      (meta?.centerY ?? 0) < 0.05 &&
      (meta?.centerX ?? 0) >= 12.0 &&
      (meta?.centerX ?? 0) <= 34.0 &&
      (meta?.centerZ ?? 0) >= 17.8 &&
      (meta?.centerZ ?? 0) <= 27.0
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
    viewer.px >= 12 &&
    viewer.px <= 38 &&
    viewer.pz >= 17 &&
    viewer.pz <= 30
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
