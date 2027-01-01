import type { LevelAreaTag } from './types.ts';
import type { LevelLayer } from './layers.ts';

export function inferSectorLayer(tag: LevelAreaTag, floor: number): LevelLayer {
  if (tag === 'train') return 'train';
  if (tag === 'platform' || tag === 'tunnel' || floor <= -11) return 'platform';
  if (tag === 'concourse' || (tag === 'stairs' && floor < -1) || floor <= -2) return 'mezz';
  return 'street';
}