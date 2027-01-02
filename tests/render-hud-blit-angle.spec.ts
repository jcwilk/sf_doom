import { test, expect } from '@playwright/test';

/** Same as default CI preview URL; this project uses ANGLE desktop GL instead of SwiftShader. */
test('displayed HUD frame is not black after boot', async ({ page }) => {
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.waitForTimeout(600);

  const sample = await page.evaluate(() => {
    const hud = document.getElementById('hud') as HTMLCanvasElement | null;
    if (!hud) return null;
    const ctx = hud.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const probes: Array<{ x: number; y: number; sum: number }> = [];
    for (const [x, y] of [
      [320, 120],
      [320, 200],
      [160, 180],
      [480, 180],
    ] as const) {
      const d = ctx.getImageData(x, y, 1, 1).data;
      probes.push({ x, y, sum: d[0]! + d[1]! + d[2]! });
    }
    const minSum = Math.min(...probes.map((p) => p.sum));
    return { probes, minSum };
  });

  expect(sample, 'HUD canvas missing').not.toBeNull();
  expect(
    sample!.minSum,
    `HUD view stayed black at ANGLE GL: ${JSON.stringify(sample!.probes)}`,
  ).toBeGreaterThan(80);
});

test('click-to-play overlay hides and frame keeps updating', async ({ page }) => {
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  const before = await page.evaluate(() => {
    const hud = document.getElementById('hud') as HTMLCanvasElement;
    const ctx = hud.getContext('2d', { willReadFrequently: true })!;
    const d = ctx.getImageData(300, 200, 1, 1).data;
    return d[0]! + d[1]! + d[2]!;
  });
  expect(before).toBeGreaterThan(80);

  await page.locator('#click-lock-hint').click();
  await page.waitForFunction(() => document.getElementById('click-lock-hint')?.classList.contains('hidden'));
  await page.waitForTimeout(400);

  const after = await page.evaluate(() => {
    const hud = document.getElementById('hud') as HTMLCanvasElement;
    const ctx = hud.getContext('2d', { willReadFrequently: true })!;
    const d = ctx.getImageData(300, 200, 1, 1).data;
    return d[0]! + d[1]! + d[2]!;
  });
  expect(after).toBeGreaterThan(80);
});