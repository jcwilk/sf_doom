import type { ScenarioDef } from './types.ts';

/** Street-level plaza deck over NE covered stair flight stays walkable with no drop or invisible walls. */
export const nePlazaDeck: ScenarioDef = {
  id: 'ne_plaza_deck',
  title: 'NE plaza deck over covered flight stays walkable without drop or invisible walls',
  seed: 42,
  maxTicks: 4000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    // Walk east along z=22.5 from x=2 across covered flight (x=12.4..21.1) up to pit rim.
    { cmd: 'teleport', x: 2.0, z: 22.5, yaw: 0, layer: 'street' },
    { cmd: 'input', moveF: 1, run: true, ticks: 140 },
    { cmd: 'requireLayer', layer: 'street', ticks: 5 },
    // Walk north along x=17 across z=15.5..33.0 over the covered flight (no invisible walls at z≈21.4/26.3).
    { cmd: 'teleport', x: 17.0, z: 15.5, yaw: Math.PI / 2, layer: 'street' },
    { cmd: 'input', moveF: 1, run: true, ticks: 130 },
    { cmd: 'requireLayer', layer: 'street', ticks: 5 },
    // Walk south back along x=17 across z≈32..16 over the covered flight.
    { cmd: 'teleport', x: 17.0, z: 32.0, yaw: -Math.PI / 2, layer: 'street' },
    { cmd: 'input', moveF: 1, run: true, ticks: 130 },
    { cmd: 'requireLayer', layer: 'street', ticks: 5 },
    // Walk east along z=19.5 (former south-west railing gap) and verify west pit railing blocks entry into pit.
    { cmd: 'teleport', x: 11.8, z: 19.5, yaw: 0, layer: 'street' },
    { cmd: 'input', moveF: 1, run: true, ticks: 140 },
    { cmd: 'requireLayer', layer: 'street', ticks: 5 },
  ],
  forbidEvents: ['error', 'portal_crossed'],
  expectFinal: {
    layer: 'street',
    minPy: 1.5,
    maxPy: 2.2,
    minPx: 20.0,
    maxPx: 21.0,
    minPz: 19.0,
    maxPz: 20.0,
  },
};
