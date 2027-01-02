import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const outDir = path.join(process.cwd(), 'out', 'captures', 'render-smoke');

test('render smoke: plaza boot screenshot', async ({ page }) => {
  await page.goto('?seed=42&fasttime=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.waitForTimeout(400);
  const hudLuma = await page.evaluate(() => {
    const hud = document.getElementById('hud') as HTMLCanvasElement;
    const ctx = hud.getContext('2d', { willReadFrequently: true })!;
    const d = ctx.getImageData(320, 200, 1, 1).data;
    return d[0]! + d[1]! + d[2]!;
  });
  expect(hudLuma, 'HUD view pixel stayed black').toBeGreaterThan(80);
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, 'render-smoke.png');
  await page.screenshot({ path: file });
  const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
  expect(events.some((e) => e.type === 'mission_started')).toBe(true);
  expect(events.some((e) => e.type === 'entered_area')).toBe(true);
});

test('pit & platform stair visibility: no sky void or black pop', async ({ page }) => {
  // Use 640x360 (16:9, 4x fewer pixels for software WebGL on CI) so all viewpoints render well within timeout.
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('?seed=42&fasttime=0&test=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);

  const report = await page.evaluate(async () => {
    document.getElementById('click-lock-hint')?.classList.add('hidden');
    const glCanvas = document.getElementById('game') as HTMLCanvasElement | null;
    if (!glCanvas) return null;

    const tmp = document.createElement('canvas');
    const ctx = tmp.getContext('2d')!;
    const nextFrames = () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

    const sampleCanvas = () => {
      const w = glCanvas.width;
      const h = glCanvas.height;
      if (tmp.width !== w || tmp.height !== h) {
        tmp.width = w;
        tmp.height = h;
      }
      ctx.drawImage(glCanvas, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      return (nx: number, ny: number): [number, number, number] => {
        const px = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
        const py = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
        const idx = (py * w + px) * 4;
        return [data[idx]!, data[idx + 1]!, data[idx + 2]!];
      };
    };

    const plazaViews = [
      { name: 'ne_from_shelter_s', x: 25, z: 13, yaw: Math.PI / 2, ys: [0.78, 0.84] },
      { name: 'ne_from_west', x: 15, z: 22.5, yaw: 0, ys: [0.76, 0.82] },
      { name: 'sw_from_kiosk_n', x: -24, z: -18, yaw: -Math.PI / 2, ys: [0.76, 0.82] },
      { name: 'sw_from_ne_bus', x: -12, z: -20, yaw: Math.atan2(-8.5, -13), ys: [0.76, 0.82] },
      { name: 'sw_from_east', x: -12, z: -28.5, yaw: Math.PI, ys: [0.76, 0.82] },
      { name: 'sw_stairs_mid', x: -24.9, z: -28.5, yaw: 0, ys: [0.58, 0.7, 0.8] },
    ];

    const plazaResults: Array<{
      name: string;
      skyVoidCount: number;
      hits: Array<{ nx: number; ny: number; rgb: [number, number, number] }>;
    }> = [];

    for (const v of plazaViews) {
      window.__sfdoom.teleport({ x: v.x, z: v.z, yaw: v.yaw, layer: 'street' });
      window.__sfdoom.tick(2);
      await nextFrames();
      const at = sampleCanvas();
      const hits: Array<{ nx: number; ny: number; rgb: [number, number, number] }> = [];
      for (const nx of [0.16, 0.28, 0.4, 0.5, 0.6, 0.72, 0.84]) {
        for (const ny of v.ys) {
          const rgb = at(nx, ny);
          const [r, g, b] = rgb;
          if (b >= 200 && b - r >= 40 && b - g >= 40) {
            hits.push({ nx, ny, rgb });
          }
        }
      }
      plazaResults.push({ name: v.name, skyVoidCount: hits.length, hits });
    }

    const mezzViews = [
      { name: 'mezz_z_minus7', x: 0, z: -7.0, yaw: Math.PI / 2 },
      { name: 'mezz_z_minus6_6', x: 0, z: -6.6, yaw: Math.PI / 2 },
      { name: 'mezz_z_minus6_4', x: 0, z: -6.4, yaw: Math.PI / 2 },
      { name: 'mezz_z_minus3_5', x: 0, z: -3.5, yaw: Math.PI / 2 },
    ];

    const mezzResults: Array<{ name: string; minSum: number; avgSum: number }> = [];
    for (const v of mezzViews) {
      window.__sfdoom.teleport({ x: v.x, z: v.z, yaw: v.yaw, layer: 'mezz' });
      window.__sfdoom.tick(2);
      await nextFrames();
      const at = sampleCanvas();
      let minSum = Infinity;
      let sumTotal = 0;
      let count = 0;
      for (const nx of [0.46, 0.5, 0.54]) {
        for (const ny of [0.75, 0.78]) {
          const [r, g, b] = at(nx, ny);
          const s = r + g + b;
          minSum = Math.min(minSum, s);
          sumTotal += s;
          count++;
        }
      }
      mezzResults.push({ name: v.name, minSum, avgSum: sumTotal / count });
    }

    return {
      plazaResults,
      mezzResults,
      events: window.__sfdoom.getStructuredEvents(),
    };
  });

  expect(report, 'canvas probe failed').not.toBeNull();
  for (const r of report!.plazaResults) {
    expect(
      r.skyVoidCount,
      `${r.name} showed sky/lavender void pixels: ${JSON.stringify(r.hits)}`,
    ).toBe(0);
  }
  for (const r of report!.mezzResults) {
    // Underground clearColor is (0.04, 0.04, 0.06) => RGB sum ~35; rendered platform deck is >= 140.
    expect(r.minSum, `${r.name} showed black void pixel at stair opening`).toBeGreaterThan(80);
  }

  const culled = report!.events.filter((e) => e.type === 'culled_in_view');
  expect(culled, `culled_in_view events: ${JSON.stringify(culled)}`).toHaveLength(0);
  const okTargets = new Set(
    report!.events
      .filter(
        (e): e is Extract<(typeof report.events)[number], { type: 'visibility_ok' }> =>
          e.type === 'visibility_ok',
      )
      .map((e) => e.target),
  );
  expect(okTargets.has('ne_pit')).toBe(true);
  expect(okTargets.has('sw_pit')).toBe(true);
  expect(okTargets.has('platform_opening')).toBe(true);
});

test('NE covered flight & junction render: treads visible, no black voids', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('?seed=42&fasttime=0&test=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);

  const report = await page.evaluate(async () => {
    document.getElementById('click-lock-hint')?.classList.add('hidden');
    const glCanvas = document.getElementById('game') as HTMLCanvasElement | null;
    if (!glCanvas) return null;

    const tmp = document.createElement('canvas');
    const ctx = tmp.getContext('2d')!;
    const nextFrames = () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    const sampleCanvas = () => {
      const w = glCanvas.width;
      const h = glCanvas.height;
      if (tmp.width !== w || tmp.height !== h) {
        tmp.width = w;
        tmp.height = h;
      }
      ctx.drawImage(glCanvas, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      return (nx: number, ny: number): [number, number, number] => {
        const px = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
        const py = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
        const idx = (py * w + px) * 4;
        return [data[idx]!, data[idx + 1]!, data[idx + 2]!];
      };
    };

    const views = [
      { name: 'ne_flight_20_3_west', x: 20.3, z: 22.5, yaw: Math.PI, layer: 'street' as const, checkSpread: true },
      { name: 'ne_flight_16_9_west', x: 16.9, z: 22.5, yaw: Math.PI, layer: 'street' as const, checkSpread: true },
      { name: 'ne_junction_east', x: 10.85, z: 28.32, yaw: 0, layer: 'mezz' as const, checkSpread: false },
      { name: 'ne_bottom_stair_nw', x: 12.6, z: 25.0, yaw: (3 * Math.PI) / 4, layer: 'mezz' as const, checkSpread: false },
      { name: 'ne_barrier_landing_s', x: 10.0, z: 22.5, yaw: -Math.PI / 2, layer: 'mezz' as const, checkSpread: true },
    ];

    const results: Array<{ name: string; minSum: number; lumaSpread: number; checkSpread: boolean }> = [];
    for (const v of views) {
      window.__sfdoom.teleport({ x: v.x, z: v.z, yaw: v.yaw, layer: v.layer });
      window.__sfdoom.tick(2);
      await nextFrames();
      const at = sampleCanvas();
      let minSum = Infinity;
      let minLuma = Infinity;
      let maxLuma = -Infinity;
      for (const nx of [0.35, 0.5, 0.65]) {
        for (const ny of [0.58, 0.68, 0.78, 0.86]) {
          const [r, g, b] = at(nx, ny);
          const s = r + g + b;
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          minSum = Math.min(minSum, s);
          minLuma = Math.min(minLuma, luma);
          maxLuma = Math.max(maxLuma, luma);
        }
      }
      results.push({ name: v.name, minSum, lumaSpread: maxLuma - minLuma, checkSpread: v.checkSpread });
    }
    return results;
  });

  expect(report, 'canvas probe failed').not.toBeNull();
  for (const r of report!) {
    expect(r.minSum, `${r.name} showed black void pixel`).toBeGreaterThan(80);
    if (r.checkSpread) {
      expect(r.lumaSpread, `${r.name} showed flat uniform wall instead of treads`).toBeGreaterThan(15);
    }
  }
});
