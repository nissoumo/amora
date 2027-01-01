import { defineConfig } from '@playwright/test';
// Voraussetzung: scripts/local/stack.sh läuft, .env.local stammt aus scripts/local/env.mjs, `npm run build` ist gelaufen.
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: false, workers: 1, timeout: 90_000, expect: { timeout: 15_000 }, reporter: 'list',
  use: { baseURL: 'http://localhost:3100', locale: 'de-DE', timezoneId: 'Europe/Berlin', trace: 'retain-on-failure', launchOptions: process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {} },
  webServer: [
    { command: 'node tests/fixtures/fake-openai.mjs', port: 54400, reuseExistingServer: false },
    { command: 'npx next start -p 3100', url: 'http://localhost:3100/api/health', reuseExistingServer: false, env: { APP_URL: 'http://localhost:3100', OPENAI_API_KEY: 'test', OPENAI_BASE_URL: 'http://127.0.0.1:54400' } },
  ],
});
