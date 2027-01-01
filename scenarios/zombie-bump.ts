import type { ScenarioDef } from './types.ts';

export const zombieBump: ScenarioDef = {
  id: 'zombie_bump',
  title: 'Walk into wandering zombie',
  seed: 42,
  maxTicks: 2000,
  steps: [
    { cmd: 'teleport', x: 5, z: 5, yaw: Math.PI },
    { cmd: 'input', moveF: 1, turn: 0, ticks: 200 },
  ],
  expectEvents: ['zombie_bump'],
  forbidEvents: ['error'],
};