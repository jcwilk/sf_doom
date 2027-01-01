import { VIEW_W, VIEW_H, MOUSE_SENS } from './config.ts';
import { applyFrameSize } from './layout/frameLayout.ts';
import { createGameScene } from './babylon/scene.ts';
import { drawHud, loadHudSprites, setupHudCanvas } from './hud/drawHud.ts';
import { installSfDoomHarness } from './debug/sfdoomHarness.ts';
import { buildPalette256, loadPlayPalIntoPalette } from './render/palette.ts';
import { SimHost } from './sim/host.ts';
import { SIM_DT } from './sim/constants.ts';
import { drawDebugOverlays, parseDebugFlags } from './debug/overlays.ts';
import type { AreaName } from './events/catalog.ts';
import { emit } from './events/bus.ts';
import { setEventContext } from './events/context.ts';

let gamePalette = buildPalette256();
let quantizedView: HTMLCanvasElement | null = null;

const params = new URLSearchParams(location.search);
const fastTime = params.has('fasttime') || params.has('fastTime');
const bootSeed = params.get('seed') ? Number(params.get('seed')) : 42;
const bootArea = params.get('area');
const bootTime = params.get('time');
const bootScenario = params.get('scenario');
const perfMode = params.has('perf') || bootScenario === 'perf_journey';
const debugFlags = parseDebugFlags(params.get('debug'));
if (perfMode) {
  debugFlags.fps = true;
}

const gameCanvas = document.getElementById('game') as HTMLCanvasElement;
const hudCanvas = document.getElementById('hud') as HTMLCanvasElement;
const frame = document.getElementById('game-frame') as HTMLDivElement;
const hint = document.getElementById('click-lock-hint') as HTMLDivElement;

gameCanvas.width = VIEW_W;
gameCanvas.height = VIEW_H;
setupHudCanvas(hudCanvas);
loadHudSprites();

const gs = createGameScene(gameCanvas);
const hctx = hudCanvas.getContext('2d', { alpha: false })!;
hctx.imageSmoothingEnabled = false;

const host = new SimHost({ seed: bootSeed, fastTime });
if (bootArea) host.teleportAreaOrPos(bootArea as AreaName);
if (bootTime) host.setTimeOfDay(Number(bootTime));
gs.syncFromState(host.rt.state);

let pointerLocked = false;
let lastT = performance.now();
let simAccumulator = 0;
let fpsSmoothed = 60;

function resize() {
  applyFrameSize(frame, hudCanvas, window.innerWidth, window.innerHeight);
  // Always render at VIEW_W×VIEW_H texels (DR-style internal res); CSS upscales with nearest HUD paint.
  gameCanvas.width = VIEW_W;
  gameCanvas.height = VIEW_H;
  gs.engine.setHardwareScalingLevel(1);
  gs.engine.resize();
}

export function dismissStartOverlay() {
  hint.classList.add('hidden');
}

window.addEventListener('resize', resize);
resize();

const keys = new Set<string>();

window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === 'ArrowLeft') keys.add('arrowleft');
  if (e.key === 'ArrowRight') keys.add('arrowright');
  if (e.key.toLowerCase() === 'e') host.rt.input.interact = true;
  if (e.key.toLowerCase() === 'f') host.rt.input.photo = true;
  if (e.key.toLowerCase() === 'm') host.rt.input.mapToggle = true;
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === 'ArrowLeft') keys.delete('arrowleft');
  if (e.key === 'ArrowRight') keys.delete('arrowright');
});

let touchMoveF = 0;
let touchTurn = 0;

function syncInput() {
  const keyMoveF = (keys.has('w') ? 1 : 0) + (keys.has('s') ? -1 : 0);
  const keyMoveS = (keys.has('d') ? 1 : 0) + (keys.has('a') ? -1 : 0);
  const keyTurn = (keys.has('arrowright') ? 1 : 0) + (keys.has('arrowleft') ? -1 : 0);
  host.rt.input.moveF = clamp(keyMoveF + touchMoveF, -1, 1);
  host.rt.input.moveS = clamp(keyMoveS, -1, 1);
  host.rt.input.turn = clamp(keyTurn + touchTurn, -1, 1);
}

const inputSurface = hudCanvas;

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === inputSurface;
  hint.classList.toggle('hidden', pointerLocked);
});

hint.addEventListener('click', () => {
  inputSurface.requestPointerLock();
});

inputSurface.addEventListener('mousemove', (e) => {
  if (!pointerLocked) return;
  host.rt.state.angle -= e.movementX * MOUSE_SENS;
});

let touchId: number | null = null;
let touchStart = { x: 0, y: 0 };
inputSurface.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length === 1) {
      touchId = e.touches[0].identifier;
      touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      e.preventDefault();
    }
  },
  { passive: false },
);
inputSurface.addEventListener(
  'touchmove',
  (e) => {
    for (const t of e.touches) {
      if (t.identifier === touchId) {
        touchMoveF = clamp((t.clientY - touchStart.y) / -60, -1, 1);
        touchTurn = clamp((t.clientX - touchStart.x) / 80, -1, 1);
        e.preventDefault();
      }
    }
  },
  { passive: false },
);
inputSurface.addEventListener('touchend', () => {
  touchId = null;
  touchMoveF = 0;
  touchTurn = 0;
});

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

export function renderAndPaint() {
  gs.scene.render();
  quantizedView = gameCanvas;
  paintFrame();
  if (perfMode) {
    const area = host.getState().area;
    if (area && area !== lastPerfArea) {
      emitPerfArea(area);
      lastPerfArea = area;
    }
  }
}

function paintFrame() {
  const state = host.rt.state;
  if (!state.transitMapOpen && quantizedView) {
    hctx.drawImage(quantizedView, 0, 0, VIEW_W, VIEW_H);
  } else {
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(hctx, state);
  const pf = perfMode || debugFlags.fps ? gs.readFramePerf() : null;
  drawDebugOverlays(hctx, state, {
    ...debugFlags,
    simTick: host.clock.tick,
    fpsValue: fpsSmoothed,
    ...(pf
      ? {
          perfFrameMs: pf.frameMs,
          perfDrawCalls: pf.drawCalls,
          perfActiveMeshes: pf.activeMeshes,
          perfVertices: pf.totalVertices,
        }
      : {}),
  });
}

let autoLoop = true;
let lastPerfArea: AreaName | null = null;
const perfAreasSeen = new Set<AreaName>();

function emitPerfArea(area: AreaName) {
  const pf = gs.readFramePerf();
  const merge = gs.meshMergeStats;
  setEventContext(host.clock.tick, host.clock.time);
  emit({
    type: 'perf_area',
    tick: host.clock.tick,
    ts: host.clock.time,
    area,
    fps: Number(pf.fps.toFixed(1)),
    frameMs: Number(pf.frameMs.toFixed(2)),
    drawCalls: pf.drawCalls,
    activeMeshes: pf.activeMeshes,
    totalVertices: pf.totalVertices,
    mergedMeshes: merge.meshesAfter,
    sourceMeshes: merge.meshesBefore,
  });
  perfAreasSeen.add(area);
}

function frameLoop(now: number) {
  const wallDt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  fpsSmoothed = fpsSmoothed * 0.9 + (1 / wallDt) * 0.1;
  if (autoLoop) {
    syncInput();

    simAccumulator += wallDt;
    while (simAccumulator >= SIM_DT) {
      host.tickOnce();
      simAccumulator -= SIM_DT;
    }
    gs.syncFromState(host.rt.state);

    renderAndPaint();
  }
  requestAnimationFrame(frameLoop);
}

void loadPlayPalIntoPalette().then(() => {
  gamePalette = buildPalette256();
  gs.applyPlayPal(gamePalette);
});
requestAnimationFrame(frameLoop);

declare global {
  interface Window {
    __sfdoom: import('./debug/sfdoomHarness.ts').SfDoomApi;
    __sfdoomEvents?: import('./events/catalog.ts').SimEvent[];
  }
}

const api = installSfDoomHarness(host, gs, renderAndPaint, {
  hudCanvas,
  frame,
  dismissStart: dismissStartOverlay,
  setAutoLoop: (enabled: boolean) => {
    autoLoop = enabled;
  },
});
window.__sfdoom = api;

if (bootScenario) {
  queueMicrotask(() => {
    const result = api.load(bootScenario);
    if (!result.pass) console.warn('[sfdoom] scenario failed', result);
  });
}

export {};