import type { GameState } from './state.ts';

export interface GameInput {
  moveF: number;
  moveS: number;
  turn: number;
  interact: boolean;
  photo: boolean;
  mapToggle: boolean;
  fastTime: boolean;
}

export interface GameRuntime {
  state: GameState;
  input: GameInput;
  timeScale: number;
  trainRideSeconds: number;
  lastTodPeriod: number;
  zombieBumpCooldown: number;
  harnessClock: number;
}