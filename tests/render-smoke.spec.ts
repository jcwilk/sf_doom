import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const outDir = path.join(process.cwd(), 'out', 'captures', 'render-smoke');

test('render smoke: plaza boot screenshot', async ({ page }) => {
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.waitForTimeout(400);
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, 'render-smoke.png');
  await page.screenshot({ path: file });
  const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
  expect(events.some((e) => e.type === 'mission_started')).toBe(true);
  expect(events.some((e) => e.type === 'entered_area')).toBe(true);
});