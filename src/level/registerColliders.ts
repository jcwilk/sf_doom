import { getActiveLevel } from '../../levels/registry.ts';
import { buildSectorColliders } from './query.ts';
import { clearColliders, addCollider } from '../world/collision.ts';

export function registerMission16SectorColliders() {
  clearColliders();
  const level = getActiveLevel();
  for (const b of buildSectorColliders(level)) addCollider(b);
}