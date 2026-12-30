import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import type { Plugin } from "vite";
import { aliases } from "./aliases.ts";
import { shipBaileysWasm } from "./build/ship-baileys-wasm.ts";

const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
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
  },
  preload: {
    build: {
      // A locked-down window can only load a preload script in this older format.
      rolldownOptions: {
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
  renderer: { plugins: [react(), lockDownPage()], resolve: { alias: aliases } },
});
