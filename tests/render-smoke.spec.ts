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

test('pit & platform stair visibility: no sky void or black pop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('?seed=42&fasttime=0&test=1');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.evaluate(() => {
    document.getElementById('click-lock-hint')?.classList.add('hidden');
  });

  // 1. Fixed plaza viewpoints looking sideways/down toward NE and SW entrance pits + down the SW pit stairs:
  //    Sample the ground/deck/pit region against the sky color (no lavender/sky void).
  const plazaViews = [
    { name: 'ne_from_shelter_s', x: 25, z: 13, yaw: Math.PI / 2, ys: [0.78, 0.84] },
    { name: 'ne_from_west', x: 15, z: 22.5, yaw: 0, ys: [0.76, 0.82] },
    { name: 'sw_from_kiosk_n', x: -24, z: -18, yaw: -Math.PI / 2, ys: [0.76, 0.82] },
    { name: 'sw_from_ne_bus', x: -12, z: -20, yaw: Math.atan2(-8.5, -13), ys: [0.76, 0.82] },
    { name: 'sw_from_east', x: -12, z: -28.5, yaw: Math.PI, ys: [0.76, 0.82] },
    { name: 'sw_stairs_mid', x: -24.9, z: -28.5, yaw: 0, ys: [0.58, 0.7, 0.8] },
  ];

  for (const v of plazaViews) {
    await page.evaluate((vw) => {
      window.__sfdoom.teleport({ x: vw.x, z: vw.z, yaw: vw.yaw, layer: 'street' });
      window.__sfdoom.tick(2);
    }, v);
    await page.waitForTimeout(80);

    const probe = await page.evaluate((ys) => {
      const glCanvas = document.getElementById('game') as HTMLCanvasElement | null;
      if (!glCanvas) return null;
      const w = glCanvas.width;
      const h = glCanvas.height;
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext('2d')!;
      ctx.drawImage(glCanvas, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      const at = (nx: number, ny: number) => {
        const px = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
        const py = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
        const idx = (py * w + px) * 4;
        return [data[idx]!, data[idx + 1]!, data[idx + 2]!] as [number, number, number];
      };
      let skyVoidCount = 0;
      const hits: Array<{ nx: number; ny: number; rgb: [number, number, number] }> = [];
      for (const nx of [0.16, 0.28, 0.4, 0.5, 0.6, 0.72, 0.84]) {
        for (const ny of ys) {
          const rgb = at(nx, ny);
          const [r, g, b] = rgb;
          // Daytime sky dome & clearColor is bright lavender-blue (b >= 200, b - r >= 40).
          const isLavenderSky = b >= 200 && b - r >= 40 && b - g >= 40;
          if (isLavenderSky) {
            skyVoidCount++;
            hits.push({ nx, ny, rgb });
          }
        }
      }
      return { skyVoidCount, hits };
    }, v.ys);
    expect(probe, `canvas probe failed for ${v.name}`).not.toBeNull();
    expect(
      probe!.skyVoidCount,
      `${v.name} showed sky/lavender void pixels: ${JSON.stringify(probe!.hits)}`,
    ).toBe(0);
  }

  // 2. Mezzanine viewpoints approaching the top of the platform stairs (including z < -6.5):
  //    Sample center-screen stairwell opening right below the sloped soffit to verify no black clear-color pop.
  const mezzViews = [
    { name: 'mezz_z_minus7', x: 0, z: -7.0, yaw: Math.PI / 2 },
    { name: 'mezz_z_minus6_6', x: 0, z: -6.6, yaw: Math.PI / 2 },
    { name: 'mezz_z_minus6_4', x: 0, z: -6.4, yaw: Math.PI / 2 },
    { name: 'mezz_z_minus3_5', x: 0, z: -3.5, yaw: Math.PI / 2 },
  ];

  for (const v of mezzViews) {
    await page.evaluate((vw) => {
      window.__sfdoom.teleport({ x: vw.x, z: vw.z, yaw: vw.yaw, layer: 'mezz' });
      window.__sfdoom.tick(2);
    }, v);
    await page.waitForTimeout(80);

    const probe = await page.evaluate(() => {
      const glCanvas = document.getElementById('game') as HTMLCanvasElement | null;
      if (!glCanvas) return null;
      const w = glCanvas.width;
      const h = glCanvas.height;
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext('2d')!;
      ctx.drawImage(glCanvas, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      const at = (nx: number, ny: number) => {
        const px = Math.min(w - 1, Math.max(0, Math.round(nx * (w - 1))));
        const py = Math.min(h - 1, Math.max(0, Math.round(ny * (h - 1))));
        const idx = (py * w + px) * 4;
        return [data[idx]!, data[idx + 1]!, data[idx + 2]!] as [number, number, number];
      };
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
      return { avgSum: sumTotal / count, minSum };
    });
    expect(probe, `canvas probe failed for ${v.name}`).not.toBeNull();
    // Underground clearColor is (0.04, 0.04, 0.06) => RGB sum ~35; rendered platform deck is >= 140.
    expect(probe!.minSum, `${v.name} showed black void pixel at stair opening`).toBeGreaterThan(80);
  }

  const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
  const culled = events.filter((e) => e.type === 'culled_in_view');
  expect(culled, `culled_in_view events: ${JSON.stringify(culled)}`).toHaveLength(0);
  const okTargets = new Set(
    events
      .filter((e): e is Extract<(typeof events)[number], { type: 'visibility_ok' }> => e.type === 'visibility_ok')
      .map((e) => e.target),
  );
  expect(okTargets.has('ne_pit')).toBe(true);
  expect(okTargets.has('sw_pit')).toBe(true);
  expect(okTargets.has('platform_opening')).toBe(true);
});
