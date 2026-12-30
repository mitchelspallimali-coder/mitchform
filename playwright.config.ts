import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 35000,
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:4173",
    channel: process.env.TEST_BROWSER || undefined,
    acceptDownloads: true,
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command:
          "node node_modules/vite/bin/vite.js preview --port 4173 --strictPort",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: false,
      },
});
