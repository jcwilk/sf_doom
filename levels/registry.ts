import type { BuiltLevel } from '../src/level/types.ts';
import { getMission16Level } from './mission16.ts';
import { getTestboxLevel } from './testbox.ts';

export type LevelId = 'mission16' | 'testbox';

let activeId: LevelId = 'mission16';

export function setActiveLevelId(id: LevelId) {
  activeId = id;
}

export function isTestboxLevel(): boolean {
  return activeLevelId() === 'testbox';
}

export function activeLevelId(): LevelId {
  if (typeof globalThis !== 'undefined' && 'location' in globalThis) {
    const loc = globalThis as unknown as { location?: { search: string } };
    const p = new URLSearchParams(loc.location?.search ?? '');
    const q = p.get('level');
    if (q === 'testbox' || q === 'mission16') return q;
  }
  return activeId;
}

export function getActiveLevel(): BuiltLevel {
  return getLevelById(activeLevelId());
}

export function getLevelById(id: LevelId): BuiltLevel {
  if (id === 'testbox') return getTestboxLevel();
  return getMission16Level();
}