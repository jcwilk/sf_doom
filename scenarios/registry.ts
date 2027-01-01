import type { ScenarioDef } from './types.ts';
import { mission16Journey } from './mission16-journey.ts';
import { zombieEncounter } from './zombie-encounter.ts';
import { navSpineIntegrity } from './nav-spine-integrity.ts';
import { mapAndSky } from './map-and-sky.ts';

/** Small set of high-parity integration scenarios — see AGENTS.md testing policy. */
export const SCENARIOS: ScenarioDef[] = [
  mission16Journey,
  zombieEncounter,
  navSpineIntegrity,
  mapAndSky,
];

export function getScenario(id: string): ScenarioDef {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario: ${id}`);
  return s;
}