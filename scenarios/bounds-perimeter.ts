import type { ScenarioDef } from './types.ts';

/** Visit spine waypoints; must never emit out_of_bounds error. */
export const boundsPerimeter: ScenarioDef = {
  id: 'bounds_perimeter',
  title: 'Walk spine waypoints inside nav volume',
  seed: 7,
  maxTicks: 6000,
  steps: [
    { cmd: 'walkTo', waypoint: 'kiosk_w', maxTicks: 800 },
    { cmd: 'walkTo', waypoint: 'concourse', maxTicks: 1200 },
    { cmd: 'walkTo', waypoint: 'spawn', maxTicks: 1500 },
    { cmd: 'walkTo', waypoint: 'mural', maxTicks: 800 },
    { cmd: 'tick', n: 60 },
  ],
  forbidEvents: ['error'],
};