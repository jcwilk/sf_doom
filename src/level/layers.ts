export type LevelLayer = 'street' | 'mezz' | 'platform' | 'train';

export const LEVEL_LAYERS: LevelLayer[] = ['street', 'mezz', 'platform', 'train'];

export function activeLayerAtFloor(floorY: number): LevelLayer {
  if (floorY > -2) return 'street';
  if (floorY > -11) return 'mezz';
  return 'platform';
}