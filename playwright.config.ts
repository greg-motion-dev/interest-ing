import { defineConfig } from "@playwright/test";

const PORT = "3112";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome", // installed Chrome, so there is no browser to download
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/e2e/server.mjs",
    env: { PORT },
    url: `http://localhost:${PORT}`,
    // Never reuse a running server: it could be connected to the real database
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    timeout: 180_000,
  },
});
