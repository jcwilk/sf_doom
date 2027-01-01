import type { ScenarioDef } from '../../scenarios/types.ts';
import type { SimEventType } from '../events/catalog.ts';
import { SimHost } from './host.ts';
import { clearEvents, eventsSnapshot } from '../events/bus.ts';
import { executeScenarioStep } from './scenarioStep.ts';

export interface ScenarioResult {
  id: string;
  pass: boolean;
  ticks: number;
  missingEvents: SimEventType[];
  forbiddenSeen: SimEventType[];
  stairClearance?: Record<string, number>;
  visibilityOk?: string[];
  errors: string[];
}

export function runScenarioHeadless(def: ScenarioDef): ScenarioResult {
  clearEvents();
  const host = new SimHost({ seed: def.seed ?? 42, fastTime: true });
  const maxTicks = def.maxTicks ?? 5000;
  const ticksRun = { n: 0 };
  const errors: string[] = [];

  for (const step of def.steps) {
    if (ticksRun.n >= maxTicks) break;
    try {
      const err = executeScenarioStep(host, step, maxTicks, ticksRun);
      if (err) errors.push(err);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }

  const events = eventsSnapshot();
  const types = events.map((e) => e.type);
  const missing =
    def.expectEvents?.filter((t) => !types.includes(t)) ?? [];
  const forbiddenSeen =
    def.forbidEvents?.filter((t) => types.includes(t)) ?? [];

  const stairEvents = events.filter(
    (e): e is Extract<(typeof events)[number], { type: 'stair_clearance' }> =>
      e.type === 'stair_clearance',
  );
  const stairClearance = stairEvents.length
    ? Object.fromEntries(stairEvents.map((e) => [e.path, e.minClearance]))
    : undefined;
  if (def.expectEvents?.includes('stair_clearance')) {
    for (const requiredPath of ['entrance_stairs', 'platform_stairs'] as const) {
      const ev = stairEvents.find((e) => e.path === requiredPath);
      if (!ev) {
        errors.push(`missing stair_clearance event for ${requiredPath}`);
      } else if (ev.minClearance < 0.6) {
        errors.push(
          `stair_clearance ${requiredPath} min ${ev.minClearance}m < 0.6m`,
        );
      }
    }
  }

  const visEvents = events.filter(
    (e): e is Extract<(typeof events)[number], { type: 'visibility_ok' }> =>
      e.type === 'visibility_ok',
  );
  const visibilityOk = visEvents.length
    ? [...new Set(visEvents.map((e) => e.target))]
    : undefined;
  if (def.id === 'pit_visibility') {
    for (const reqTarget of ['ne_pit', 'sw_pit', 'platform_opening'] as const) {
      if (!visibilityOk?.includes(reqTarget)) {
        errors.push(`missing visibility_ok event for ${reqTarget}`);
      }
    }
  }

  return {
    id: def.id,
    pass: missing.length === 0 && forbiddenSeen.length === 0 && errors.length === 0,
    ticks: host.clock.tick,
    missingEvents: missing,
    forbiddenSeen,
    ...(stairClearance ? { stairClearance } : {}),
    ...(visibilityOk ? { visibilityOk } : {}),
    errors,
  };
}