import type { ScenarioDef } from './types.ts';

export const boardAndRide: ScenarioDef = {
  id: 'board_and_ride',
  title: 'Board train, doors close, ride arrives',
  seed: 42,
  maxTicks: 800,
  steps: [
    { cmd: 'teleport', area: 'platform_16th' },
    { cmd: 'action', name: 'interact' },
    { cmd: 'tick', n: 90 },
    { cmd: 'setTrainRideSeconds', sec: 2 },
    { cmd: 'tick', n: 180 },
  ],
  expectEvents: ['boarded_train', 'doors_closed', 'ride_started', 'ride_arrived'],
  forbidEvents: ['error'],
};