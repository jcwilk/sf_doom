import type { ScenarioDef } from './types.ts';

/**
 * Full vertical-slice journey: default spawn → Clipper → zombie bump → mural photo →
 * SW pit stairs → fare gates → platform → board → ride arrival, plus transit map toggle.
 */
export const mission16Journey: ScenarioDef = {
  id: 'mission16_journey',
  title: 'Plaza explore, mission collectibles, board BART, ride to 24th',
  seed: 42,
  maxTicks: 22_000,
  steps: [
    { cmd: 'tick', n: 30 },
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 4 },
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 6 },
    { cmd: 'walkTo', waypoint: 'clipper', maxTicks: 2400 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'tick', n: 8 },
    { cmd: 'walkTo', waypoint: 'zombie_plaza', maxTicks: 5000 },
    { cmd: 'walkTo', waypoint: 'mural', maxTicks: 6000 },
    { cmd: 'setYaw', yaw: Math.PI },
    { cmd: 'tick', n: 4 },
    { cmd: 'action', name: 'photo' },
    { cmd: 'tick', n: 10 },
    { cmd: 'walkTo', waypoint: 'platform', maxTicks: 14_000 },
    { cmd: 'tick', n: 20 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'setTrainRideSeconds', sec: 2 },
    { cmd: 'tick', n: 240 },
  ],
  expectEvents: [
    'mission_started',
    'map_opened',
    'map_closed',
    'entered_area',
    'collectible_picked',
    'zombie_bump',
    'photo_taken',
    'mission_updated',
    'stairs_step',
    'stair_clearance',
    'visibility_ok',
    'fare_gate_passed',
    'boarded_train',
    'doors_closed',
    'ride_started',
    'ride_arrived',
  ],
  forbidEvents: ['error', 'near_wall', 'low_ceiling', 'culled_in_view'],
};