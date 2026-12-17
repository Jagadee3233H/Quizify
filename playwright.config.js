// @ts-check
import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './client/tests/e2e',
  /* Run tests sequentially against shared local DB */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Single worker to keep live-DB state deterministic */
  workers: 1,
  timeout: 60000,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL: 'http://localhost:5173',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },

  /* Start backend API and frontend dev server before running the tests */
  webServer: [
    {
      command: 'node server.js',
      cwd: './server',
      port: 5000,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
      env: {
        PORT: process.env.PORT || '5000',
        CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
        MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quizify',
        JWT_SECRET: process.env.JWT_SECRET || 'quizify_dev_secret_key_change_in_production',
        RATE_LIMIT_MAX: process.env.RATE_LIMIT_MAX || '1000',
        DEFAULT_ADMIN_EMAIL: process.env.DEFAULT_ADMIN_EMAIL || 'admin@quizify.com',
        DEFAULT_ADMIN_PASSWORD: process.env.DEFAULT_ADMIN_PASSWORD || 'AdminQuizify@2026',
        ADMIN_REGISTER_KEY: process.env.ADMIN_REGISTER_KEY || 'QuizifyAdmin@2026',
      },
    },
    {
      command: 'npm run dev --workspace=client -- --port 5173 --strictPort',
      port: 5173,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});

