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
import { emit } from './game/events.ts';

let gamePalette = buildPalette256();

const params = new URLSearchParams(location.search);
const fastTime = params.has('fasttime') || params.has('fastTime');
const bootSeed = params.get('seed') ? Number(params.get('seed')) : 42;
const bootArea = params.get('area');
const bootTime = params.get('time');
const bootScenario = params.get('scenario');
const debugFlags = parseDebugFlags(params.get('debug'));

const gameCanvas = document.getElementById('game') as HTMLCanvasElement;
const hudCanvas = document.getElementById('hud') as HTMLCanvasElement;
const frame = document.getElementById('game-frame') as HTMLDivElement;
const hint = document.getElementById('click-lock-hint') as HTMLDivElement;
const gfxError = document.getElementById('gfx-error') as HTMLDivElement;
const gfxErrorDetail = document.getElementById('gfx-error-detail') as HTMLElement;

gameCanvas.width = VIEW_W;
gameCanvas.height = VIEW_H;
setupHudCanvas(hudCanvas);
loadHudSprites();

function showGraphicsError(message: string) {
  gfxErrorDetail.textContent = message;
  gfxError.classList.remove('hidden');
  hint.classList.add('hidden');
}

let gs: ReturnType<typeof createGameScene>;
try {
  gs = createGameScene(gameCanvas);
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  showGraphicsError(msg);
  throw err;
}

const hud2d = hudCanvas.getContext('2d', { alpha: false });
if (!hud2d) {
  showGraphicsError('2D canvas unavailable');
  throw new Error('2D canvas unavailable');
}
const hctx: CanvasRenderingContext2D = hud2d;
hctx.imageSmoothingEnabled = false;

const host = new SimHost({ seed: bootSeed, fastTime });
if (bootArea) host.teleportAreaOrPos(bootArea as AreaName);
if (bootTime) host.setTimeOfDay(Number(bootTime));
gs.syncFromState(host.rt.state);

let blitWorldAfterRender = false;
let blackFrameChecksLeft = 90;
let blackFrameWarned = false;

function blitWorldToHud() {
  if (!host.rt.state.transitMapOpen) {
    hctx.drawImage(gameCanvas, 0, 0, VIEW_W, VIEW_H);
  }
}

// scene.render() does not fire engine.onEndFrameObservable; blit in the same GL frame as Babylon presents.
gs.scene.onAfterRenderObservable.add(() => {
  if (!blitWorldAfterRender) return;
  blitWorldAfterRender = false;
  blitWorldToHud();
});

gameCanvas.addEventListener(
  'webglcontextlost',
  (e) => {
    e.preventDefault();
    showGraphicsError('WebGL context lost — attempting recovery…');
    emit({
      type: 'warning',
      code: 'webgl_context_lost',
      message: 'WebGL context lost',
      tick: host.clock.tick,
      ts: Date.now(),
    });
  },
  false,
);
gameCanvas.addEventListener(
  'webglcontextrestored',
  () => {
    gfxError.classList.add('hidden');
    resize();
    emit({ type: 'hud_message', text: 'Graphics restored', tick: host.clock.tick, ts: Date.now() });
  },
  false,
);

let pointerLocked = false;
let lastT = performance.now();
let simAccumulator = 0;
let fpsSmoothed = 60;

function resize() {
  applyFrameSize(frame, hudCanvas, window.innerWidth, window.innerHeight);
  const clientW = Math.max(1, gameCanvas.clientWidth);
  const clientH = Math.max(1, gameCanvas.clientHeight);
  // CSS scales the canvas up; render at DR-style internal resolution via hardware scaling.
  const scale = Math.max(clientW / VIEW_W, clientH / VIEW_H);
  gs.engine.setHardwareScalingLevel(scale);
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
  if (e.key === 'Shift') keys.add('shift');
  if (e.key === 'ArrowLeft') keys.add('arrowleft');
  if (e.key === 'ArrowRight') keys.add('arrowright');
  if (e.key.toLowerCase() === 'e') host.rt.input.interact = true;
  if (e.key.toLowerCase() === 'f') host.rt.input.photo = true;
  if (e.key.toLowerCase() === 'm') host.rt.input.mapToggle = true;
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === 'Shift') keys.delete('shift');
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
  host.rt.input.run = keys.has('shift');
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

function checkDisplayedFrameNotBlack() {
  if (blackFrameWarned || blackFrameChecksLeft <= 0 || host.rt.state.transitMapOpen) return;
  blackFrameChecksLeft--;
  if (blackFrameChecksLeft > 0) return;
  const d = hctx.getImageData(VIEW_W >> 1, VIEW_H >> 1, 8, 8).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i]! + d[i + 1]! + d[i + 2]!;
  if (sum < 48) {
    blackFrameWarned = true;
    const msg = 'Displayed frame stayed black after load (WebGL→HUD blit may have failed)';
    emit({
      type: 'warning',
      code: 'display_black_frame',
      message: msg,
      tick: host.clock.tick,
      ts: Date.now(),
    });
    showGraphicsError(msg);
  }
}

export function renderAndPaint() {
  gs.drawCounter.resetFrame();
  gs.syncFromState(host.rt.state);
  blitWorldAfterRender = true;
  gs.scene.render();
  paintFrame();
}

function paintFrame() {
  const state = host.rt.state;
  if (state.transitMapOpen) {
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(hctx, state);
  drawDebugOverlays(hctx, state, {
    ...debugFlags,
    simTick: host.clock.tick,
    fpsValue: fpsSmoothed,
  });
  checkDisplayedFrameNotBlack();
}

let autoLoop = true;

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