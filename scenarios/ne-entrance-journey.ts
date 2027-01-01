import type { ScenarioDef } from './types.ts';

/** Plaza → NE open stairs → covered tunnel → unpaid mezz passage → fare lobby (no teleports). */
export const neEntranceJourney: ScenarioDef = {
  id: 'ne_entrance_journey',
  title: 'NE entrance reaches unpaid mezzanine without clipping',
  seed: 42,
  maxTicks: 12_000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'walkTo', waypoint: 'ne_pit_top', maxTicks: 4000 },
    { cmd: 'walkTo', waypoint: 'ne_tunnel_end', maxTicks: 4000 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_lobby', maxTicks: 5000 },
    { cmd: 'tick', n: 30 },
  ],
  expectEvents: ['entered_area', 'stairs_step'],
  forbidEvents: ['error', 'near_wall', 'low_ceiling', 'culled_in_view'],
};