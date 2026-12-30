import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { SecretsLockedError } from "../key-protector.ts";
import { hasSecret, SecretStore } from "./secret-store.ts";
import { fakeProtector, refusingProtector } from "../testing.ts";

const FILE = "example.sqlite";
let folder: string;
let store: SecretStore;

beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  store = await SecretStore.open(folder, FILE, fakeProtector);
});
afterEach(() => {
  store.close();
  rmSync(folder, { recursive: true });
});

test("keeps texts after a restart, unreadable in the files", async () => {
  store.write("token", "a", "very secret");
  const files = readdirSync(folder).map((name) =>
    readFileSync(path.join(folder, name)),
  );
  expect(Buffer.concat(files).includes("very secret")).toBe(false);
  store.close();
  store = await SecretStore.open(folder, FILE, fakeProtector);
  expect(store.read("token", "a")).toBe("very secret");
  expect(store.read("token", "b")).toBeUndefined();
});

test("deletes one, all of the other types, or everything", () => {
  for (const id of ["a", "b"]) store.write("token", id, "1");
  store.write("other", "c", "1");
  store.delete("token", "a");
  expect(store.ids("token")).toEqual(["b"]);
  store.clearAllExcept("token");
  expect(store.ids("other")).toEqual([]);
  expect(store.ids("token")).toEqual(["b"]);
  store.clear();
  expect(store.ids("token")).toEqual([]);
});

test("makes changes together or not at all", () => {
  expect(() => {
    store.together(() => {
      store.write("token", "a", "1");
      throw new Error("failed halfway");
    });
  }).toThrow("failed halfway");
  expect(store.ids("token")).toEqual([]);
});

test("a refused Keychain prompt keeps the secrets for another try", async () => {
  store.write("token", "a", "1");
  store.close();
  await expect(
    SecretStore.open(folder, FILE, refusingProtector),
  ).rejects.toBeInstanceOf(SecretsLockedError);
  store = await SecretStore.open(folder, FILE, fakeProtector);
  expect(store.read("token", "a")).toBe("1");
});

test("knows whether something was saved without unlocking it", () => {
  expect(hasSecret(path.join(folder, "missing"), FILE, "token")).toBe(false);
  expect(hasSecret(folder, FILE, "token")).toBe(false);
  store.write("token", "a", "1");
  expect(hasSecret(folder, FILE, "token")).toBe(true);
});
