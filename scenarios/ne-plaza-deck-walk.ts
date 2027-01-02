import type { ScenarioDef } from './types.ts';

/** Eastbound plaza walk over the covered NE pit deck must stay on street at plaza height. */
export const nePlazaDeckWalk: ScenarioDef = {
  id: 'ne_plaza_deck_walk',
  title: 'Plaza walk east over covered NE flight stays at street level',
  seed: 42,
  maxTicks: 6000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'teleport', x: 0, z: 22.5, yaw: 0, layer: 'street' },
    { cmd: 'walkTo', waypoint: 'ne_deck_probe', maxTicks: 2500 },
    { cmd: 'tick', n: 10 },
  ],
  forbidEvents: ['error', 'portal_crossed'],
  expectFinal: {
    layer: 'street',
    minPx: 17.5,
    maxPx: 20.5,
    minPy: 1.72,
    maxPy: 1.82,
    minPz: 22.2,
    maxPz: 22.8,
  },
};