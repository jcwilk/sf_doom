import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  use: {
    baseURL: 'http://127.0.0.1:4173/sf_doom/',
    trace: 'off',
    video: 'on',
  },
  outputDir: '/opt/cursor/artifacts/sf-doom-playtest/test-results',
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    port: 4173,
    reuseExistingServer: true,
  },
});