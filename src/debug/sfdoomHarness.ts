import type { GameState } from '../game/gameState.ts';
import {
  createInitialState,
  resetGame,
  teleport,
  updateGame,
  setHarnessClock,
  type Phase,
} from '../game/gameState.ts';
import { clearEvents, emit, getEvents, type GameEventName } from '../game/events.ts';
import { setSeed, getSeed } from '../game/rng.ts';
import type { GameRuntime } from '../game/runtime.ts';
import { ALL_MAPS } from '../maps/maps.ts';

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

export interface SfDoomApi {
  ready: boolean;
  seed: number;
  setSeed: (n: number) => void;
  getEvents: () => GameEventName[];
  clearEvents: () => void;
  getState: () => SfDoomPublicState;
  reset: (seed?: number) => void;
  teleport: (mapId: keyof typeof ALL_MAPS, x: number, y: number, angle?: number) => void;
  setTimeScale: (scale: number) => void;
  setTimeOfDay: (t: number) => void;
  setTrainRideSeconds: (sec: number) => void;
  tick: (dtSeconds: number) => void;
  advanceHarnessClock: (sec: number) => void;
  action: (name: 'interact' | 'photo' | 'toggleMap') => void;
  setInput: (partial: Partial<GameRuntime['input']>) => void;
  waitForEvent: (event: GameEventName, timeoutMs?: number) => Promise<boolean>;
}

export function installSfDoomHarness(rt: GameRuntime, onTick?: () => void): SfDoomApi {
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
    teleport(mapId, x, y, angle = 0) {
      teleport(rt.state, mapId, x, y, angle);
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
      if (name === 'interact') rt.input.interact = true;
      if (name === 'photo') rt.input.photo = true;
      if (name === 'toggleMap') rt.input.mapToggle = true;
      updateGame(rt, 1 / 60);
      onTick?.();
    },
    setInput(partial) {
      Object.assign(rt.input, partial);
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
  };

  return api;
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