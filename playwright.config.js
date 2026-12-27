// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  webServer: {
    command: 'python3 -m http.server 8743',
    port: 8743,
    reuseExistingServer: false,
  },
  use: {
    baseURL: 'http://localhost:8743',
    // Optional: point at a custom Chrome binary; otherwise Playwright's own browser is used.
    launchOptions: process.env.PW_CHROME_PATH ? { executablePath: process.env.PW_CHROME_PATH } : {},
  },
});
