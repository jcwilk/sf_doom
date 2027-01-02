import { LEVEL_LAYERS, type LevelLayer } from '../level/layers.ts';

export interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

const boxesByLayer: Record<LevelLayer, Aabb[]> = {
  street: [],
  mezz: [],
  platform: [],
  train: [],
};

export function addCollider(aabb: Aabb, layer: LevelLayer = 'street') {
  boxesByLayer[layer].push(aabb);
}

export function getColliders(layer: LevelLayer = 'street'): readonly Aabb[] {
  return boxesByLayer[layer];
}

export function clearColliders() {
  for (const l of LEVEL_LAYERS) boxesByLayer[l].length = 0;
}

export function pushCircle(
  _px: number,
  _pz: number,
  nx: number,
  nz: number,
  radius: number,
  layer: LevelLayer = 'street',
  footY?: number,
) {
  let x = nx;
  let z = nz;
  const boxes = boxesByLayer[layer];
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      if (footY !== undefined) {
        if (b.maxY !== undefined && footY > b.maxY) continue;
        if (b.minY !== undefined && footY < b.minY) continue;
      }
      if (x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ) {
        const dx = Math.min(b.maxX - (x - radius), x + radius - b.minX);
        const dz = Math.min(b.maxZ - (z - radius), z + radius - b.minZ);
        if (dx < dz) {
          x += x - radius < b.minX ? -dx : dx;
        } else {
          z += z - radius < b.minZ ? -dz : dz;
        }
      }
    }
  }
  return { x, z };
}
