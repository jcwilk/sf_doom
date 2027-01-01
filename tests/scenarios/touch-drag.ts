import type { ScenarioDef } from '../harness/types.ts';

export const touchDrag: ScenarioDef = {
  id: 'touch-drag',
  title: 'Touch drag moves player on visible canvas',
  viewports: ['mobile-412', 'desktop'],
  expectEvents: ['mission.started'],
  steps: [
    { type: 'reset', seed: 7 },
    { type: 'dismissStart' },
    { type: 'assertLayout' },
    { type: 'touchDrag', dy: -90, dx: 20 },
    { type: 'assertMoved', minDist: 0.35 },
    { type: 'screenshot', name: 'post-touch-drag' },
  ],
};