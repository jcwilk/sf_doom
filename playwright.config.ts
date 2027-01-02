import { defineConfig } from '@playwright/test';
import { playtestArtifactRoot } from './tests/harness/paths.ts';

const artifactRoot = playtestArtifactRoot();

const preview = {
  baseURL: 'http://127.0.0.1:4173/sf_doom/',
  trace: 'off' as const,
  video: 'retain-on-failure' as const,
};

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  outputDir: `${artifactRoot}/test-results`,
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    port: 4173,
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'chromium-swiftshader',
      testIgnore: /render-hud-blit-angle\.spec\.ts/,
      use: {
        ...preview,
        launchOptions: {
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
            '--ignore-gpu-blocklist',
          ],
        },
      },
    },
    {
      name: 'chromium-angle-gl',
      testMatch: /render-hud-blit-angle\.spec\.ts/,
      use: {
        ...preview,
        launchOptions: {
          args: ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'],
        },
      },
    },
  ],
});