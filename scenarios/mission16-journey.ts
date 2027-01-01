import type { ScenarioDef } from './types.ts';

/**
 * Full vertical-slice journey: default spawn → Clipper → mural photo →
 * stairs/concourse → platform → board → ride arrival.
 * High parity: real walkTo + input actions, no mission skips via teleport.
 */
export const mission16Journey: ScenarioDef = {
  id: 'mission16_journey',
  title: 'Plaza explore, mission collectibles, board BART, ride to 24th',
  seed: 42,
  maxTicks: 12_000,
  steps: [
    { cmd: 'tick', n: 45 },
    { cmd: 'walkTo', waypoint: 'clipper', maxTicks: 1200 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'tick', n: 10 },
    { cmd: 'walkTo', waypoint: 'mural', maxTicks: 1200 },
    { cmd: 'action', name: 'photo' },
    { cmd: 'tick', n: 10 },
    { cmd: 'walkTo', waypoint: 'platform', maxTicks: 4500 },
    { cmd: 'tick', n: 20 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'setTrainRideSeconds', sec: 2 },
    { cmd: 'tick', n: 240 },
  ],
  expectEvents: [
    'mission_started',
    'entered_area',
    'collectible_picked',
    'photo_taken',
    'mission_updated',
    'stairs_step',
    'fare_gate_passed',
    'boarded_train',
    'doors_closed',
    'ride_started',
    'ride_arrived',
  ],
  forbidEvents: ['error'],
};