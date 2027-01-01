import type { ScenarioDef } from './types.ts';

/** Walk the waypoint spine; player must stay inside the nav volume (no error events). */
export const navSpineIntegrity: ScenarioDef = {
  id: 'nav_spine_integrity',
  title: 'Spine navigation stays inside navigable bounds',
  seed: 7,
  maxTicks: 12_000,
  steps: [
    { cmd: 'walkTo', waypoint: 'kiosk_w', maxTicks: 2200 },
    { cmd: 'walkTo', waypoint: 'concourse', maxTicks: 2600 },
    { cmd: 'tick', n: 60 },
  ],
  forbidEvents: ['error'],
};