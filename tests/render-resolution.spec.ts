import { test, expect } from '@playwright/test';
import { VIEW_H, VIEW_W } from '../src/config.ts';

test('internal render resolution stays 640×400 at 1280×720', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);

  const at1280 = await page.evaluate(() => window.__sfdoom.getRenderProbe());
  expect(Math.abs(at1280.renderWidth - VIEW_W)).toBeLessThanOrEqual(1);
  expect(Math.abs(at1280.renderHeight - VIEW_H)).toBeLessThanOrEqual(1);

  const afterResize = await page.evaluate(() => window.__sfdoom.getRenderProbe());
  expect(Math.abs(afterResize.renderWidth - VIEW_W)).toBeLessThanOrEqual(1);
  expect(Math.abs(afterResize.renderHeight - VIEW_H)).toBeLessThanOrEqual(1);
});

test.describe('412×915 @2.625 DPR', () => {
  test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 });

  test('internal render resolution unchanged', async ({ page }) => {
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.waitForTimeout(200);
  const probe = await page.evaluate(() => window.__sfdoom.getRenderProbe());
  expect(Math.abs(probe.renderWidth - VIEW_W)).toBeLessThanOrEqual(1);
  expect(Math.abs(probe.renderHeight - VIEW_H)).toBeLessThanOrEqual(1);
  });
});