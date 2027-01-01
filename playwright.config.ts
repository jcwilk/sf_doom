import { defineConfig } from '@playwright/test';
import { playtestArtifactRoot } from './tests/harness/paths.ts';

const artifactRoot = playtestArtifactRoot();

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  use: {
    baseURL: 'http://127.0.0.1:4173/sf_doom/',
    trace: 'off',
    video: 'retain-on-failure',
    launchOptions: {
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    },
  },
  outputDir: `${artifactRoot}/test-results`,
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    port: 4173,
    reuseExistingServer: true,
  },
});