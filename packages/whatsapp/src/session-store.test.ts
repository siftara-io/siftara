import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { SecretsLockedError } from "@siftara/secrets";
import { fakeProtector, refusingProtector } from "@siftara/secrets/testing";
import { proto, type SignalDataTypeMap } from "baileys";
import { afterEach, beforeEach, expect, test } from "vitest";
import { hasSavedSession, SessionStore } from "./session-store.ts";

let folder: string;
let store: SessionStore;

beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  store = await SessionStore.open(folder, fakeProtector);
});
afterEach(() => {
  store.close();
  rmSync(folder, { recursive: true });
});

async function reopen(): Promise<void> {
  store.close();
  store = await SessionStore.open(folder, fakeProtector);
}

async function listed(type: keyof SignalDataTypeMap): Promise<unknown[]> {
  const items = [];
  for await (const item of store.keys.list(type)) items.push(item);
  return items;
}

test("a new store has fresh credentials that are not linked", () => {
  expect(store.loadCredentials().me).toBeUndefined();
});

test("credentials and keys survive a restart", async () => {
  const credentials = store.loadCredentials();
  credentials.me = { id: "me@example" };
  store.saveCredentials(credentials);
  await store.keys.set({ session: { a: Buffer.from("one") } });
  await reopen();
  expect(store.loadCredentials()).toEqual(credentials);
  expect(await store.keys.get("session", ["a", "missing"])).toEqual({
    a: Buffer.from("one"),
  });
});

test("nothing secret is readable in the files", async () => {
  const credentials = store.loadCredentials();
  store.saveCredentials(credentials);
  await store.keys.set({ session: { a: Buffer.from("very secret") } });
  const files = readdirSync(folder).map((name) =>
    readFileSync(path.join(folder, name)),
  );
  const onDisk = Buffer.concat(files);
  expect(files.length).toBeGreaterThan(0);
  for (const secret of [
    "very secret",
    Buffer.from("very secret").toString("base64"),
    credentials.advSecretKey,
    "advSecretKey",
  ]) {
    expect(onDisk.includes(secret)).toBe(false);
  }
});

test("a null value deletes the key", async () => {
  await store.keys.set({ session: { a: Buffer.from("1") } });
  await store.keys.set({ session: { a: null } });
  expect(await store.keys.get("session", ["a"])).toEqual({});
});

test("lists one type of key without the others", async () => {
  await store.keys.set({
    "sender-key": { a: Buffer.from("1") },
    "sender-key-memory": { b: { c: true } },
  });
  expect(await listed("sender-key")).toEqual([["a", Buffer.from("1")]]);
  const ids = [];
  for await (const id of store.keys.listIds("sender-key-memory")) ids.push(id);
  expect(ids).toEqual(["b"]);
});

test("sync keys come back in the form Baileys expects", async () => {
  const keyData = Buffer.from("k");
  await store.keys.set({ "app-state-sync-key": { a: { keyData } } });
  const { a } = await store.keys.get("app-state-sync-key", ["a"]);
  expect(a).toBeInstanceOf(proto.Message.AppStateSyncKeyData);
});

test("forgetting the session leaves a store that can link again", async () => {
  store.saveCredentials({
    ...store.loadCredentials(),
    me: { id: "me@example" },
  });
  await store.keys.set({ session: { a: Buffer.from("1") } });
  store.forgetSession();
  expect(store.loadCredentials().me).toBeUndefined();
  expect(await listed("session")).toEqual([]);
  store.saveCredentials({
    ...store.loadCredentials(),
    me: { id: "new@example" },
  });
  await reopen();
  expect(store.loadCredentials().me?.id).toBe("new@example");
});

test("a refused Keychain prompt keeps the session for another try", async () => {
  store.saveCredentials({
    ...store.loadCredentials(),
    me: { id: "me@example" },
  });
  store.close();
  await expect(
    SessionStore.open(folder, refusingProtector),
  ).rejects.toBeInstanceOf(SecretsLockedError);
  store = await SessionStore.open(folder, fakeProtector);
  expect(store.loadCredentials().me?.id).toBe("me@example");
});

test("knows whether a session was saved without unlocking it", () => {
  expect(hasSavedSession(path.join(folder, "missing"))).toBe(false);
  expect(hasSavedSession(folder)).toBe(false);
  store.saveCredentials(store.loadCredentials());
  expect(hasSavedSession(folder)).toBe(true);
  store.forgetSession();
  expect(hasSavedSession(folder)).toBe(false);
});
