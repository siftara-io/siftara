import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { Plugin } from "vite";

const gatewayPackage = path.resolve(
  import.meta.dirname,
  "../../../packages/whatsapp/package.json",
);

/** Baileys reads these files when it loads, and the bundler does not notice that it needs them. */
export function shipBaileysWasm(): Plugin {
  return {
    name: "siftara:ship-baileys-wasm",
    apply: "build",
    generateBundle() {
      const baileys = createRequire(gatewayPackage).resolve("baileys");
      const core = createRequire(baileys).resolve("baileys-core");
      for (const fileName of ["wasm/simd.wasm", "wasm/nosimd.wasm"]) {
        const source = readFileSync(path.join(path.dirname(core), fileName));
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}
