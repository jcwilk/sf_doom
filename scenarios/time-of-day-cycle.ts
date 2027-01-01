import type { ScenarioDef } from './types.ts';

export const timeOfDayCycle: ScenarioDef = {
  id: 'time_of_day_cycle',
  title: 'Fast-forward time of day',
  seed: 42,
  maxTicks: 600,
  steps: [
    { cmd: 'setTimeScale', scale: 120 },
    { cmd: 'tick', n: 500 },
  ],
  expectEvents: ['time_of_day_changed'],
  forbidEvents: ['error'],
};