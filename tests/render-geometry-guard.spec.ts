import { test, expect } from '@playwright/test';
import { VIEW_H, VIEW_W } from '../src/config.ts';

test('key viewpoints keep lit geometry and non-void pixels', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('?seed=42&fasttime=0');
  await page.waitForFunction(() => window.__sfdoom?.ready);
  await page.evaluate(() => document.getElementById('click-lock-hint')?.classList.add('hidden'));

  const probes = await page.evaluate(() => {
    const poses = [
      {
        name: 'plaza_railing',
        x: -12,
        z: -28.5,
        yaw: Math.PI,
        layer: 'street' as const,
        minLit: 40,
        minRgb: 70,
        needPortal: true,
      },
      {
        name: 'entrance_stairs',
        x: -24.9,
        z: -28.5,
        yaw: 0,
        layer: 'street' as const,
        minLit: 35,
        minRgb: 60,
        needPortal: false,
      },
      {
        name: 'mezz_gates',
        x: 0,
        z: -16,
        yaw: Math.PI / 2,
        layer: 'mezz' as const,
        minLit: 15,
        minRgb: 80,
        needPortal: true,
      },
      {
        name: 'platform_deck',
        x: 0,
        z: 10,
        yaw: Math.PI / 2,
        layer: 'platform' as const,
        minLit: 8,
        minRgb: 80,
        needPortal: false,
      },
      {
        name: 'ne_fare_barrier',
        x: 10.2,
        z: 21,
        yaw: -Math.PI / 2,
        layer: 'mezz' as const,
        minLit: 12,
        minRgb: 70,
        needPortal: false,
        minSolidWalls: 1,
      },
    ];
    window.__sfdoom.teleport('train_car');
    const trainProbe = window.__sfdoom.geometryProbeAt(
      { x: 5.6, z: 10, yaw: Math.PI / 2 - 0.08, layer: 'train' },
      [
        { nx: 0.45, ny: 0.55 },
        { nx: 0.5, ny: 0.6 },
      ],
    );
    return [
      ...poses.map((p) => ({
        name: p.name,
        expect: p,
        actual: window.__sfdoom.geometryProbeAt(
          { x: p.x, z: p.z, yaw: p.yaw, layer: p.layer },
        [
          { nx: 0.45, ny: 0.55 },
          { nx: 0.5, ny: 0.6 },
          { nx: 0.55, ny: 0.65 },
        ],
        ),
      })),
      {
        name: 'train_interior',
        expect: { minLit: 5, minRgb: 60, needPortal: false },
        actual: trainProbe,
      },
    ];
  });

  for (const row of probes) {
    const { expect: exp, actual } = row;
    expect(Math.abs(actual.renderWidth - VIEW_W), row.name).toBeLessThanOrEqual(1);
    expect(Math.abs(actual.renderHeight - VIEW_H), row.name).toBeLessThanOrEqual(1);
    expect(actual.visibleLitMeshes, `${row.name} lit count`).toBeGreaterThanOrEqual(exp.minLit);
    expect(actual.minRgbSum, `${row.name} void/black`).toBeGreaterThan(exp.minRgb);
    if (exp.needPortal) {
      expect(actual.portalMeshVisible, `${row.name} portal mesh`).toBe(true);
    }
    if ('minSolidWalls' in exp && exp.minSolidWalls) {
      expect(actual.solidWallMeshesVisible, `${row.name} solid fare walls`).toBeGreaterThanOrEqual(
        exp.minSolidWalls,
      );
    }
  }
});