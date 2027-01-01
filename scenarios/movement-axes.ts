import type { ScenarioDef } from './types.ts';

/**
 * From a known pose on open plaza, assert WASD strafe/forward and turn inputs move the
 * player in camera/screen space (+X = right, +Z = forward in local sim at yaw 0).
 */
export const movementAxes: ScenarioDef = {
  id: 'movement_axes',
  title: 'WASD and turn axes match camera/screen space',
  seed: 42,
  maxTicks: 600,
  steps: [
    { cmd: 'teleport', x: -11, z: 22, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 2 },
    { cmd: 'input', moveF: 1, moveS: 0, turn: 0, ticks: 30 },
    { cmd: 'input', moveS: 1, moveF: 0, turn: 0, ticks: 30 },
    { cmd: 'input', moveS: -1, moveF: 0, turn: 0, ticks: 30 },
    { cmd: 'input', moveF: -1, moveS: 0, turn: 0, ticks: 30 },
    { cmd: 'teleport', x: -11, z: 22, yaw: 0, layer: 'street' },
    { cmd: 'input', turn: 1, ticks: 30 },
    { cmd: 'teleport', x: -11, z: 22, yaw: 0, layer: 'street' },
    { cmd: 'input', turn: -1, ticks: 30 },
  ],
  expectEvents: [
    'move_axis_ok',
    'move_axis_ok',
    'move_axis_ok',
    'move_axis_ok',
    'turn_axis_ok',
    'turn_axis_ok',
  ],
  forbidEvents: ['error', 'move_axis_fail', 'turn_axis_fail'],
};