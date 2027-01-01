import type { ScenarioDef } from '../harness/types.ts';

export const layoutSanity: ScenarioDef = {
  id: 'layout-sanity',
  title: 'Boot and layout check (no gameplay assertions)',
  viewports: ['mobile-412', 'mobile-360'],
  expectEvents: ['mission.started'],
  steps: [
    { type: 'reset', seed: 1 },
    { type: 'screenshot', name: 'layout-boot' },
  ],
};