import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import type { Plugin } from "vite";
import { shipBaileysWasm } from "./build/ship-baileys-wasm.ts";

const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
].join("; ");

/** Applied to builds only: the development server needs inline scripts and a live connection. */
function lockDownPage(): Plugin {
  return {
    name: "siftara:lock-down-page",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: {
          "http-equiv": "Content-Security-Policy",
          content: contentSecurityPolicy,
        },
        injectTo: "head-prepend",
      },
    ],
  };
}

export default defineConfig({
  main: {
    plugins: [shipBaileysWasm()],
    build: {
      // Our own packages are TypeScript source, so they must be bundled.
      externalizeDeps: { exclude: ["@siftara/core", "@siftara/engine"] },
    },
  },
  renderer: { plugins: [react(), lockDownPage()] },
});
