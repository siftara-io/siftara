import path from "node:path";

const source = path.resolve(import.meta.dirname, "src");

/** Short import paths for the window. `tsconfig.json` lists the same ones. Kept beside the build configuration, which gives every file it loads its own folder. */
export const aliases = {
  "@": path.join(source, "renderer"),
  "@shared": path.join(source, "shared"),
};
