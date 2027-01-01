#!/usr/bin/env npx tsx
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { getLevelById, type LevelId } from '../levels/registry.ts';
import { allLines } from '../src/level/types.ts';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const levelId = (process.argv[2] ?? 'mission16') as LevelId;
const pathArg = process.argv.find((a) => a.startsWith('--path='))?.replace('--path=', '');

if (levelId !== 'mission16' && levelId !== 'testbox') {
  console.error('Unknown level; use mission16 or testbox');
  process.exit(1);
}

const level = getLevelById(levelId);
const verts = level.map.vertices;

let minX = Infinity;
let maxX = -Infinity;
let minZ = Infinity;
let maxZ = -Infinity;
for (const v of verts) {
  minX = Math.min(minX, v.x);
  maxX = Math.max(maxX, v.x);
  minZ = Math.min(minZ, v.z);
  maxZ = Math.max(maxZ, v.z);
}
const pad = 4;
minX -= pad;
maxX += pad;
minZ -= pad;
maxZ += pad;

const W = 1200;
const H = 1200;
const sx = (x: number) => ((x - minX) / (maxX - minX)) * W;
const sy = (z: number) => H - ((z - minZ) / (maxZ - minZ)) * H;

function floorColor(floor: number): string {
  if (floor >= -0.1) return `hsl(120,35%,${50 + Math.min(20, floor * 3)}%)`;
  if (floor > -9) return `hsl(28,55%,${40 + (floor + 8) * 2}%)`;
  return `hsl(220,40%,${35 + (floor + 14) * 3}%)`;
}

let playerPath: { x: number; z: number }[] = [];
if (pathArg) {
  const evPath = pathArg.endsWith('events.jsonl')
    ? pathArg
    : path.join(root, 'out', 'scenarios', pathArg, 'events.jsonl');
  if (fs.existsSync(evPath)) {
    const lines = fs.readFileSync(evPath, 'utf8').trim().split('\n');
    for (const line of lines) {
      try {
        const ev = JSON.parse(line) as { type?: string; px?: number; pz?: number };
        if (ev.type === 'position' && typeof ev.px === 'number') {
          playerPath.push({ x: ev.px, z: ev.pz! });
        }
      } catch {
        /* skip */
      }
    }
  }
}

const parts: string[] = [];
parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
parts.push(`<rect width="100%" height="100%" fill="#1a1a1a"/>`);

for (let si = 0; si < level.map.sectors.length; si++) {
  const s = level.map.sectors[si]!;
  const pts = s.vertexIndices.map((vi) => `${sx(verts[vi]!.x)},${sy(verts[vi]!.z)}`).join(' ');
  parts.push(`<polygon points="${pts}" fill="${floorColor(s.floor)}" stroke="#222" stroke-width="0.5" opacity="0.92"/>`);
  const cx = s.vertexIndices.reduce((a, vi) => a + verts[vi]!.x, 0) / s.vertexIndices.length;
  const cz = s.vertexIndices.reduce((a, vi) => a + verts[vi]!.z, 0) / s.vertexIndices.length;
  parts.push(`<text x="${sx(cx)}" y="${sy(cz)}" fill="#000" font-size="7" opacity="0.35">${s.id}</text>`);
}

for (const l of allLines(level)) {
  const color = l.blocking ? (l.back ? '#f80' : '#fff') : '#0f0';
  parts.push(
    `<line x1="${sx(l.x1)}" y1="${sy(l.z1)}" x2="${sx(l.x2)}" y2="${sy(l.z2)}" stroke="${color}" stroke-width="${l.blocking ? 1.4 : 0.8}"/>`,
  );
}

for (const t of level.map.things) {
  const col =
    t.kind === 'waypoint'
      ? '#0af'
      : t.kind === 'zombie'
        ? '#f0f'
        : t.kind === 'player_start'
          ? '#ff0'
          : t.kind.includes('collectible')
            ? '#fa0'
            : '#ccc';
  parts.push(`<circle cx="${sx(t.x)}" cy="${sy(t.z)}" r="4" fill="${col}"/>`);
  parts.push(`<text x="${sx(t.x) + 5}" y="${sy(t.z) - 5}" fill="${col}" font-size="9">${t.id}</text>`);
}

if (playerPath.length > 1) {
  const d = playerPath.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x)} ${sy(p.z)}`).join(' ');
  parts.push(`<path d="${d}" fill="none" stroke="#ff3" stroke-width="2" opacity="0.8"/>`);
}

parts.push('</svg>');

const outDir = path.join(root, 'docs', 'map');
fs.mkdirSync(outDir, { recursive: true });
const svgPath = path.join(outDir, `${levelId}.svg`);
fs.writeFileSync(svgPath, parts.join('\n'));

async function rasterizePng() {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(parts.join('\n'), { waitUntil: 'load' });
  const pngPath = path.join(outDir, `${levelId}.png`);
  await page.screenshot({ path: pngPath, omitBackground: false });
  await browser.close();
  console.log('Wrote', pngPath);
}

await rasterizePng();
console.log('Wrote', svgPath);