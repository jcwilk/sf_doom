import type { GameState } from '../game/gameState.ts';
import {
  createInitialState,
  resetGame,
  teleport,
  reset16thZombies,
  updateGame,
  setHarnessClock,
  type Phase,
} from '../game/gameState.ts';
import { clearEvents, emit, getEvents, type GameEventName } from '../game/events.ts';
import { setSeed, getSeed } from '../game/rng.ts';
import type { GameRuntime } from '../game/runtime.ts';
import { ALL_MAPS } from '../maps/maps.ts';
import { VIEW_W, VIEW_H, STATUS_H, FRAME_H } from '../engine/constants.ts';
import {
  activePhoneRect,
  messageBarRect,
  MESSAGE_BAR_W,
  rectsIntersect,
  type Rect,
} from '../layout/viewOverlays.ts';
import { layoutMessageLines, hudMessageFont } from '../layout/messageLayout.ts';

export interface SfDoomPublicState {
  mapId: string;
  px: number;
  py: number;
  angle: number;
  missionDone: boolean;
  trainArrived: boolean;
  trainProgress: number;
  transitMapOpen: boolean;
  timeOfDay: number;
  collect: GameState['collect'];
  phase: Phase;
}

export interface LayoutMetrics {
  viewportW: number;
  viewportH: number;
  frameW: number;
  frameH: number;
  hudW: number;
  hudH: number;
  scale: number;
  fillRatio: number;
  overflowsViewport: boolean;
  gameHidden: boolean;
  startHidden: boolean;
  statusBarSample: [number, number, number, number];
}

export interface SfDoomApi {
  ready: boolean;
  seed: number;
  setSeed: (n: number) => void;
  getEvents: () => GameEventName[];
  clearEvents: () => void;
  getState: () => SfDoomPublicState;
  reset: (seed?: number) => void;
  dismissStart: () => void;
  teleport: (mapId: keyof typeof ALL_MAPS, x: number, y: number, angle?: number) => void;
  setTimeScale: (scale: number) => void;
  setTimeOfDay: (t: number) => void;
  setTrainRideSeconds: (sec: number) => void;
  tick: (dtSeconds: number) => void;
  advanceHarnessClock: (sec: number) => void;
  action: (name: 'interact' | 'photo' | 'toggleMap') => void;
  setInput: (partial: Partial<GameRuntime['input']>) => void;
  setAngle: (rad: number) => void;
  setMessage: (text: string, seconds?: number) => void;
  waitForEvent: (event: GameEventName, timeoutMs?: number) => Promise<boolean>;
  getLayoutMetrics: () => LayoutMetrics;
  getOverlayLayout: () => { message: Rect; phone: Rect; intersects: boolean };
  getMessageLayout: () => { fits: boolean; lines: string[]; message: string };
  sampleHudPixel: (x: number, y: number) => [number, number, number, number];
}

export function installSfDoomHarness(
  rt: GameRuntime,
  onTick?: () => void,
  dom?: {
    hudCanvas: HTMLCanvasElement;
    frame: HTMLElement;
    dismissStart: () => void;
  },
): SfDoomApi {
  let clock = 1000;

  const api: SfDoomApi = {
    ready: true,
    get seed() {
      return getSeed();
    },
    setSeed(n: number) {
      setSeed(n);
    },
    getEvents,
    clearEvents,
    getState() {
      const s = rt.state;
      return {
        mapId: s.mapId,
        px: s.px,
        py: s.py,
        angle: s.angle,
        missionDone: s.missionDone,
        trainArrived: s.trainArrived,
        trainProgress: s.trainProgress,
        transitMapOpen: s.transitMapOpen,
        timeOfDay: s.timeOfDay,
        collect: { ...s.collect, photos: [...s.collect.photos], signs: [...s.collect.signs] },
        phase: s.phase,
      };
    },
    reset(seed = 42) {
      clearEvents();
      clock = 1000;
      setHarnessClock(clock);
      resetGame(rt, seed, rt.input.fastTime);
    },
    dismissStart() {
      dom?.dismissStart();
    },
    teleport(mapId, x, y, angle = 0) {
      teleport(rt.state, mapId, x, y, angle);
      if (mapId === '16th-plaza') reset16thZombies(rt.state);
    },
    setTimeScale(scale: number) {
      rt.timeScale = Math.max(0, scale);
    },
    setTimeOfDay(t: number) {
      rt.state.timeOfDay = ((t % 1) + 1) % 1;
      rt.lastTodBucket = Math.floor(rt.state.timeOfDay * 24);
    },
    setTrainRideSeconds(sec: number) {
      rt.trainRideSeconds = Math.max(0.5, sec);
    },
    tick(dtSeconds: number) {
      updateGame(rt, dtSeconds);
      onTick?.();
    },
    advanceHarnessClock(sec: number) {
      clock += sec;
      setHarnessClock(clock);
    },
    action(name) {
      const pulses = name === 'toggleMap' ? 1 : 4;
      for (let i = 0; i < pulses; i++) {
        if (name === 'interact') rt.input.interact = true;
        if (name === 'photo') rt.input.photo = true;
        if (name === 'toggleMap') rt.input.mapToggle = true;
        updateGame(rt, 1 / 60);
        onTick?.();
      }
    },
    setInput(partial) {
      Object.assign(rt.input, partial);
    },
    setAngle(rad: number) {
      rt.state.angle = rad;
    },
    setMessage(text: string, seconds = 4) {
      rt.state.message = text;
      rt.state.messageUntil = seconds;
      onTick?.();
    },
    waitForEvent(event, timeoutMs = 5000) {
      if (getEvents().includes(event)) return Promise.resolve(true);
      return new Promise((resolve) => {
        const start = performance.now();
        const id = window.setInterval(() => {
          if (getEvents().includes(event)) {
            window.clearInterval(id);
            resolve(true);
          } else if (performance.now() - start > timeoutMs) {
            window.clearInterval(id);
            resolve(false);
          }
        }, 16);
      });
    },
    getLayoutMetrics() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const frameRect = dom?.frame.getBoundingClientRect();
      const hudRect = dom?.hudCanvas.getBoundingClientRect();
      const gameEl = document.getElementById('game');
      const gameStyle = gameEl ? getComputedStyle(gameEl) : null;
      const hintEl = document.getElementById('click-lock-hint');
      const fw = frameRect?.width ?? 0;
      const fh = frameRect?.height ?? 0;
      const limiting = Math.min(vw, vh);
      const fillRatio = Math.max(fw, fh) / limiting;
      const overflows =
        !!frameRect &&
        (frameRect.right > vw + 1 ||
          frameRect.bottom > vh + 1 ||
          frameRect.left < -1 ||
          frameRect.top < -1);
      const sample: [number, number, number, number] = dom
        ? sampleCanvas(dom.hudCanvas, 24, VIEW_H + 26)
        : [0, 0, 0, 255];
      const scale = fw > 0 ? fw / VIEW_W : 1;
      return {
        viewportW: vw,
        viewportH: vh,
        frameW: fw,
        frameH: fh,
        hudW: hudRect?.width ?? 0,
        hudH: hudRect?.height ?? 0,
        scale,
        fillRatio,
        overflowsViewport: overflows,
        gameHidden: gameStyle ? gameStyle.opacity === '0' : false,
        startHidden: hintEl?.classList.contains('hidden') ?? false,
        statusBarSample: sample,
      };
    },
    sampleHudPixel(x, y) {
      if (!dom) return [0, 0, 0, 255];
      return sampleCanvas(dom.hudCanvas, x, y);
    },
    getOverlayLayout() {
      const message = messageBarRect();
      const phone = activePhoneRect(rt.state.phoneRaised);
      return { message, phone, intersects: rectsIntersect(message, phone) };
    },
    getMessageLayout() {
      const message = rt.state.message;
      if (!dom?.hudCanvas) {
        return { fits: true, lines: [], message };
      }
      const ctx = dom.hudCanvas.getContext('2d');
      if (!ctx) return { fits: true, lines: [], message };
      ctx.font = hudMessageFont();
      const laid = layoutMessageLines((t) => ctx.measureText(t).width, message, MESSAGE_BAR_W);
      return { fits: laid.fits, lines: laid.lines, message };
    },
  };

  return api;
}

function sampleCanvas(canvas: HTMLCanvasElement, x: number, y: number): LayoutMetrics['statusBarSample'] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [0, 0, 0, 0];
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const d = ctx.getImageData(ix, iy, 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

export function bootHarnessState(seed: number, fastTime: boolean): GameRuntime {
  const state = createInitialState(seed, fastTime);
  return {
    state,
    input: {
      moveF: 0,
      moveS: 0,
      turn: 0,
      interact: false,
      photo: false,
      mapToggle: false,
      fastTime,
    },
    timeScale: 1,
    trainRideSeconds: 7,
    lastTodBucket: Math.floor(state.timeOfDay * 24),
    zombieBumpCooldown: 0,
  };
}

export function startMissionEvents() {
  clearEvents();
  emit('mission.started');
}

export { VIEW_H, STATUS_H, FRAME_H };