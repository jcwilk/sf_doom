import { VIEW_W, VIEW_H, FRAME_H } from './engine/constants.ts';
import { applyFrameSize } from './layout/frameLayout.ts';
import { buildTextures } from './engine/textures.ts';
import { SectorRenderer, buildPhoneTexture } from './engine/renderer.ts';
import type { SpriteDraw } from './engine/renderer.ts';
import { buildZombieTexture } from './game/zombieTexture.ts';
import {
  updateGame,
  currentMap,
  skyForTime,
  MOUSE_SENS,
  setHarnessClock,
} from './game/gameState.ts';
import { drawHud, setupHudCanvas } from './hud/drawHud.ts';
import { bootHarnessState, installSfDoomHarness, startMissionEvents } from './debug/sfdoomHarness.ts';
import type { GameRuntime } from './game/runtime.ts';

const params = new URLSearchParams(location.search);
const fastTime = params.has('fasttime') || params.has('fastTime');
const seedParam = params.get('seed');
const bootSeed = seedParam ? Number(seedParam) : 42;

const gameCanvas = document.getElementById('game') as HTMLCanvasElement;
const hudCanvas = document.getElementById('hud') as HTMLCanvasElement;
const frame = document.getElementById('game-frame') as HTMLDivElement;
const hint = document.getElementById('click-lock-hint') as HTMLDivElement;

gameCanvas.width = VIEW_W;
gameCanvas.height = VIEW_H;
setupHudCanvas(hudCanvas);

const gctx = gameCanvas.getContext('2d', { alpha: false })!;
const hctx = hudCanvas.getContext('2d')!;
gctx.imageSmoothingEnabled = false;
hctx.imageSmoothingEnabled = false;

const renderer = new SectorRenderer(gctx);
const textures = buildTextures();
const zombieTexIndex = textures.length;
textures.push(buildZombieTexture());
const phoneTexIndex = textures.length;
textures.push(buildPhoneTexture());

const rt: GameRuntime = bootHarnessState(bootSeed, fastTime);
startMissionEvents();

let pointerLocked = false;
let lastT = performance.now();

function resize() {
  applyFrameSize(frame, hudCanvas, window.innerWidth, window.innerHeight);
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
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        touchMoveF = clamp(dy / -60, -1, 1);
        touchTurn = clamp(dx / 80, -1, 1);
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

function buildSprites(): SpriteDraw[] {
  const state = rt.state;
  const sprites: SpriteDraw[] = [];
  for (const t of state.things) {
    if (t.kind === 'ticket') sprites.push({ x: t.x, y: t.y, tex: 5, scale: 0.35 });
    if (t.kind === 'sign') sprites.push({ x: t.x, y: t.y, tex: 6, scale: 0.9 });
    if (t.kind === 'photo') sprites.push({ x: t.x, y: t.y, tex: 2, scale: t.id === 'mural' ? 1.4 : 0.8 });
    if (t.kind === 'board') sprites.push({ x: t.x, y: t.y, tex: 7, scale: 0.6 });
  }
  if (state.mapId === '16th-plaza') {
    for (const z of state.zombies) {
      sprites.push({ x: z.x, y: z.y, tex: zombieTexIndex, scale: 1.1, tint: [200, 80, 220] });
    }
  }
  return sprites;
}

function paintFrame() {
  const state = rt.state;
  const map = currentMap(state);
  const sky = skyForTime(state.timeOfDay);
  const floorTint: [number, number, number] = [
    55 + sky.horizon[0] * 0.15,
    50 + sky.horizon[1] * 0.12,
    45 + sky.horizon[2] * 0.1,
  ];
  const phoneTex = textures[phoneTexIndex];

  if (!state.transitMapOpen) {
    renderer.renderFrame({
      px: state.px,
      py: state.py,
      angle: state.angle,
      walls: map.walls,
      sectors: map.sectors,
      textures,
      sprites: buildSprites(),
      sky,
      floorTint,
      phoneRaised: state.phoneRaised,
      phoneTex,
      trainWindowStripe: state.mapId === 'bart-car' ? state.trainProgress * 40 : undefined,
      interiorCeiling: state.mapId === 'bart-car',
    });
    hctx.clearRect(0, 0, VIEW_W, FRAME_H);
    hctx.drawImage(gameCanvas, 0, 0);
    drawHud(hctx, state);
  } else {
    hctx.clearRect(0, 0, VIEW_W, FRAME_H);
    drawHud(hctx, state);
  }
}

function frameLoop(now: number) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  setHarnessClock(0);
  syncInput();

  const pulseInteract = rt.input.interact;
  const pulsePhoto = rt.input.photo;
  const pulseMap = rt.input.mapToggle;

  updateGame(rt, dt);

  if (pulseInteract && !rt.input.interact) rt.input.interact = false;
  if (pulsePhoto && !rt.input.photo) rt.input.photo = false;
  if (pulseMap && !rt.input.mapToggle) rt.input.mapToggle = false;

  paintFrame();
  requestAnimationFrame(frameLoop);
}

requestAnimationFrame(frameLoop);

declare global {
  interface Window {
    __sfdoom: import('./debug/sfdoomHarness.ts').SfDoomApi;
  }
}

window.__sfdoom = installSfDoomHarness(rt, paintFrame, {
  hudCanvas,
  frame,
  dismissStart: dismissStartOverlay,
});

export {};