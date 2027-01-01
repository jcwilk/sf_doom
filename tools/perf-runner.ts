#!/usr/bin/env npx tsx
import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { perfJourney } from '../scenarios/perf-journey.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'out', 'perf');

async function startPreview(): Promise<ChildProcess> {
  const proc = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173'], {
    cwd: root,
    stdio: 'ignore',
  });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const res = await fetch('http://127.0.0.1:4173/sf_doom/');
      if (res.ok) return proc;
    } catch {
      /* retry */
    }
  }
  proc.kill();
  throw new Error('preview server timeout');
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const preview = await startPreview();
  try {
    const browser = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto('http://127.0.0.1:4173/sf_doom/?seed=42&perf=1', {
      waitUntil: 'networkidle',
    });
    await page.waitForFunction(() => Boolean((window as any).__sfdoom?.ready), { timeout: 90_000 });
    await page.evaluate(() => {
      document.getElementById('click-lock-hint')?.classList.add('hidden');
    });
    await page.waitForTimeout(200);

    const summary = await page.evaluate(() => {
      return (window as any).__sfdoom.load('perf_journey');
    });
    await page.waitForTimeout(400);

    const perfEvents = await page.evaluate(() =>
      (window as any).__sfdoom
        .getStructuredEvents()
        .filter((e: { type: string }) => e.type === 'perf_area'),
    );
    await browser.close();

    const report = {
      scenario: perfJourney.id,
      pass: summary.pass,
      meshMerge: perfEvents[0]
        ? {
            sourceMeshes: perfEvents[0].sourceMeshes,
            mergedMeshes: perfEvents[0].mergedMeshes,
          }
        : null,
      areas: perfEvents.map((e: Record<string, unknown>) => ({
        area: e.area,
        fps: e.fps,
        frameMs: e.frameMs,
        drawCalls: e.drawCalls,
        activeMeshes: e.activeMeshes,
        totalVertices: e.totalVertices,
      })),
      errors: summary.errors,
    };

    const outPath = path.join(outDir, 'perf-journey.json');
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = summary.pass && perfEvents.length >= 3 ? 0 : 1;
  } finally {
    preview.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});