import type { ScenarioDef } from './types.ts';

export const walkToPlatform: ScenarioDef = {
  id: 'walk_to_platform',
  title: 'Waypoint walk plaza → platform',
  seed: 42,
  maxTicks: 4000,
  steps: [
    { cmd: 'walkTo', waypoint: 'platform', maxTicks: 3600 },
    { cmd: 'tick', n: 30 },
  ],
  expectEvents: ['entered_area', 'stairs_step'],
  forbidEvents: ['error'],
};