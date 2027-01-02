import type { ScenarioDef } from './types.ts';

/** Walking south from the NE unpaid landing/connector must not enter the paid hall at z < 18. */
export const neFareBypass: ScenarioDef = {
  id: 'ne_fare_bypass',
  title: 'NE unpaid passage blocks south shortcut into paid concourse',
  seed: 42,
  maxTicks: 4000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'teleport', x: 10.8, z: 22.3, yaw: -Math.PI / 2, layer: 'mezz' },
    { cmd: 'input', moveF: 1, ticks: 150 },
    { cmd: 'teleport', x: 12.65, z: 22.3, yaw: -Math.PI / 2, layer: 'mezz' },
    { cmd: 'input', moveF: 1, ticks: 150 },
  ],
  forbidErrorCodes: ['fare_bypass_paid_hall'],
  expectFinal: { layer: 'mezz', minPz: 18 },
};