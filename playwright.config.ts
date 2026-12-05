import { defineConfig, devices } from '@playwright/test';

const port = 4322;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Astro 7 auto-backgrounds agent sessions. Playwright must own a foreground
    // server so startup, shutdown, and environment overrides remain reliable.
    command: `npm run dev -- --port ${port} --ignore-lock`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { SITE_URL: baseURL, SITE_BASE: '/', GITHUB_REPOSITORY: '', ASTRO_TELEMETRY_DISABLED: '1', TAKEOFF_LOG_EXAMPLES: '1' },
  },
});
