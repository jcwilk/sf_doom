import type { BuiltLevel } from '../level/types.ts';
import type { LevelLayer } from '../level/layers.ts';
import { samplePlazaDeckY, sampleTreadFloorY } from '../level/query.ts';

/** True when the player should use the plaza roof deck (physics + portal gating). */
export function isOnPlazaDeck(
  level: BuiltLevel,
  px: number,
  pz: number,
  layer: LevelLayer,
  footY: number,
): boolean {
  const deckLayer: LevelLayer = layer === 'mezz' ? 'street' : layer;
  const deck = samplePlazaDeckY(level, px, pz, deckLayer);
  if (deck === null) return false;
  const tread = sampleTreadFloorY(level, px, pz, deckLayer);
  if (footY >= deck - 0.25) return true;
  return tread < deck - 0.4 && footY >= -0.05;
}