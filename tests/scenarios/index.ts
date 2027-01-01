import { mission16Slice } from './mission16-slice.ts';
import { layoutSanity } from './layout-sanity.ts';
import { touchDrag } from './touch-drag.ts';
import { docScreens } from './doc-screens.ts';
import type { ScenarioDef, ViewportDef } from '../harness/types.ts';

export const VIEWPORTS: ViewportDef[] = [
  { id: 'desktop', width: 1280, height: 720, deviceScaleFactor: 1 },
  { id: 'mobile-412', width: 412, height: 915, deviceScaleFactor: 2.625 },
  { id: 'mobile-360', width: 360, height: 780, deviceScaleFactor: 3 },
];

export const SCENARIOS: ScenarioDef[] = [mission16Slice, layoutSanity, touchDrag, docScreens];

export function runsForViewport(viewportId: string): ScenarioDef[] {
  return SCENARIOS.filter((s) => s.viewports.includes(viewportId));
}

export function allRuns(): { scenario: ScenarioDef; viewport: ViewportDef }[] {
  const out: { scenario: ScenarioDef; viewport: ViewportDef }[] = [];
  for (const vp of VIEWPORTS) {
    for (const sc of runsForViewport(vp.id)) {
      out.push({ scenario: sc, viewport: vp });
    }
  }
  return out;
}