import type { ScenarioDef } from './types.ts';

/**
 * Fixed plaza viewpoints looking sideways/down into both entrance stairwell pits,
 * plus mezzanine approach & walk up to the top of the platform stairs.
 * Asserts relevant pit, plaza roof deck, and platform opening meshes are visible (never culled_in_view).
 */
export const pitVisibility: ScenarioDef = {
  id: 'pit_visibility',
  title: 'Plaza pit interior & platform stair opening visibility checks',
  seed: 42,
  maxTicks: 4000,
  steps: [
    // NE plaza viewpoints looking sideways/down into NE entrance pit
    { cmd: 'teleport', x: 25, z: 13, yaw: Math.PI / 2, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 16, z: 14, yaw: Math.atan2(8.5, 10), layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 15, z: 22.5, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 27, z: 32, yaw: -Math.PI / 2, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 10.5, z: 25, yaw: -0.18, layer: 'street' },
    { cmd: 'tick', n: 3 },

    // SW plaza viewpoints looking sideways/down into SW entrance pit
    { cmd: 'teleport', x: -24, z: -18, yaw: -Math.PI / 2, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: -12, z: -20, yaw: Math.atan2(-8.5, -13), layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: -12, z: -28.5, yaw: Math.PI, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: -24, z: -37, yaw: Math.PI / 2, layer: 'street' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: -40, z: -28.5, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 3 },

    // SW entrance stair descent bottom looking into framed mezzanine arrival hall
    { cmd: 'teleport', x: -18.5, z: -28.5, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 3 },

    // Mezzanine approach toward the top of the platform stairs (including z < -6.5), stair top, mid-stair & walk down
    { cmd: 'teleport', x: 0, z: -12.0, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 0, z: -9.0, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 0, z: -7.0, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 0, z: -3.0, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 0, z: 1.5, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'teleport', x: 0, z: -6.6, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 3 },
    { cmd: 'input', moveF: 1, ticks: 90 },
  ],
  expectEvents: ['visibility_ok'],
  forbidEvents: ['error', 'culled_in_view'],
};
