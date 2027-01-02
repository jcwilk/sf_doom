import type { AreaName, SimEventType } from '../src/events/catalog.ts';
import type { LevelLayer } from '../src/level/layers.ts';

export interface ScenarioFinalExpect {
  layer?: LevelLayer;
  minPy?: number;
  maxPy?: number;
  minPx?: number;
  maxPx?: number;
  minPz?: number;
  maxPz?: number;
}

export type ScenarioCommand =
  | { cmd: 'setSeed'; seed: number }
  | { cmd: 'teleport'; area?: AreaName; x?: number; z?: number; yaw?: number; layer?: LevelLayer }
  | { cmd: 'input'; moveF?: number; moveS?: number; turn?: number; run?: boolean; ticks: number }
  | { cmd: 'assertRunSpeed'; ticks: number }
  | { cmd: 'walkTo'; waypoint: string; maxTicks?: number }
  | { cmd: 'action'; name: 'interact' | 'photo' | 'toggleMap' }
  | { cmd: 'tick'; n: number }
  | { cmd: 'setTimeOfDay'; t: number }
  | { cmd: 'setTrainRideSeconds'; sec: number }
  | { cmd: 'setTimeScale'; scale: number }
  | { cmd: 'setYaw'; yaw: number }
  | { cmd: 'waitEvent'; type: SimEventType; timeoutTicks?: number }
  | { cmd: 'requireLayer'; layer: LevelLayer; ticks: number }
  | {
      cmd: 'assertSightline';
      x: number;
      z: number;
      yaw: number;
      pitch: number;
      layer?: LevelLayer;
      /** Sector id must start with this prefix. */
      expectSectorPrefix: string;
      expectSurface: 'floor' | 'deck' | 'wall';
      /** Reject if closest hit uses one of these surfaces. */
      forbidSurfaces?: Array<'floor' | 'deck' | 'wall'>;
      expectFloorTexIncludes?: string;
      maxDistance?: number;
      /** Try these pitches (rad) if the primary pitch misses the expected hit. */
      pitchSweep?: number[];
    };

export interface ScenarioDef {
  id: string;
  title: string;
  seed?: number;
  maxTicks?: number;
  steps: ScenarioCommand[];
  /** Event types that must appear (any order unless ordered: true). Prefer journeys + event stream over one-off micro-checks. */
  expectEvents?: SimEventType[];
  ordered?: boolean;
  /** Event types that must not appear — commonly `error` on nav integrity scenarios. */
  forbidEvents?: SimEventType[];
  /** Assert player pose after all steps (headless `SimHost.getState()`). */
  expectFinal?: ScenarioFinalExpect;
  /** After `afterPortalId` is crossed, forbid crossing `forbidPortalId` (portal ping-pong guard). */
  forbidPortalAfter?: { afterPortalId: string; forbidPortalId: string };
  /** `error` event codes that fail the scenario (omit to treat any `error` type in forbidEvents). */
  forbidErrorCodes?: string[];
}