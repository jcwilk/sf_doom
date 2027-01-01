import type { ScenarioDef } from './types.ts';
import { mission16Journey } from './mission16-journey.ts';
import { zombieEncounter } from './zombie-encounter.ts';
import { navSpineIntegrity } from './nav-spine-integrity.ts';
import { mapAndSky } from './map-and-sky.ts';
import { pitVisibility } from './pit-visibility.ts';
import { movementAxes } from './movement-axes.ts';
import { perfJourney } from './perf-journey.ts';

/** Small set of high-parity integration scenarios — see AGENTS.md testing policy. */
export const SCENARIOS: ScenarioDef[] = [
  mission16Journey,
  zombieEncounter,
  navSpineIntegrity,
  mapAndSky,
  pitVisibility,
  movementAxes,
];

/** Render-only perf walk (not part of CI headless `scenario -- all`). */
export const PERF_SCENARIOS = [perfJourney];

export function getScenario(id: string): ScenarioDef {
  const s = SCENARIOS.find((x) => x.id === id) ?? PERF_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario: ${id}`);
  return s;
}