import { test, expect, type Browser } from '@playwright/test';
import { allRuns, VIEWPORTS } from './scenarios/index.ts';
import { runScenario, ARTIFACT_ROOT } from './harness/runScenario.ts';
import { writeSummary } from './harness/summary.ts';
import type { ScenarioRunResult } from './harness/types.ts';
import * as fs from 'fs';

const results: ScenarioRunResult[] = [];

test.describe.configure({ mode: 'serial' });

async function withViewport(
  browser: Browser,
  viewportId: string,
  fn: (page: import('@playwright/test').Page) => Promise<void>,
  opts?: { forceTouch?: boolean },
) {
  const vp = VIEWPORTS.find((v) => v.id === viewportId)!;
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.deviceScaleFactor,
    hasTouch: vp.id.startsWith('mobile') || opts?.forceTouch === true,
  });
  await context.addInitScript(() => {
    Object.defineProperty(document.fonts, 'ready', {
      get: () => Promise.resolve(),
      configurable: true,
    });
  });
  if (vp.deviceScaleFactor === 1) {
    await context.addInitScript(() => {
      Object.defineProperty(window, 'devicePixelRatio', { get: () => 1, configurable: true });
    });
  }
  const page = await context.newPage();
  await fn(page);
  await context.close();
}

test.afterAll(() => {
  fs.mkdirSync(ARTIFACT_ROOT, { recursive: true });
  const summary = writeSummary(results);
  if (!summary.pass) {
    console.log('Playtest summary written to', `${ARTIFACT_ROOT}/summary.md`);
  }
});

for (const { scenario, viewport } of allRuns()) {
  test(`${viewport.id} · ${scenario.id}`, async ({ browser }) => {
    await withViewport(
      browser,
      viewport.id,
      async (page) => {
      const run = await runScenario(page, scenario, viewport.id);
      results.push(run);
      if (run.layoutErrors?.length) {
        expect(run.layoutErrors, run.layoutErrors.join('; ')).toEqual([]);
      }
      if (run.error) {
        expect(run.error, run.error).toBeUndefined();
      }
      expect(run.missingEvents, `missing: ${run.missingEvents.join(', ')}`).toEqual([]);
      },
      { forceTouch: scenario.id === 'touch-drag' },
    );
  });
}

test('artifact directory exists', () => {
  expect(fs.existsSync(ARTIFACT_ROOT)).toBe(true);
});