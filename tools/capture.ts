#!/usr/bin/env npx tsx
import { chromium } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { getScenario } from '../scenarios/registry.ts';
import type { ScenarioCommand } from '../scenarios/types.ts';
import { CAPTURE_VIEWS } from '../levels/mission16.ts';
import { TESTBOX_CAPTURE_VIEWS } from '../levels/testbox.ts';
import { getLevelById, type LevelId } from '../levels/registry.ts';
import { assertCaptureClearance } from '../src/level/raycast.ts';
import { emit } from '../src/game/events.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function argValue(args: string[], flag: string, fallback: string) {
  const hit = args.find((a) => a.startsWith(`${flag}=`));
  if (!hit) return fallback;
  return hit.slice(flag.length + 1);
}

const scriptIdx = process.argv.findIndex((a) => a.endsWith('capture.ts'));
const args = scriptIdx >= 0 ? process.argv.slice(scriptIdx + 1) : process.argv.slice(2);
const scenarioId = args.find((a) => !a.startsWith('--'));
if (!scenarioId) {
  console.error(
    'Usage: npm run capture -- <scenario|areas|testbox> [--viewport=1280x720@1] [--screenshots=at=e1,e2] [--video]',
  );
  process.exit(1);
}

const vpArg = argValue(args, 'viewport', '1280x720@1');
const vpMatch = vpArg.match(/(\d+)x(\d+)@([\d.]+)/);
const width = Number(vpMatch?.[1] ?? 1280);
const height = Number(vpMatch?.[2] ?? 720);
const dpr = Number(vpMatch?.[3] ?? 1);
const video = args.includes('--video');
const shotSpec = argValue(args, 'screenshots', 'at=entered_area');
const vpSlug = `${width}x${height}@${dpr}`;

type CaptureView = {
  x: number;
  z: number;
  yaw: number;
  label?: string;
  mapId?: string;
  layer?: import('../src/level/layers.ts').LevelLayer;
};

function requireClearance(levelId: LevelId, view: CaptureView, areaId: string) {
  const level = getLevelById(levelId);
  const layer = view.layer ?? (view.mapId === 'bart-car' ? 'train' : 'street');
  const check = assertCaptureClearance(level, view.x, view.z, view.yaw, 2, layer);
  if (!check.ok) {
    const message = `Capture preset "${areaId}" has wall ${check.distance.toFixed(2)}m ahead (< 2m)`;
    emit({ type: 'error', code: 'capture_wall_too_close', message, tick: 0, ts: Date.now() });
    console.error(message);
    process.exit(1);
  }
}

async function startPreview(): Promise<ChildProcess> {
  const proc = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: root,
    stdio: 'ignore',
  });
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch('http://127.0.0.1:4173/sf_doom/');
      if (r.ok) return proc;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill();
  throw new Error('preview timeout');
}

async function browserStep(page: import('@playwright/test').Page, step: ScenarioCommand) {
  switch (step.cmd) {
    case 'teleport':
      if (step.area) await page.evaluate((a) => window.__sfdoom.teleport(a), step.area);
      else {
        await page.evaluate(
          (p: { x: number; z: number; yaw: number }) =>
            window.__sfdoom.teleport({ x: p.x, z: p.z, yaw: p.yaw }),
          { x: step.x ?? 0, z: step.z ?? 0, yaw: step.yaw ?? 0 },
        );
      }
      break;
    case 'tick':
      await page.evaluate((n) => window.__sfdoom.tick(n), step.n);
      break;
    case 'action':
      await page.evaluate((n) => window.__sfdoom.action(n), step.name);
      break;
    case 'walkTo':
      await page.evaluate((w) => window.__sfdoom.walkTo(w), step.waypoint);
      await page.evaluate((m) => window.__sfdoom.tick(m), step.maxTicks ?? 2400);
      break;
    case 'input':
      await page.evaluate((s) => {
        window.__sfdoom.setInput({ moveF: s.moveF, moveS: s.moveS, turn: s.turn });
        for (let i = 0; i < s.ticks; i++) window.__sfdoom.tick(1);
      }, step);
      break;
    case 'setSeed':
      await page.evaluate((s) => window.__sfdoom.setSeed(s), step.seed);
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
    case 'waitEvent':
      await page.evaluate(
        (w) =>
          window.__sfdoom.runUntil((ev) => ev.some((e) => e.type === w.type), w.timeoutTicks ?? 600),
        { type: step.type, timeoutTicks: step.timeoutTicks },
      );
      break;
    default:
      break;
  }
}


const preview = await startPreview();
const browser = await chromium.launch();
const outBase =
  scenarioId === 'areas' || scenarioId === 'testbox'
    ? path.join(root, 'docs', 'screens', vpSlug)
    : path.join(root, 'out', 'captures', scenarioId, vpSlug);
fs.mkdirSync(outBase, { recursive: true });

const levelParam = scenarioId === 'testbox' ? 'testbox' : 'mission16';
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: dpr,
  recordVideo: video ? { dir: outBase, size: { width, height } } : undefined,
});
const page = await context.newPage();
await page.goto(`http://127.0.0.1:4173/sf_doom/?seed=42&fasttime=1&level=${levelParam}`);
await page.waitForFunction(() => window.__sfdoom?.ready);
await page.evaluate(() => window.__sfdoom.dismissStart());
await page.waitForTimeout(200);

const manifest: { file: string; tick?: number; event?: string; area?: string }[] = [];

async function shootAreaViews(views: Record<string, CaptureView>, levelId: LevelId, namePrefix: string) {
  for (const [id, view] of Object.entries(views)) {
    requireClearance(levelId, view, id);
    const v = view;
    await page.evaluate(
      (vp) => {
        window.__sfdoom.reset(42);
        if ('mapId' in vp && vp.mapId === 'bart-car') {
          window.__sfdoom.teleport('bart-car', vp.x, vp.z, vp.yaw);
          window.__sfdoom.tick(8);
        } else {
          window.__sfdoom.teleport({ x: vp.x, z: vp.z, yaw: vp.yaw, layer: vp.layer });
        }
        window.__sfdoom.setTimeOfDay(0.42);
        window.__sfdoom.setTimeScale(0);
        window.__sfdoom.tick(12);
      },
      v,
    );
    await page.waitForTimeout(scenarioId === 'testbox' ? 600 : 250);
    const file = `${namePrefix}${id}.png`;
    await page.screenshot({ path: path.join(outBase, file) });
    const st = await page.evaluate(() => window.__sfdoom.getState());
    manifest.push({ file, area: id, tick: st.tick });
  }
}

if (scenarioId === 'areas') {
  await shootAreaViews(CAPTURE_VIEWS as Record<string, CaptureView>, 'mission16', 'area-');
} else if (scenarioId === 'testbox') {
  await shootAreaViews(TESTBOX_CAPTURE_VIEWS as unknown as Record<string, CaptureView>, 'testbox', 'testbox-');
} else {
  const def = getScenario(scenarioId);
  const plannedEvents = shotSpec.startsWith('at=')
    ? shotSpec.replace('at=', '').split(',')
    : [];
  const shotTicks = shotSpec.includes('tick=')
    ? shotSpec
        .split('tick=')[1]
        ?.split(',')
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n)) ?? []
    : [];

  for (const step of def.steps) {
    await browserStep(page, step);
    const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
    const st = await page.evaluate(() => window.__sfdoom.getState());
    for (const evName of plannedEvents) {
      if (events.some((e) => e.type === evName)) {
        const file = `event-${evName}-${st.tick}.png`;
        await page.screenshot({ path: path.join(outBase, file) });
        manifest.push({ file, event: evName, tick: st.tick });
        plannedEvents.splice(plannedEvents.indexOf(evName), 1);
      }
    }
    if (shotTicks.includes(st.tick)) {
      const file = `tick-${st.tick}.png`;
      await page.screenshot({ path: path.join(outBase, file) });
      manifest.push({ file, tick: st.tick });
    }
  }
  for (const evName of plannedEvents) {
    const file = `event-${evName}-final.png`;
    await page.screenshot({ path: path.join(outBase, file) });
    manifest.push({ file, event: evName });
  }
}

fs.writeFileSync(
  path.join(outBase, 'manifest.json'),
  JSON.stringify({ scenarioId, viewport: { width, height, dpr }, manifest }, null, 2),
);
await browser.close();
preview.kill('SIGTERM');
process.exit(0);