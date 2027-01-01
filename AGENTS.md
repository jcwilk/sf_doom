# SF Doom — agentic maintenance guide

This repo is built so **AI agents can verify behavior without manual play**. Prefer the headless scenario runner and structured events over screenshots.

## Testing policy

- **No unit-test sprawl.** Do not add per-function or per-class unit tests. Unit tests are reserved for genuinely tricky **pure** helpers where a failing integration scenario could not narrow the bug — expect **close to zero** in this repo.
- **Integration scenarios are the product tests.** Each scenario drives the **real** sim: `SimHost`, timed `input` / `walkTo` / `action` commands, and assertions on the **emitted event stream** (plus `getState()` when you need inventory, area, or mission fields).
- **Few scenarios, high parity.** Prefer a small set of full player journeys over many tiny checks. Every scenario must **earn its keep** by guarding one distinct player-facing behavior (or one tight cluster, e.g. map + sky).
- **When you add gameplay:** emit structured events and extend an existing journey scenario when the behavior belongs on the main path; add a **new** scenario only when it protects something the journeys do not cover.

Current scenario set (`scenarios/registry.ts`):

| Id | What it protects |
| --- | --- |
| `mission16_journey` | Default spawn → Clipper → mural → stairs/concourse → platform → board → ride |
| `zombie_encounter` | Plaza zombie hazard / stun |
| `nav_spine_integrity` | Waypoint spine never leaves nav volume (`forbidEvents: ['error']`) |
| `map_and_sky` | Transit map overlay + time-of-day lighting buckets |

## Architecture

| Layer | Role |
| --- | --- |
| `src/sim/` | Fixed-timestep simulation (`SIM_DT = 1/60`), `SimClock`, `SimHost` (tick, teleport, walkTo, areas). |
| `src/game/update.ts` | Game rules (movement, train, interact). Called once per sim tick. |
| `src/events/` | Typed `SimEvent` bus, JSONL logging, legacy string bridge for old Playwright steps. |
| `scenarios/` | Declarative scenario definitions (steps + expected/forbidden events). |
| `tools/scenario-runner.ts` | Node CLI — headless sim, no WebGL. |
| `tools/capture.ts` | Playwright capture against built preview (PNG + manifest). |
| Browser | `window.__sfdoom` — same scenario commands as Node, plus rendering. |

**Determinism:** `setSeed(n)` resets RNG and state. Same seed + same scenario steps ⇒ same event stream (modulo floating-point drift; tests use event types, not exact positions).

## Event catalog

Types live in `src/events/catalog.ts`. JSON Schema: `scenarios/event-schema.json` (regenerate with `npm run scenario:schema`).

Common events:

- `mission_started`, `mission_updated`, `hud_message`
- `entered_area` / `left_area` — `plaza_16th`, `concourse_16th`, `platform_16th`, `train_car`, etc.
- `player_moved` (throttled), `collision`, `stairs_step`
- `collectible_picked`, `zombie_bump`, `photo_taken` / `photo_blocked`
- `boarded_train`, `doors_closed`, `ride_started`, `ride_arrived`
- `map_opened` / `map_closed`, `time_of_day_changed`
- `error` / `warning` — scenarios usually `forbidEvents: ['error']`

Events include `tick` and `ts`. In the browser they appear in:

- Console as `[sfdoom]` JSONL
- `window.__sfdoom.events` / `window.__sfdoom.getStructuredEvents()`
- `window.__sfdoomEvents` (append buffer)

## Writing a scenario

Add `scenarios/my-feature.ts` exporting a `ScenarioDef`, register in `scenarios/registry.ts` only if it covers behavior no existing scenario exercises.

```ts
export const myFeature: ScenarioDef = {
  id: 'my_feature',
  title: '…',
  seed: 42,
  maxTicks: 2000,
  steps: [
    { cmd: 'walkTo', waypoint: 'platform', maxTicks: 3000 },
    { cmd: 'action', name: 'interact' },
    { cmd: 'tick', n: 120 },
  ],
  expectEvents: ['entered_area', 'boarded_train'],
  forbidEvents: ['error'],
};
```

Commands: `setSeed`, `teleport`, `input`, `walkTo`, `action`, `tick`, `setTimeOfDay`, `setTrainRideSeconds`, `setTimeScale`, `waitEvent`.

## Running checks

```bash
npm run build
npm run scenario -- all --headless          # all scenarios, exit 0/1
npm run scenario -- mission16_journey --headless --seed 42
npm run capture -- mission16_journey --viewport=1280x720@1 --screenshots=at=boarded_train
npm run playtest                            # build + headless scenarios + Playwright (layout + render smoke)
```

Outputs:

- `out/scenarios/<id>/events.jsonl` and `summary.json`
- `out/scenarios/summary.json` (aggregate)
- `out/captures/<id>/` (PNG + `manifest.json`)

## Browser / URL debugging

| Param | Effect |
| --- | --- |
| `?seed=42` | RNG seed |
| `?area=platform_16th` | Spawn in named area |
| `?time=0.35` | Time of day [0,1) |
| `?scenario=mission16_journey` | Auto-run scenario on load |
| `?fasttime=1` | Fast day/night cycle |
| `?debug=collision,areas,waypoints,fps` | HUD overlays + tick/fps |

## Playwright

Layout/touch specs under `tests/scenarios/` drive `window.__sfdoom` for **UI/layout** only. Gameplay and mission logic must be covered by `scenarios/` + `npm run scenario` first.

## CI

Pull requests run `npm run playtest`: TypeScript build, all headless scenarios, then Playwright (layout tests + render smoke).