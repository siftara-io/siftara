import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

/** See "Three boundaries" in docs/infrastructure/code-layout.md. */
function forbidImports(files, libraries) {
  const message = "Another part of the project owns this library.";
  const group = libraries.flatMap((library) => [library, `${library}/*`]);
  const names = libraries.join("|");
  return {
    files,
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: `ImportExpression[source.value=/^(${names})(\\u002F|$)/]`,
          message,
        },
      ],
    },
  };
}

export default defineConfig(
  globalIgnores(["**/out/", "**/dist/", "**/coverage/"]),
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        project: ["./tsconfig.json", "./apps/desktop/tsconfig.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Where two of these match a file, the later one replaces the earlier one.
  forbidImports(["**/*.{js,ts,tsx}"], ["baileys", "electron"]),
  forbidImports(["packages/whatsapp/**/*.{js,ts,tsx}"], ["electron"]),
  forbidImports(["apps/desktop/**/*.{js,ts,tsx}"], ["baileys"]),
  prettier,
);
