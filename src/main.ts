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
import type { GameScene } from './babylon/scene.ts';
import type { SfDoomApi } from './debug/sfdoomHarness.ts';

let gamePalette = buildPalette256();
let quantizedView: HTMLCanvasElement | null = null;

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
const gfxErrorTitle = document.getElementById('gfx-error-title') as HTMLElement;
const gfxErrorHint = document.getElementById('gfx-error-hint') as HTMLElement;
const gfxErrorDetail = document.getElementById('gfx-error-detail') as HTMLElement;

gameCanvas.width = VIEW_W;
gameCanvas.height = VIEW_H;
setupHudCanvas(hudCanvas);
loadHudSprites();

const GFX_ERROR_COPY = {
  init: {
    title: "Your browser couldn't start WebGL graphics.",
    hint: 'Try restarting the browser, enabling hardware acceleration, or checking chrome://gpu (Chromium) or your browser\'s graphics status page.',
  },
  context_lost: {
    title: 'WebGL graphics were lost.',
    hint: 'Recovery is in progress. If play does not resume, click to play again or restart the browser and check chrome://gpu.',
  },
} as const;

function layoutFrame() {
  applyFrameSize(frame, hudCanvas, window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', layoutFrame);
layoutFrame();

function showGraphicsError(kind: keyof typeof GFX_ERROR_COPY, detail: string) {
  layoutFrame();
  gfxErrorTitle.textContent = GFX_ERROR_COPY[kind].title;
  gfxErrorHint.textContent = GFX_ERROR_COPY[kind].hint;
  gfxErrorDetail.textContent = detail;
  gfxError.classList.remove('hidden');
  hint.classList.add('hidden');
}

function hideGraphicsError() {
  gfxError.classList.add('hidden');
}

function startGame(gs: GameScene) {
  const hud2d = hudCanvas.getContext('2d', { alpha: false });
  if (!hud2d) {
    showGraphicsError('init', '2D canvas unavailable');
    window.__sfdoom = { ready: false } as SfDoomApi;
    return;
  }
  const hctx: CanvasRenderingContext2D = hud2d;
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
    layoutFrame();
    const clientW = Math.max(1, gameCanvas.clientWidth);
    const clientH = Math.max(1, gameCanvas.clientHeight);
    const scale = Math.max(clientW / VIEW_W, clientH / VIEW_H);
    gs.engine.setHardwareScalingLevel(scale);
    gs.engine.resize();
  }

  function dismissStartOverlay() {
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

  gameCanvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      showGraphicsError('context_lost', 'WebGL context lost — attempting recovery…');
    },
    false,
  );
  gameCanvas.addEventListener(
    'webglcontextrestored',
    () => {
      hideGraphicsError();
      if (!pointerLocked) hint.classList.remove('hidden');
      resize();
    },
    false,
  );

  function renderAndPaint() {
    gs.drawCounter.resetFrame();
    gs.syncFromState(host.rt.state);
    gs.scene.render();
    quantizedView = gameCanvas;
    paintFrame();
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
    drawDebugOverlays(hctx, state, {
      ...debugFlags,
      simTick: host.clock.tick,
      fpsValue: fpsSmoothed,
    });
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
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

try {
  startGame(createGameScene(gameCanvas));
} catch (err) {
  const detail = err instanceof Error ? err.message : String(err);
  console.error('[sfdoom] graphics init failed:', detail);
  showGraphicsError('init', detail);
  window.__sfdoom = { ready: false } as SfDoomApi;
}

declare global {
  interface Window {
    __sfdoom: SfDoomApi;
    __sfdoomEvents?: import('./events/catalog.ts').SimEvent[];
  }
}

export {};