import type { GameState } from './state.ts';

export interface GameInput {
  moveF: number;
  moveS: number;
  turn: number;
  /** Either Shift key held — applies RUN_SPEED_MULT to WASD movement only. */
  run: boolean;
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