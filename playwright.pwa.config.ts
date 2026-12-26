import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Tests the built app (npm run build:pages) including its service worker.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/pwa.spec.ts',
  forbidOnly: Boolean(process.env['CI']),
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    locale: 'de-DE',
    permissions: ['microphone'],
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        `--use-file-for-fake-audio-capture=${resolve(process.cwd(), 'e2e/fixtures/440hz.wav')}`
      ]
    }
  }
});
