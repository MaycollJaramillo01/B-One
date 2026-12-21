import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 60000,
  testDir: "tests",
  testMatch: "**/*.spec.js",
  reporter: "list",
  webServer: {
    command: "node tests/server.js",
    url: "http://127.0.0.1:4321/health",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
