import { chromium } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import type { ScenarioDef, ScenarioCommand } from '../../scenarios/types.ts';
import type { ScenarioResult } from './runScenario.ts';

export async function runScenarioRender(
  def: ScenarioDef,
  root: string,
): Promise<ScenarioResult & { mode: 'render' }> {
  const preview: ChildProcess = spawn(
    'npm',
    ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'],
    { cwd: root, stdio: 'ignore' },
  );
  await waitForPreview();

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors: string[] = [];

  try {
    await page.goto(`http://127.0.0.1:4173/sf_doom/?seed=${def.seed ?? 42}&fasttime=1`);
    await page.waitForFunction(() => window.__sfdoom?.ready);
    await page.evaluate(() => window.__sfdoom.dismissStart());

    for (const step of def.steps) {
      await runBrowserStep(page, step);
    }

    const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
    const types = events.map((e: { type: string }) => e.type);
    const missing = def.expectEvents?.filter((t) => !types.includes(t)) ?? [];
    const forbiddenSeen = def.forbidEvents?.filter((t) => types.includes(t)) ?? [];
    const stairEvents = events.filter(
      (e: { type: string; path?: string; minClearance?: number }) =>
        e.type === 'stair_clearance',
    ) as { path: string; minClearance: number }[];
    const stairClearance = stairEvents.length
      ? Object.fromEntries(stairEvents.map((e) => [e.path, e.minClearance]))
      : undefined;
    if (def.expectEvents?.includes('stair_clearance')) {
      for (const requiredPath of ['entrance_stairs', 'platform_stairs'] as const) {
        const ev = stairEvents.find((e) => e.path === requiredPath);
        if (!ev) {
          errors.push(`missing stair_clearance event for ${requiredPath}`);
        } else if (ev.minClearance < 0.6) {
          errors.push(`stair_clearance ${requiredPath} min ${ev.minClearance}m < 0.6m`);
        }
      }
    }

    const state = await page.evaluate(() => window.__sfdoom.getState());

    return {
      mode: 'render',
      id: def.id,
      pass:
        errors.length === 0 && missing.length === 0 && forbiddenSeen.length === 0,
      ticks: state.tick,
      missingEvents: missing,
      forbiddenSeen,
      ...(stairClearance ? { stairClearance } : {}),
      errors,
    };
  } catch (e) {
    errors.push(e instanceof Error ? e.message : String(e));
    return {
      mode: 'render',
      id: def.id,
      pass: false,
      ticks: 0,
      missingEvents: def.expectEvents ?? [],
      forbiddenSeen: [],
      errors,
    };
  } finally {
    await browser.close();
    preview.kill('SIGTERM');
  }
}

async function runBrowserStep(page: import('@playwright/test').Page, step: ScenarioCommand) {
  switch (step.cmd) {
    case 'setSeed':
      await page.evaluate((s) => window.__sfdoom.setSeed(s), step.seed);
      break;
    case 'teleport':
      if (step.area) await page.evaluate((a) => window.__sfdoom.teleport(a), step.area);
      else {
        await page.evaluate(
          (p) => window.__sfdoom.teleport({ x: p.x, z: p.z, yaw: p.yaw }),
          { x: step.x ?? 0, z: step.z ?? 0, yaw: step.yaw ?? 0 },
        );
      }
      break;
    case 'input':
      await page.evaluate((s) => {
        window.__sfdoom.setInput({
          moveF: s.moveF,
          moveS: s.moveS,
          turn: s.turn,
          run: s.run ?? false,
        });
        for (let i = 0; i < s.ticks; i++) window.__sfdoom.tick(1);
      }, step);
      break;
    case 'walkTo':
      await page.evaluate((w) => window.__sfdoom.walkTo(w), step.waypoint);
      await page.evaluate((m) => window.__sfdoom.tick(m), step.maxTicks ?? 3000);
      break;
    case 'action':
      await page.evaluate((n) => window.__sfdoom.action(n), step.name);
      break;
    case 'tick':
      await page.evaluate((n) => window.__sfdoom.tick(n), step.n);
      break;
    case 'setTimeOfDay':
      await page.evaluate((t) => window.__sfdoom.setTimeOfDay(t), step.t);
      break;
    case 'setTrainRideSeconds':
      await page.evaluate((s) => window.__sfdoom.setTrainRideSeconds(s), step.sec);
      break;
    case 'setTimeScale':
      await page.evaluate((s) => window.__sfdoom.setTimeScale(s), step.scale);
      break;
    default:
      break;
  }
}

async function waitForPreview() {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch('http://127.0.0.1:4173/sf_doom/');
      if (r.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('preview server timeout');
}
