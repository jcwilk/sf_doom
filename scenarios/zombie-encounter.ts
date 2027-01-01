import type { ScenarioDef } from './types.ts';

/** Seeded approach into a plaza zombie — stun / hazard feedback. */
export const zombieEncounter: ScenarioDef = {
  id: 'zombie_encounter',
  title: 'Walk into wandering zombie on plaza',
  seed: 42,
  maxTicks: 2500,
  steps: [
    { cmd: 'teleport', x: 13.15, z: 19.05, yaw: -Math.PI / 2 },
    { cmd: 'input', moveF: 1, turn: 0, ticks: 90 },
  ],
  expectEvents: ['zombie_bump'],
  forbidEvents: ['error'],
};