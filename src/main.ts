import { VIEW_W, VIEW_H, MOUSE_SENS } from './config.ts';
import { applyFrameSize } from './layout/frameLayout.ts';
import { createGameScene } from './babylon/scene.ts';
import { updateGame } from './game/update.ts';
import { drawHud, setupHudCanvas } from './hud/drawHud.ts';
import {
  bootHarnessState,
  installSfDoomHarness,
  startMissionEvents,
} from './debug/sfdoomHarness.ts';
import type { GameRuntime } from './game/runtime.ts';
import { buildPalette256, quantizeWebGLFrame } from './render/palette.ts';

const gamePalette = buildPalette256();
let quantizedView: HTMLCanvasElement | null = null;

const params = new URLSearchParams(location.search);
const fastTime = params.has('fasttime') || params.has('fastTime');
const bootSeed = params.get('seed') ? Number(params.get('seed')) : 42;

const gameCanvas = document.getElementById('game') as HTMLCanvasElement;
const hudCanvas = document.getElementById('hud') as HTMLCanvasElement;
const frame = document.getElementById('game-frame') as HTMLDivElement;
const hint = document.getElementById('click-lock-hint') as HTMLDivElement;

gameCanvas.width = VIEW_W;
gameCanvas.height = VIEW_H;
setupHudCanvas(hudCanvas);

const gs = createGameScene(gameCanvas);
const hctx = hudCanvas.getContext('2d', { alpha: false })!;
hctx.imageSmoothingEnabled = false;

const rt: GameRuntime = bootHarnessState(bootSeed, fastTime);
gs.syncFromState(rt.state);
startMissionEvents();

let pointerLocked = false;
let lastT = performance.now();

function resize() {
  applyFrameSize(frame, hudCanvas, window.innerWidth, window.innerHeight);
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
  if (e.key.toLowerCase() === 'e') rt.input.interact = true;
  if (e.key.toLowerCase() === 'f') rt.input.photo = true;
  if (e.key.toLowerCase() === 'm') rt.input.mapToggle = true;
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
  rt.input.moveF = clamp(keyMoveF + touchMoveF, -1, 1);
  rt.input.moveS = clamp(keyMoveS, -1, 1);
  rt.input.turn = clamp(keyTurn + touchTurn, -1, 1);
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
  rt.state.angle -= e.movementX * MOUSE_SENS;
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
  quantizedView = quantizeWebGLFrame(gameCanvas, gamePalette, true);
  paintFrame();
}

function paintFrame() {
  const state = rt.state;
  if (!state.transitMapOpen && quantizedView) {
    hctx.drawImage(quantizedView, 0, 0, VIEW_W, VIEW_H);
  } else {
    hctx.fillStyle = '#000';
    hctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(hctx, state);
}

function frameLoop(now: number) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  rt.harnessClock += dt * 1000;
  syncInput();

  const wasInteract = rt.input.interact;
  const wasPhoto = rt.input.photo;
  const wasMap = rt.input.mapToggle;

  updateGame(rt, dt, gs.pushPlayer);
  gs.syncFromState(rt.state);

  if (wasInteract && !rt.input.interact) rt.input.interact = false;
  if (wasPhoto && !rt.input.photo) rt.input.photo = false;
  if (wasMap && !rt.input.mapToggle) rt.input.mapToggle = false;

  renderAndPaint();
  requestAnimationFrame(frameLoop);
}

requestAnimationFrame(frameLoop);

declare global {
  interface Window {
    __sfdoom: import('./debug/sfdoomHarness.ts').SfDoomApi;
  }
}

window.__sfdoom = installSfDoomHarness(rt, gs, renderAndPaint, {
  hudCanvas,
  frame,
  dismissStart: dismissStartOverlay,
});

export {};