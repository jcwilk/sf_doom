# SF Doom — first playable

Walkable retro Doom-style 3D around **16th St Mission** and **24th St Mission**: board BART, walk the train car, photograph the mural, dodge cartoon hazards, and use the transit map.

**Play (after deploy):** [https://jcwilk.github.io/sf_doom/](https://jcwilk.github.io/sf_doom/)

## Local dev

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview -- --host
```

Append `?fasttime=1` to speed the day/night cycle during testing.

## Automated playtest harness

Headless Playwright scenarios drive the game through `window.__sfdoom` (deterministic seed, `teleport`, `tick`, `setTimeScale`, and an append-only **event log**).

```bash
npm run playtest
```

This builds the production bundle, serves it locally, runs every scenario at the required viewports (1280×720 @ DPR 1, 412×915 @ DPR 2.625, 360×780 @ DPR 3), and writes:

- `summary.json` — pass/fail per run + missing events
- `summary.md` — human-readable summary + screenshot paths
- Per-step PNGs under `<artifact-dir>/<viewport>/<scenario>/`

Locally the default artifact dir is `/opt/cursor/artifacts/sf-doom-playtest`. In GitHub Actions CI, set `PLAYTEST_ARTIFACT_DIR=playwright-artifacts` (uploaded as a workflow artifact).

Scenarios live in `tests/scenarios/` as data (steps, expected events like `train.boarded`, `photo.taken:mural`, screenshots). Extend `tests/scenarios/index.ts` to add cheap regression runs later.

Debug hook (`window.__sfdoom`, production build only in browser): `reset(seed)`, `teleport(map,x,y,angle)`, `tick(dt)`, `action('interact'|'photo'|'toggleMap')`, `setTimeScale`, `setTimeOfDay`, `getEvents()`, `clearEvents()`.

## Controls

| Input | Action |
|--------|--------|
| Click | Pointer lock / mouse look |
| W / S | Forward / back |
| A / D | Strafe |
| Mouse / ← → | Turn |
| E | Interact (board BART, exit train, pick up ticket) |
| F | Raise phone / take photo at spots |
| M | Toggle full-screen transit map |
| Touch drag | Move + turn (touchscreen laptops) |

## Tech

TypeScript, Vite, software sector-style renderer at 640×400 (nearest-neighbor upscale), hand-authored maps for the Mission corridor first playable.