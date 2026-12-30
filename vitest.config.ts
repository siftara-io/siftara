import { defineConfig } from "vitest/config";
import { aliases } from "./apps/desktop/aliases.ts";

export default defineConfig({
  resolve: { alias: aliases },
  test: { include: ["{apps,packages}/*/{src,build}/**/*.test.{ts,tsx}"] },
});
