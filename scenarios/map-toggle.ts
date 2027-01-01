import type { ScenarioDef } from './types.ts';

export const mapToggle: ScenarioDef = {
  id: 'map_toggle',
  title: 'Transit map open/close',
  seed: 42,
  maxTicks: 100,
  steps: [
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 2 },
    { cmd: 'action', name: 'toggleMap' },
    { cmd: 'tick', n: 2 },
  ],
  expectEvents: ['map_opened', 'map_closed'],
  forbidEvents: ['error'],
};