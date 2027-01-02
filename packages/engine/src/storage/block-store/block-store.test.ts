import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Chat } from "@siftara/core";
import { afterEach, beforeEach, expect, test } from "vitest";
import { inputWith, messageWith } from "../../classify/testing.ts";
import { ContactStore } from "../contact-store/contact-store.ts";
import { openDatabase } from "../database/database.ts";
import { GroupStore } from "../group-store/group-store.ts";
import { MessageStore } from "../message-store/message-store.ts";
import { RunStore } from "../run-store.ts";
import { BlockStore } from "./block-store.ts";

const source = "whatsapp";
const group = inputWith(messageWith("")).chat;
const privateChat: Chat = { ...group, chatId: "joan@lid", type: "private" };

let folder: string;
let db: DatabaseSync;
let blocks: BlockStore;
let runs: RunStore;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  db = openDatabase(folder);
  blocks = new BlockStore(db);
  runs = new RunStore(db);
});
afterEach(() => {
  db.close();
  rmSync(folder, { recursive: true });
});

let sentAt = 0;
function save(chat: Chat, senderId: string) {
  sentAt += 1;
  const ref = {
    source,
    chatId: chat.chatId,
    senderId,
    messageId: String(sentAt),
  } as const;
  new MessageStore(db).save(messageWith("Hello", { ref, sentAt }), chat);
  return ref;
}

test("hides someone everywhere, also what they send later, until unblocked", () => {
  const joan = save(privateChat, "joan@lid");
  save(group, "joan@lid");
  save(group, "peter@lid");
  blocks.block(joan, "Joan");
  blocks.block(joan, "Joan");
  save(privateChat, "joan@lid");
  expect(blocks.all()).toMatchObject([{ name: "Joan" }]);
  expect(runs.countPersonal()).toBe(0);
  expect(runs.countUnsorted()).toBe(1);
  const next = runs.nextUnsorted();
  expect(next?.message.ref.senderId).toBe("peter@lid");
  expect(runs.messagesBefore(next?.id ?? 0, 5)).toEqual([]);

  const groups = new GroupStore(db);
  groups.setFollowed(group.chatId, true);
  expect(runs.countFollowed()).toBe(1);
  groups.setFollowed(group.chatId, false);

  blocks.unblock(blocks.all()[0]?.id ?? 0);
  expect(blocks.all()).toEqual([]);
  expect(runs.countPersonal()).toBe(2);
  expect(runs.countUnsorted()).toBe(2);
});

test("hides messages that were sorted before, but keeps the pinned ones", () => {
  const joan = save(group, "joan@lid");
  const message = runs.nextUnsorted();
  if (!message) throw new Error("Nothing was saved");
  runs.saveLabel(runs.start("small", "1"), message, {
    label: "relevant",
    category: "family",
    reason: "Because",
    confidence: 1,
    decidedBy: "model",
  });
  runs.setPinned(message.id, true);
  expect(runs.countLabelled("relevant")).toBe(1);
  blocks.block(joan, "Joan");
  expect(runs.countLabelled("relevant")).toBe(0);
  expect(runs.countPinned()).toBe(1);
});

test("shows the name from the user's own contacts when there is one", () => {
  blocks.block(save(group, "joan@lid"), "joan 🎉");
  new ContactStore(db).save([{ source, ids: ["joan@lid"], name: "Joan" }]);
  expect(blocks.all()).toMatchObject([{ name: "Joan" }]);
});
