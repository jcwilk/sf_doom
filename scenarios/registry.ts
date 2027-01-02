import type { ScenarioDef } from './types.ts';
import { mission16Journey } from './mission16-journey.ts';
import { zombieEncounter } from './zombie-encounter.ts';
import { navSpineIntegrity } from './nav-spine-integrity.ts';
import { mapAndSky } from './map-and-sky.ts';
import { pitVisibility } from './pit-visibility.ts';
import { movementAxes } from './movement-axes.ts';
import { runSpeed } from './run-speed.ts';
import { neEntranceJourney } from './ne-entrance-journey.ts';
import { neFareBypass } from './ne-fare-bypass.ts';
import { neEntranceReverse } from './ne-entrance-reverse.ts';
import { nePlazaDeckWalk } from './ne-plaza-deck-walk.ts';
import { neCoveredTreadSightline } from './ne-covered-tread-sightline.ts';

/** Small set of high-parity integration scenarios — see AGENTS.md testing policy. */
export const SCENARIOS: ScenarioDef[] = [
  mission16Journey,
  zombieEncounter,
  navSpineIntegrity,
  mapAndSky,
  pitVisibility,
  movementAxes,
  runSpeed,
  neEntranceJourney,
  neFareBypass,
  neEntranceReverse,
  nePlazaDeckWalk,
  neCoveredTreadSightline,
];

export function getScenario(id: string): ScenarioDef {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario: ${id}`);
  return s;
}