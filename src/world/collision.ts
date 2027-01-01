export interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const boxes: Aabb[] = [];

export function addCollider(aabb: Aabb) {
  boxes.push(aabb);
}

export function getColliders(): readonly Aabb[] {
  return boxes;
}

export function clearColliders() {
  boxes.length = 0;
}

export function pushCircle(_px: number, _pz: number, nx: number, nz: number, radius: number) {
  let x = nx;
  let z = nz;
  for (const b of boxes) {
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
  return { x, z };
}