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
    launchOptions: {
      executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    },
  },
});
