#!/usr/bin/env npx tsx
import { spawn, type ChildProcess, execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'out', 'perf');
const FRAMES = 60;

type AreaSample = {
  area: string;
  x: number;
  z: number;
  yaw: number;
  layer: string;
};

const STOPS: AreaSample[] = [
  { area: 'plaza_16th', x: -11, z: 22, yaw: -Math.PI / 2, layer: 'street' },
  { area: 'stairs_16th', x: 10, z: 12, yaw: 0.5, layer: 'street' },
  { area: 'concourse_16th', x: -31, z: -28.5, yaw: 0, layer: 'street' },
  { area: 'platform_16th', x: 0, z: -16, yaw: Math.PI / 2, layer: 'mezz' },
  { area: 'train_car', x: 5.6, z: 10, yaw: Math.PI / 2 - 0.08, layer: 'train' },
];

interface Probe {
  frameMs: number;
  drawCalls: number;
  activeMeshes: number;
  renderWidth: number;
  renderHeight: number;
}

function avg(probes: Probe[]) {
  const n = probes.length || 1;
  return {
    frameMs: probes.reduce((s, p) => s + p.frameMs, 0) / n,
    drawCalls: probes.reduce((s, p) => s + p.drawCalls, 0) / n,
    activeMeshes: probes.reduce((s, p) => s + p.activeMeshes, 0) / n,
    renderWidth: probes[0]?.renderWidth ?? 0,
    renderHeight: probes[0]?.renderHeight ?? 0,
  };
}

async function startPreview(cwd: string, port: number): Promise<ChildProcess> {
  const proc = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', `--port=${port}`], {
    cwd,
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/sf_doom/`);
      if (res.ok) return proc;
    } catch {
      /* retry */
    }
  }
  proc.kill();
  throw new Error(`preview timeout on port ${port}`);
}

async function sampleBuild(cwd: string, port: number, label: string) {
  const preview = await startPreview(cwd, port);
  try {
    const browser = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://127.0.0.1:${port}/sf_doom/?seed=42&fasttime=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean((window as any).__sfdoom?.ready), { timeout: 90_000 });
    await page.evaluate(() => {
      (window as any).__sfdoom.setAutoLoop(false);
      document.getElementById('click-lock-hint')?.classList.add('hidden');
    });

    const areas = await page.evaluate(
      async ({ stops, frames }: { stops: AreaSample[]; frames: number }) => {
        const results: Array<{ area: string; frames: Probe[] }> = [];
        for (const stop of stops) {
          if (stop.area === 'train_car') {
            (window as any).__sfdoom.teleport('train_car');
          } else {
            (window as any).__sfdoom.teleport({ x: stop.x, z: stop.z, yaw: stop.yaw, layer: stop.layer });
          }
          const samples = (window as any).__sfdoom.sampleRenderFrames(frames) as Probe[];
          results.push({ area: stop.area, frames: samples });
        }
        return results;
      },
      { stops: STOPS, frames: FRAMES },
    );

    await browser.close();
    return {
      label,
      areas: areas.map((a) => ({ area: a.area, ...avg(a.frames) })),
    };
  } finally {
    preview.kill();
  }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sfdoom-main-'));
  execSync(`git archive origin/main | tar -xC "${tmp}"`, { cwd: root, stdio: 'inherit' });
  execSync('npm ci', { cwd: tmp, stdio: 'inherit' });
  execSync('npm run build', { cwd: tmp, stdio: 'inherit' });
  execSync('npm run build', { cwd: root, stdio: 'inherit' });

  const baseline = await sampleBuild(tmp, 4174, 'main');
  const after = await sampleBuild(root, 4173, 'perf');

  const report = { framesPerArea: FRAMES, viewport: '1280x720', baseline, after };
  const outPath = path.join(outDir, 'perf-compare.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  fs.rmSync(tmp, { recursive: true, force: true });
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
