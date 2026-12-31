import { siteLocation } from './scripts/location.mjs';
import { defineConfig } from '@playwright/test';
import site from './site.json';
const { baseUrl: base } = siteLocation(site.repository);
const scenario = process.env.NOTES_SCENARIO || 'site';
const browser = process.env.NOTES_BROWSER || 'chromium';
if (!['chromium', 'chrome', 'webkit'].includes(browser)) throw Error('Unknown NOTES_BROWSER');
const port = Number(process.env.NOTES_TEST_PORT || 4371);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid NOTES_TEST_PORT');
const baseURL = 'http://127.0.0.1:' + port + base;
const root = process.env.NOTES_TEST_ROOT || process.cwd();
export default defineConfig({
  testDir: './tests/browser',
  testMatch: scenario + '.spec.ts',
  timeout: 30000,
  expect: { timeout: 6500 },
  workers: 2,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  outputDir: 'test-results/' + scenario,
  fullyParallel: true,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
    browserName: browser === 'webkit' ? 'webkit' : 'chromium',
    channel: browser === 'chrome' ? 'chrome' : undefined,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: 'npm run serve -- --no-open --host 127.0.0.1 --port ' + port,
    cwd: root,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 45000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
  },
});
