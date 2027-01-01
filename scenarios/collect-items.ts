import type { ScenarioDef } from './types.ts';

export const collectItems: ScenarioDef = {
  id: 'collect_items',
  title: 'Clipper pickup and mural photo',
  seed: 42,
  maxTicks: 400,
  steps: [
    { cmd: 'teleport', x: 3.5, z: 2.5, yaw: 0 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'tick', n: 4 },
    { cmd: 'teleport', x: -13, z: 8, yaw: Math.PI },
    { cmd: 'action', name: 'photo' },
    { cmd: 'tick', n: 4 },
  ],
  expectEvents: ['collectible_picked', 'photo_taken', 'mission_updated'],
  forbidEvents: ['error'],
};