import type { ScenarioDef } from './types.ts';
import { spawnPlaza } from './spawn-plaza.ts';
import { walkToPlatform } from './walk-to-platform.ts';
import { boardAndRide } from './board-and-ride.ts';
import { collectItems } from './collect-items.ts';
import { zombieBump } from './zombie-bump.ts';
import { mapToggle } from './map-toggle.ts';
import { timeOfDayCycle } from './time-of-day-cycle.ts';
import { boundsPerimeter } from './bounds-perimeter.ts';

export const SCENARIOS: ScenarioDef[] = [
  spawnPlaza,
  walkToPlatform,
  boardAndRide,
  collectItems,
  zombieBump,
  mapToggle,
  timeOfDayCycle,
  boundsPerimeter,
];

export function getScenario(id: string): ScenarioDef {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario: ${id}`);
  return s;
}