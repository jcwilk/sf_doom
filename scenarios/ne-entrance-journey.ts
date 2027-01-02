import type { ScenarioDef } from './types.ts';

/** Plaza → NE open stairs → covered tunnel → unpaid mezz passage → lobby (no teleports). */
export const neEntranceJourney: ScenarioDef = {
  id: 'ne_entrance_journey',
  title: 'NE entrance reaches unpaid mezzanine without clipping',
  seed: 42,
  maxTicks: 14_000,
  steps: [
    { cmd: 'setSeed', seed: 42 },
    { cmd: 'walkTo', waypoint: 'ne_pit_top', maxTicks: 4000 },
    { cmd: 'walkTo', waypoint: 'ne_tunnel_end', maxTicks: 4000 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_landing', maxTicks: 3000 },
    { cmd: 'requireLayer', layer: 'mezz', ticks: 120 },
    { cmd: 'input', turn: 1, ticks: 90 },
    { cmd: 'input', turn: 1, ticks: 90 },
    { cmd: 'input', turn: 1, ticks: 90 },
    { cmd: 'input', turn: 1, ticks: 90 },
    { cmd: 'requireLayer', layer: 'mezz', ticks: 30 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_land_w', maxTicks: 2000 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_land_n', maxTicks: 2000 },
    { cmd: 'requireLayer', layer: 'mezz', ticks: 30 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_north', maxTicks: 3000 },
    { cmd: 'walkTo', waypoint: 'ne_mezz_lobby', maxTicks: 5000 },
    { cmd: 'tick', n: 30 },
  ],
  expectEvents: ['portal_crossed', 'entered_area', 'stairs_step'],
  forbidEvents: ['error', 'near_wall', 'low_ceiling', 'culled_in_view'],
  forbidPortalAfter: {
    afterPortalId: 'ne_pit_to_mezz',
    forbidPortalId: 'mezz_to_ne_pit',
  },
  expectFinal: {
    layer: 'mezz',
    minPy: -9.5,
    maxPy: -6.2,
    minPx: 10,
    maxPx: 20,
    minPz: -20,
    maxPz: -10,
  },
};