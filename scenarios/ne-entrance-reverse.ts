import type { ScenarioDef } from './types.ts';

/** Unpaid lobby → NE stair mouth → street plaza (mirror of descent). */
export const neEntranceReverse: ScenarioDef = {
  id: 'ne_entrance_reverse',
  title: 'NE exit from mezz back to street plaza',
  seed: 42,
  maxTicks: 10_000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'teleport', x: 16.2, z: -14, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'walkTo', waypoint: 'ne_mezz_spine_n', maxTicks: 4000 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_stair_mouth', maxTicks: 3000 },
    { cmd: 'walkTo', waypoint: 'ne_tunnel_end', maxTicks: 3000 },
    { cmd: 'walkTo', waypoint: 'ne_pit_top', maxTicks: 6000 },
    { cmd: 'tick', n: 30 },
  ],
  expectEvents: ['portal_crossed'],
  forbidEvents: ['error'],
  expectFinal: {
    layer: 'street',
    minPy: 0.5,
    maxPy: 2.5,
    minPx: 28,
    maxPx: 36,
    minPz: 18,
    maxPz: 26,
  },
};