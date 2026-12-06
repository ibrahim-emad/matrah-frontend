import { defineConfig, devices } from '@playwright/test';

// The e2e suite exercises the built `out/` directory rather than `next dev`,
// because that static export is what the container image ships.
const BASE_PATH = process.env.BASE_PATH ?? '';
const PORT = 4173;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // Trailing slash matters: specs use basePath-relative paths ('ar/'), so a
    // leading slash would resolve against the origin and skip the basePath.
    baseURL: `http://127.0.0.1:${PORT}${BASE_PATH}/`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `node scripts/serve-export.mjs`,
    env: { PORT: String(PORT), BASE_PATH },
    url: `http://127.0.0.1:${PORT}${BASE_PATH}/ar/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
