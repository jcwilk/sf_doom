import type { ScenarioDef } from './types.ts';

export const spawnPlaza: ScenarioDef = {
  id: 'spawn_plaza',
  title: 'Spawn in plaza with mission + area events',
  seed: 42,
  maxTicks: 120,
  steps: [{ cmd: 'tick', n: 60 }],
  expectEvents: ['mission_started', 'entered_area', 'player_moved'],
  forbidEvents: ['error'],
};