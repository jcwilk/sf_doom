import type { ScenarioDef } from './types.ts';

/** Open plaza: run covers ~1.8× walk distance in the same ticks; no wall/ceiling scrape. */
export const runSpeed: ScenarioDef = {
  id: 'run_speed',
  title: 'Shift-run ~1.8× walk speed without clipping',
  seed: 42,
  maxTicks: 400,
  steps: [
    { cmd: 'teleport', x: -11, z: 22, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 2 },
    { cmd: 'assertRunSpeed', ticks: 90 },
    { cmd: 'teleport', x: -11, z: 22, yaw: 0, layer: 'street' },
    { cmd: 'input', moveF: 1, run: true, ticks: 60 },
  ],
  expectEvents: ['run_speed_ok'],
  forbidEvents: ['error', 'near_wall', 'low_ceiling', 'run_speed_fail'],
};