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
    onInboxChange: () => undefined,
  });
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  await engine.resume();
  expect(engine.connection.status).toBe("off");
  await engine.connect();
  expect(engine.connection.status).toBe("locked");
  expect(engine.inbox).toMatchObject({ profile: null, unsorted: 0 });
  expect(() => {
    engine.sort();
  }).toThrow();
  expect(() => {
    engine.saveProfile({ name: "", preferences: "Family" });
  }).toThrow();
  for (const id of [1, "1", "whatsapp://send?phone=1"]) {
    expect(() => engine.linkTo(id)).toThrow();
    expect(() => {
      engine.blockSender(id);
    }).toThrow();
    expect(() => engine.searchPhraseOf(id)).toThrow();
  }
  expect(() => {
    engine.unblock("1");
  }).toThrow();
  engine.unblock(1);
  expect(engine.inbox.blocked).toEqual([]);
  for (const ids of [1, [], ["1"], [0], Array(501).fill(1)])
    expect(() => {
      engine.setDone(ids, true);
    }).toThrow();
  expect(() => {
    engine.setDone([1], "yes");
  }).toThrow();
  for (const [id, isPinned] of [
    ["1", true],
    [1, "yes"],
  ])
    expect(() => {
      engine.setPinned(id, isPinned);
    }).toThrow();
  for (const [chatId, isFollowed] of [
    ["", true],
    [1, true],
    ["family@example", "yes"],
  ])
    expect(() => {
      engine.setFollowed(chatId, isFollowed);
    }).toThrow();
  engine.setFollowed("unknown@example", true);
  expect(engine.inbox.groups).toEqual([]);
  expect(() => {
    engine.saveMarkRead({ personal: true });
  }).toThrow();
  engine.saveMarkRead({ personal: false, groups: true });
  expect(engine.inbox.markRead).toEqual({ personal: false, groups: true });
  await engine.close();
});
