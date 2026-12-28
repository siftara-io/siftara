import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { Engine } from "./engine.ts";

test("contacts nobody when no account was ever linked", async () => {
  const folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  const neverUsed = () => Promise.reject(new Error("the Keychain was used"));
  const engine = new Engine({
    folder,
    protector: { protect: neverUsed, unprotect: neverUsed },
    onConnection: () => undefined,
  });
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  await engine.resume();
  expect(engine.connection.status).toBe("off");
  await engine.connect();
  expect(engine.connection.status).toBe("locked");
  await engine.close();
});
