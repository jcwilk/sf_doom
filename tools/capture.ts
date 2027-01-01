#!/usr/bin/env npx tsx
import { chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { getScenario } from '../scenarios/registry.ts';
import type { ScenarioCommand } from '../scenarios/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const args = process.argv.slice(2);
const scenarioId = args[0];
if (!scenarioId) {
  console.error('Usage: npm run capture -- <scenario> [--viewport WxH@dpr] [--screenshots at=event,tick] [--video]');
  process.exit(1);
}

const vpArg = args.find((a) => a.startsWith('--viewport')) ?? '--viewport=1280x720@1';
const vpMatch = vpArg.split('=')[1]?.match(/(\d+)x(\d+)@([\d.]+)/);
const width = Number(vpMatch?.[1] ?? 1280);
const height = Number(vpMatch?.[2] ?? 720);
const dpr = Number(vpMatch?.[3] ?? 1);
const video = args.includes('--video');
const shotSpec = args.find((a) => a.startsWith('--screenshots'))?.split('=')[1] ?? 'at=entered_area';

const def = getScenario(scenarioId);
const outDir = path.join(root, 'out', 'captures', scenarioId);
fs.mkdirSync(outDir, { recursive: true });

async function execStep(page: import('@playwright/test').Page, step: ScenarioCommand) {
  switch (step.cmd) {
    case 'teleport':
      if (step.area) {
        await page.evaluate((a) => window.__sfdoom.teleport(a), step.area);
      } else {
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
      await page.evaluate((m) => window.__sfdoom.tick(m), step.maxTicks ?? 1800);
      break;
    case 'input':
      await page.evaluate(
        (s) => {
          window.__sfdoom.setInput({ moveF: s.moveF, moveS: s.moveS, turn: s.turn });
          for (let i = 0; i < s.ticks; i++) window.__sfdoom.tick(1);
        },
        { moveF: step.moveF, moveS: step.moveS, turn: step.turn, ticks: step.ticks },
      );
      break;
    default:
      break;
  }
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: dpr,
  recordVideo: video ? { dir: outDir } : undefined,
});
const page = await context.newPage();
await page.goto('http://127.0.0.1:4173/sf_doom/?seed=42&fasttime=1');
await page.waitForFunction(() => window.__sfdoom?.ready);

const manifest: { file: string; tick?: number; event?: string }[] = [];

for (const step of def.steps) {
  await execStep(page, step);
  const st = await page.evaluate(() => window.__sfdoom.getState());
  if (shotSpec.includes('tick')) {
    const file = `tick-${st.tick}.png`;
    await page.screenshot({ path: path.join(outDir, file) });
    manifest.push({ file, tick: st.tick });
  }
}

const events = await page.evaluate(() => window.__sfdoom.getStructuredEvents());
if (shotSpec.startsWith('at=')) {
  const wanted = shotSpec.replace('at=', '').split(',');
  for (const evName of wanted) {
    const ev = events.find((e) => e.type === evName);
    const file = `event-${evName}.png`;
    await page.screenshot({ path: path.join(outDir, file) });
    manifest.push({ file, event: evName, tick: ev?.tick });
  }
}

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ scenarioId, viewport: { width, height, dpr }, manifest }, null, 2));
await browser.close();
process.exit(0);