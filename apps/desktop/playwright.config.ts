import { defineConfig } from "@playwright/test";

const isCi = Boolean(process.env["CI"]);

/** Opens the built app, so run `pnpm build` first. */
export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: isCi,
  // Each test has its own copy of the app and its own data.
  fullyParallel: true,
  workers: 2,
  reporter: isCi ? "github" : "list",
});
