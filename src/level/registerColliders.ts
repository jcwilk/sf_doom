import { getActiveLevel } from '../../levels/registry.ts';
import { LEVEL_LAYERS } from './layers.ts';
import { buildSectorCollidersByLayer } from './query.ts';
import { clearColliders, addCollider } from '../world/collision.ts';

export function registerMission16SectorColliders() {
  clearColliders();
  const level = getActiveLevel();
  const byLayer = buildSectorCollidersByLayer(level);
  for (const layer of LEVEL_LAYERS) {
    for (const b of byLayer[layer]) addCollider(b, layer);
  }
}
