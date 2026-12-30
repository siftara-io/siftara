import { defineConfig } from "vitest/config";
import { aliases } from "./apps/desktop/aliases.ts";

export default defineConfig({
  resolve: { alias: aliases },
  test: {
    include: ["{apps,packages}/*/{src,build}/**/*.test.{ts,tsx}"],
    coverage: {
      include: ["{apps,packages}/*/src/**/*.{ts,tsx}"],
      reporter: ["text-summary"],
      // A little below what is covered now. The end-to-end tests cover the rest, such as starting up.
      thresholds: { statements: 84, branches: 87, functions: 85, lines: 84 },
    },
  },
});
