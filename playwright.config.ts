import { defineConfig, devices } from '@playwright/test';

const PORT = 4174;
const executablePath = process.env.E2E_CHROME_PATH;
const launchOptions = executablePath ? { executablePath, args: ['--no-sandbox'] } : {};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ja-JP',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      testMatch: 'desktop.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 780 }, launchOptions },
    },
    {
      name: 'site',
      testMatch: 'site.spec.ts',
      use: { ...devices['Pixel 7'], launchOptions },
    },
    {
      name: 'android',
      testMatch: 'mobile.spec.ts',
      use: { ...devices['Pixel 7'], launchOptions },
    },
    { name: 'iphone', testMatch: 'mobile.spec.ts', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
