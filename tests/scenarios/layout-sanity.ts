import type { ScenarioDef } from '../harness/types.ts';

export const layoutSanity: ScenarioDef = {
  id: 'layout-sanity',
  title: 'Post-start layout + opaque transit map at every viewport',
  viewports: ['desktop', 'mobile-412', 'mobile-360'],
  expectEvents: ['mission.started'],
  steps: [
    { type: 'reset', seed: 1 },
    { type: 'dismissStart' },
    { type: 'assertLayout' },
    { type: 'assertMessagePhoneNoOverlap' },
    { type: 'assertMessageFitsBar' },
    { type: 'screenshot', name: 'post-start' },
    { type: 'assertMapOpaque' },
    { type: 'action', name: 'toggleMap' },
    { type: 'wait', ms: 80 },
    { type: 'screenshot', name: 'transit-map' },
  ],
};