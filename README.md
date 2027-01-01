# SF Doom

Retro first-person exploration of San Francisco — classic Doom-style HUD and chunky pixels, built with **Babylon.js**.

This vertical slice covers **16th & Mission BART**: street plaza, stairs, concourse, platform, walk-in train car (ride toward 24th St is stubbed), Clipper collectible, mural photo spot, zombies, transit map, and day/dusk/night.

## Play locally

```bash
npm ci
npm run dev
```

Open the printed URL, click to capture the mouse, then:

- **WASD** move · **mouse** look (pointer lock) · **E** interact · **F** photo · **M** transit map

## Build & playtest

```bash
npm run build
npm run playtest
```

Playwright serves the production build, runs scripted scenarios via `window.__sfdoom`, and writes `playwright-artifacts/summary.json`.

## GitHub Pages

Pushes to `main` deploy to `/sf_doom/` (see `.github/workflows/pages.yml`).

## Screenshots

Reference captures for desktop and mobile viewports live under [`docs/screens/`](docs/screens/).