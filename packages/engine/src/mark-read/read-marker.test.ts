import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Chat, MessageRef } from "@siftara/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { inputWith, messageWith } from "../classify/testing.ts";
import { openDatabase } from "../storage/database/database.ts";
import { MessageStore } from "../storage/message-store/message-store.ts";
import { ReadRequestStore } from "../storage/read-request-store.ts";
import { RunStore } from "../storage/run-store.ts";
import { ReadMarker, RETRY_MS, UNDO_MS } from "./read-marker.ts";

const group = inputWith(messageWith("")).chat;
const friend: Chat = { ...group, chatId: "friend@example", type: "private" };
const GROUP_MESSAGE = 1;
const PERSONAL_MESSAGE = 2;
const OWN_MESSAGE = 3;

let folder: string;
let db: DatabaseSync;
let messages: MessageStore;
let runs: RunStore;
let requests: ReadRequestStore;
let marker: ReadMarker;
let isConnected: boolean;
const send = vi.fn<(refs: readonly MessageRef[]) => Promise<void>>();

const refIn = (chat: Chat, messageId: string): MessageRef => ({
  ...messageWith("").ref,
  chatId: chat.chatId,
  messageId,
});
const setDone = (ids: number[], isDone: boolean) => {
  runs.setDone(ids, isDone);
  marker.setDone(ids, isDone);
};
const sent = () =>
  send.mock.calls.map(([refs]) => refs.map(({ messageId }) => messageId));

beforeEach(() => {
  vi.useFakeTimers();
  send.mockReset().mockResolvedValue();
  isConnected = true;
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  db = openDatabase(folder);
  messages = new MessageStore(db);
  runs = new RunStore(db);
  requests = new ReadRequestStore(db);
  marker = new ReadMarker(requests, () => isConnected, send);
  messages.save(messageWith("Lunch?", { ref: refIn(group, "G") }), group);
  messages.save(messageWith("Hello", { ref: refIn(friend, "P") }), friend);
  messages.save(
    messageWith("Mine", { ref: refIn(friend, "M"), fromMe: true }),
    friend,
  );
});
afterEach(() => {
  marker.stop();
  vi.useRealTimers();
  db.close();
  rmSync(folder, { recursive: true });
});

test("marks exactly the done messages as read, once undoing is over", async () => {
  messages.save(messageWith("Unseen", { ref: refIn(group, "N") }), group);
  setDone([GROUP_MESSAGE, PERSONAL_MESSAGE, OWN_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS - 1);
  expect(send).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(send).toHaveBeenCalledExactlyOnceWith([
    refIn(group, "G"),
    refIn(friend, "P"),
  ]);
  await vi.advanceTimersByTimeAsync(RETRY_MS * 2);
  expect(send).toHaveBeenCalledOnce();
});

test("leaves alone what was put back, or changed by its sender, in time", async () => {
  setDone([GROUP_MESSAGE, PERSONAL_MESSAGE], true);
  setDone([GROUP_MESSAGE], false);
  messages.edit(refIn(friend, "P"), { kind: "text", text: "Hello again" });
  await vi.advanceTimersByTimeAsync(UNDO_MS * 2);
  expect(send).not.toHaveBeenCalled();
});

test("each message gets its own time to be undone", async () => {
  setDone([GROUP_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS / 2);
  setDone([PERSONAL_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS / 2);
  expect(sent()).toEqual([["G"]]);
  await vi.advanceTimersByTimeAsync(UNDO_MS / 2);
  expect(sent()).toEqual([["G"], ["P"]]);
});

test("waits for WhatsApp, even when the app was restarted meanwhile", async () => {
  isConnected = false;
  setDone([GROUP_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS * 2);
  expect(send).not.toHaveBeenCalled();
  marker.stop();

  marker = new ReadMarker(requests, () => isConnected, send);
  isConnected = true;
  marker.resume();
  await vi.advanceTimersByTimeAsync(0);
  expect(sent()).toEqual([["G"]]);
});

test("tries again after a failure", async () => {
  send.mockRejectedValueOnce(new Error("connection lost"));
  setDone([GROUP_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS + RETRY_MS);
  expect(sent()).toEqual([["G"], ["G"]]);
});

test("is on at first, and can be off for personal messages or groups", async () => {
  expect(requests.settings).toEqual({ personal: true, groups: true });
  marker.saveSettings({ personal: false, groups: true });
  expect(requests.settings).toEqual({ personal: false, groups: true });
  setDone([GROUP_MESSAGE, PERSONAL_MESSAGE], true);
  await vi.advanceTimersByTimeAsync(UNDO_MS);
  expect(sent()).toEqual([["G"]]);

  // Turning it on again is not permission for what was done while it was off.
  marker.saveSettings({ personal: true, groups: true });
  await vi.advanceTimersByTimeAsync(UNDO_MS);
  expect(send).toHaveBeenCalledOnce();
});

test("turning it off also stops what is still waiting", async () => {
  setDone([GROUP_MESSAGE], true);
  marker.saveSettings({ personal: true, groups: false });
  await vi.advanceTimersByTimeAsync(UNDO_MS);
  expect(send).not.toHaveBeenCalled();
});
