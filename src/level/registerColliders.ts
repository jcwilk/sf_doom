import { getMission16Level } from '../../levels/mission16.ts';
import { buildSectorColliders } from './query.ts';
import { clearColliders, addCollider } from '../world/collision.ts';

export function registerMission16SectorColliders() {
  clearColliders();
  const level = getMission16Level();
  for (const b of buildSectorColliders(level)) addCollider(b);
}