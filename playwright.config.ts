import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173/gapwise/';

// Tests run against the production build, because the service worker only exists there.
// Run `npm run build` first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, actionTimeout: 5_000, trace: 'on-first-retry' },
  projects: [
    { name: 'iphone', use: devices['iPhone 15'] },
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'laptop', use: devices['Desktop Chrome'] },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
