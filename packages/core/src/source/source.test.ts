import { expectTypeOf, test } from "vitest";
import type { SourceActions } from "../index.ts";

// Checked by `pnpm typecheck`: adding any other action fails the build.
test("marking as read is the only action a source can offer", () => {
  expectTypeOf<keyof SourceActions>().toEqualTypeOf<"markRead">();
});
