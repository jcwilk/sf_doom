import type { ScenarioDef } from './types.ts';

/**
 * Sample renderer perf at representative poses along the vertical slice (browser `npm run perf`).
 * Uses teleports + short tick bursts so perf sampling stays fast while covering each area.
 */
export const perfJourney: ScenarioDef = {
  id: 'perf_journey',
  title: 'Mission16 area perf samples along the journey route',
  seed: 42,
  maxTicks: 800,
  steps: [
    { cmd: 'teleport', x: -11, z: 22, yaw: -Math.PI / 2, layer: 'street' },
    { cmd: 'tick', n: 15 },
    { cmd: 'teleport', x: 10, z: 12, yaw: 0.5, layer: 'street' },
    { cmd: 'tick', n: 15 },
    { cmd: 'teleport', x: -31, z: -28.5, yaw: 0, layer: 'street' },
    { cmd: 'tick', n: 15 },
    { cmd: 'teleport', x: 0, z: -16, yaw: Math.PI / 2, layer: 'mezz' },
    { cmd: 'tick', n: 15 },
    { cmd: 'teleport', x: 0, z: 10, yaw: Math.PI / 2, layer: 'platform' },
    { cmd: 'tick', n: 15 },
    { cmd: 'teleport', area: 'train_car' },
    { cmd: 'tick', n: 15 },
  ],
  expectEvents: ['perf_area'],
  forbidEvents: ['error'],
};