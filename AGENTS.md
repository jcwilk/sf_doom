# SF Doom — agentic maintenance guide

This repo is built so **AI agents can verify behavior without manual play**. Prefer the headless scenario runner and structured events over screenshots.

## Testing policy

- **No unit-test sprawl.** Do not add per-function or per-class unit tests. Unit tests are reserved for genuinely tricky **pure** helpers where a failing integration scenario could not narrow the bug — expect **close to zero** in this repo.
- **Integration scenarios are the product tests.** Each scenario drives the **real** sim: `SimHost`, timed `input` / `walkTo` / `action` commands, and assertions on the **emitted event stream** (plus `getState()` when you need inventory, area, or mission fields).
- **Few scenarios, high parity.** Prefer a small set of full player journeys over many tiny checks. Every scenario must **earn its keep** by guarding one distinct player-facing behavior (or one tight cluster, e.g. map + sky).
- **When you add gameplay:** emit structured events and extend an existing journey scenario when the behavior belongs on the main path; add a **new** scenario only when it protects something the journeys do not cover.
- **Curated suite, not append-only.** After each change, ask whether every registered scenario still guards a **distinct** behavior. Merge, trim steps, or **delete** scenarios that a journey subsumes. Update `scenarios/registry.ts` in the same PR as the code.

### Bug-fix workflow (agents and humans)

Use integration scenarios as the primary debug loop — not ad-hoc manual play or new unit tests.

1. **Reproduce** — Extend an existing scenario or add a minimal new one so `npm run scenario -- <id> --headless` **fails** with a clear signal: missing `expectEvents`, forbidden events (e.g. `error`), or steps that time out. Prefer extending `mission16_journey` when the bug is on the main path; add a separate scenario only when the failure mode is not reachable from current journeys.
2. **Inspect** — Read `out/scenarios/<id>/events.jsonl` and `summary.json`. Use event order and `getState()` shape (via harness or future scenario assertions) to localize the regression.
3. **Fix** — Change game/sim code; keep the scenario focused on player-visible behavior.
4. **Prove** — Re-run the failing scenario, then `npm run scenario -- all --headless`.
5. **Prune** — If the repro scenario duplicates coverage, fold its assertions into a journey and remove the extra file. If you added a one-off repro that the journey now covers end-to-end, delete the one-off before merging.

Do not leave “red” scenarios on the branch unless the PR is intentionally documenting a known failure.

Current scenario set (`scenarios/registry.ts`):

| Id | What it protects |
| --- | --- |
| `mission16_journey` | Default spawn → Clipper → mural → stairs/concourse → platform → board → ride |
| `zombie_encounter` | Plaza zombie hazard / stun |
| `nav_spine_integrity` | Waypoint spine never leaves nav volume (`forbidEvents: ['error']`) |
| `map_and_sky` | Transit map overlay + time-of-day lighting buckets |
| `ne_entrance_journey` | NE descent + landing idle/turn; stays on mezz; lobby |
| `ne_entrance_reverse` | NE mezz lobby → stair mouth → street plaza |
| `ne_fare_bypass` | NE landing/connector south wall blocks shortcut into paid hall |
| `ne_plaza_deck_walk` | Eastbound + N/S on deck at x≈17 over covered NE flight (street height, no pit wall collide) |
| `ne_covered_tread_sightline` | From (20.3, 22.5) pitch down west: analytic pick hits `ne_tunnel_*` tread floor |

## Surface materials (swappable art)

Gameplay code references **surface ids** (e.g. `facade_mission_a`, `asphalt`, `platform_floor`), not raw image paths. The table lives in [`assets/materials.json`](assets/materials.json); PNGs live under [`assets/sf/`](assets/sf/) (copied to `public/assets/sf/`). See [`CREDITS.md`](CREDITS.md). Runtime loader: `src/world/materials.ts` (`surfaceMaterial`). Swap art by editing PNGs and/or `materials.json` only.

Street layout follows [`docs/refs/LAYOUT_SPEC.md`](docs/refs/LAYOUT_SPEC.md) (axis-aligned v1): [`levels/mission16.ts`](levels/mission16.ts) (`mission16Map`, `CAPTURE_VIEWS`, `MISSION16_FARE_GATE`).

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

Add or extend a scenario only when needed for coverage or an active bug repro. Register in `scenarios/registry.ts` and remove registrations when you delete or merge scenarios.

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

## Level data & sector builder (DR-12)

Levels (`levels/mission16.ts`, `levels/testbox.ts`) are authored as **Doom-style layered sector maps** using `LevelAuthor` (`src/level/author.ts`) and compiled by `buildLevel()` (`src/level/derive.ts`). Babylon meshes (`src/level/buildMeshes.ts`), colliders (`src/level/registerColliders.ts`), and floor/portal queries (`src/level/query.ts`) all derive from the exact same data.

### 1. Explicit layers (strict non-overlapping 2D partitions)
- Every sector belongs to one of four `LevelLayer` ids (`src/level/layers.ts`): `'street'`, `'mezz'`, `'platform'`, `'train'`.
- **Rule:** Within a single layer, sectors must form a clean **non-overlapping 2D XZ partition** (do not overlap two sectors on the same layer; split surrounding rectangles around pits, booths, or stairs).
- Linedefs are derived **only within the same layer** (`linesByLayer[layer]`). Colliders (`pushCircle(..., layer)`), floor sampling (`sampleFloorY(..., layer)`), raycasts, and mesh visibility (`meshLayer === playerLayer`) are strictly layer-scoped, preventing street geometry from bleeding into underground views.
- Vertical transitions between layers (e.g. SW entrance tunnel → mezzanine, mezzanine stairs → platform) are declared explicitly with `A.portal({ id, fromLayer, toLayer, minX, maxX, minZ, maxZ, targetX?, targetZ? })` rather than overlapping 3D floors.

### 2. Winding, T-junctions & normals
- Sector polygons are **counter-clockwise (CCW) in XZ** (`A.rect` emits edges `0=south/minZ`, `1=east/maxX`, `2=north/maxZ`, `3=west/minX`).
- `derive.ts` automatically splits collinear edges against all vertices on the same layer (**T-junction splitting**), so a large plaza rectangle seamlessly connects to smaller step or alcove rectangles along a shared line.
- Inward wall normal is `(-dz, 0, dx) / len`; viewer-left is `(x2, z2)` and viewer-right is `(x1, z1)`, so text on an edge (such as `bart_sign`) faces **INTO** the sector where it is declared. Floors use `earcut` (`+Y` normal); ceilings reverse triangle winding (`-Y` normal).

### 3. Wall surfaces, Doom pegging & world-space UVs
- All world textures use `WRAP_ADDRESSMODE` + `NEAREST_SAMPLINGMODE` (`noMipmap = true`) and attach to `diffuseTexture` only (never `emissiveTexture`). Material world dimensions (`worldWidth`, `worldHeight` in meters) live in `assets/materials.json`.
- **World-space UVs:** `U = uStart / worldWidth` (cumulative distance in meters from the linedef's start vertex along collinear spans) and `V = height / worldHeight`.
  - **Lower walls** (emitted on side `S` when `other.floor > S.floor` or `lowerTop` is set): pegged upward from `S.floor` (`v = 0` at floor). Inherits neighbor `lowerTex` when `S` doesn't override it.
  - **Upper walls** (emitted when `other.ceil < S.ceil` or `upperBase` is set): pegged downward from `S.ceil` (`v = 1` at ceiling). Skipped between two `sky: true` sectors (Doom sky hack), and skipped when a `sky: true` sector looks over a subterranean covered tunnel (`other.ceil <= S.floor`).
  - **1-sided walls:** drawn from `S.floor` to `S.ceil` using `middleTex` unless `openSky: true` is set (horizon edges and `A.building` outer boundaries).
  - **2-sided mid-textures (`portalTex`):** never drawn from 1-sided `middleTex`. Declare `portalTex` + `midY0`/`midY1` explicitly for railings (`railing_papel_picado`), fare gates (`fare_gate`), or hanging signs (`bart_sign`).
  - **`solidWall` / `wallTex`:** on a 2-sided same-floor edge (when `solidWall: true` only), emits a full floor-to-ceiling two-sided quad (fare-line tile walls, paid-hall partitions). Never implied from `blocking` alone — pit lane edges keep automatic step/railing geometry only.
  - **`fit: true` / `portalFit: true`:** stretches UVs `0..1` across the quad for single-panel art (`bart_entrance_mosaic`, `bart_sign`, `fare_gate`, `train_front`, `mural`). Avoid T-junctions across an edge with `fit: true` (split before the junction if you want one wide unsplit sign).
  - **`floorRot`:** optional radians to rotate horizontal floor UVs (e.g. `Math.PI / 2` for N–S road lines or E–W stair tread nosing).

### 4. How to add a sector, building, or stair safely
- **Adding a room or plaza sector:** Carve a non-overlapping rectangle out of its layer's 2D partition with `A.rect(id, minX, minZ, maxX, maxZ, floor, ceil, floorTex, ceilTex, tag, { layer, sky?, light?, floorRot?, walls? })`. Adjacent rectangles on the same layer automatically connect via T-junction splitting.
- **Adding a street-facing building:** Use `A.building(id, minX, minZ, maxX, maxZ, height, facadeTex, opts?)`. This creates a raised `sky: true` sector (`floor = height`) with `openSky: true` on 1-sided outer edges so adjacent street/plaza sectors draw clean lower-wall facades up to `height` without floating walls above the roof.
- **Adding stairs:** Create a contiguous sequence of `A.rect` steps along the travel axis with `|Δfloor| <= 0.6` (`STEP_HEIGHT_MAX`, walkable without jumping), set `floorRot: Math.PI / 2` if steps run E–W so `stairs_step` nosing stays parallel to risers, set `blocking: true` on the side pit walls (and add `portalTex: 'railing_papel_picado'` at `midY0..midY1` along plaza rims), and add an `A.portal(...)` if the flight crosses between layers.
- **Adding props / sprites:** Place `A.thing({ id, kind: 'sprite', x, z, subtype, layer })` using keys from `SPRITE_SIZES` (`src/textures/sprites.ts`); props auto-ground at `sampleFloorY(..., layer) + h / 2`.

Top-down plan (verify layout before 3D capture):

```bash
npm run map -- mission16
npm run map -- mission16 --path=mission16_journey   # optional player path from events.jsonl
```

Outputs `docs/map/mission16.svg` and `docs/map/mission16.png`.

## Running checks

```bash
npm run build
npm run scenario -- all --headless          # all scenarios, exit 0/1
npm run scenario -- mission16_journey --headless --seed 42
npm run capture -- testbox --viewport=1280x720@1   # UV regression level (levels/testbox.ts)
npm run capture -- areas --viewport=1280x720@1     # mission16 area stills
npm run capture -- mission16_journey --viewport=1280x720@1 --screenshots=at=boarded_train
npm run ci                                  # build + all headless scenarios (fast; primary CI gate)
npm run playtest                            # ci + one short Playwright render smoke
npm run playtest:full                       # full Playwright suite (mission16-slice walk + layouts; on demand)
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

Pull requests run `npm run playtest`: build, **`npm run scenario -- all --headless`** (journey + zombie bump + map/sky + nav spine), then **one** Playwright file (`tests/render-smoke.spec.ts`). Full browser walkthrough is `playtest:full` / `mission16-slice`, not CI.