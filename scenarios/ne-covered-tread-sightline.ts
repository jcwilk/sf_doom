import type { ScenarioDef } from './types.ts';

const EYE = 1.65;

/** Covered NE flight treads must be visible on a down-west sightline from the plaza deck. */
export const neCoveredTreadSightline: ScenarioDef = {
  id: 'ne_covered_tread_sightline',
  title: 'Covered NE treads visible looking west from plaza deck',
  seed: 42,
  maxTicks: 120,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'teleport', x: 20.3, z: 22.5, yaw: Math.PI, layer: 'street' },
    {
      cmd: 'assertSightline',
      x: 20.3,
      z: 22.5,
      yaw: Math.PI,
      pitch: 0.42,
      pitchSweep: [0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.88, 0.92],
      layer: 'street',
      expectSectorPrefix: 'ne_tunnel_',
      expectSurface: 'floor',
      forbidSurfaces: ['wall', 'deck'],
      expectFloorTexIncludes: 'stairs_step',
      maxDistance: 20,
    },
  ],
  forbidEvents: ['error'],
};

export const NE_SIGHTLINE_EYE_Y = EYE + 0.15;