const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  workers: 1,
  forbidOnly: true,
  use: {
    browserName: 'chromium',
    launchOptions: process.env.LOCAL_CHROME ? { executablePath: process.env.LOCAL_CHROME } : {},
  },
  projects: [
    { name:'desktop', use:{ viewport:{ width:1280, height:800 } } },
    { name:'phone', use:{ viewport:{ width:360, height:800 } } },
  ],
});
