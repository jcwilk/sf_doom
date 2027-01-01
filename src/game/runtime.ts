import type { GameState } from './gameState.ts';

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
  lastTodBucket: number;
  zombieBumpCooldown: number;
}

export function createRuntime(state: GameState, fastTime: boolean): GameRuntime {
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