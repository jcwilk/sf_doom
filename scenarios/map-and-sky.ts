import type { ScenarioDef } from './types.ts';

/** Transit map overlay and accelerated day/night cycle (lighting bucket changes). */
export const mapAndSky: ScenarioDef = {
  id: 'map_and_sky',
  title: 'Transit map toggle and time-of-day advance',
  seed: 42,
  maxTicks: 800,
  steps: [
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 4 },
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 4 },
    { cmd: 'setTimeScale', scale: 120 },
    { cmd: 'tick', n: 520 },
  ],
  expectEvents: ['map_opened', 'map_closed', 'time_of_day_changed'],
  forbidEvents: ['error'],
};