import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from '@playwright/test';

const outDir = path.join(process.cwd(), 'out', 'scenarios', 'ne_covered_tread_sightline');

test('covered NE tread sightline from plaza deck (screenshot)', async ({ page }) => {
  fs.mkdirSync(outDir, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('?seed=42&fasttime=0');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.evaluate(() => document.getElementById('click-lock-hint')?.classList.add('hidden'));

  const pick = await page.evaluate(() => {
    window.__sfdoom.teleport({ x: 20.3, z: 22.5, yaw: Math.PI, layer: 'street' });
    window.__sfdoom.setViewAngles(Math.PI, 0.42);
    return window.__sfdoom.geometryPickSightline({
      yaw: Math.PI,
      pitch: 0.42,
      pitchSweep: [0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.88, 0.92],
      maxDistance: 20,
    });
  });

  expect(pick?.hit?.surface).toBe('floor');
  expect(pick?.hit?.sectorId?.startsWith('ne_tunnel_')).toBe(true);
  expect(pick?.hit?.floorTex).toContain('stairs_step');

  await page.screenshot({ path: path.join(outDir, 'west-down-plaza-deck.png') });
});