import type { AreaName, SimEventType } from '../src/events/catalog.ts';
import type { LevelLayer } from '../src/level/layers.ts';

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
  | { cmd: 'waitEvent'; type: SimEventType; timeoutTicks?: number };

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
}