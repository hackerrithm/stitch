import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://localhost:3100',
    // Lets a machine with a preinstalled Chromium run the suite; CI uses Playwright's own browser.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: { command: 'npm run build && npm start -- -p 3100', url: 'http://localhost:3100', reuseExistingServer: !process.env.CI, timeout: 180_000 },
});
