import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Chat } from "@siftara/core";
import { afterEach, beforeEach, expect, test } from "vitest";
import { inputWith, messageWith } from "../../classify/testing.ts";
import { openDatabase } from "../database/database.ts";
import { MessageStore } from "../message-store/message-store.ts";
import { RunStore } from "../run-store.ts";
import { ContactStore } from "./contact-store.ts";

const PHONE = "256000000002@example";
const source = "whatsapp";
const group = inputWith(messageWith("")).chat;
const friend: Chat = {
  ...group,
  chatId: "friend@lid",
  name: "joan 🎉",
  type: "private",
};

let folder: string;
let db: DatabaseSync;
let contacts: ContactStore;
let runs: RunStore;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  db = openDatabase(folder);
  contacts = new ContactStore(db);
  runs = new RunStore(db);
  const messages = new MessageStore(db);
  for (const chat of [friend, group])
    messages.save(
      messageWith("Hello", {
        senderName: "joan 🎉",
        ref: {
          source,
          chatId: chat.chatId,
          senderId: "friend@lid",
          messageId: "A",
        },
      }),
      chat,
    );
});
afterEach(() => {
  db.close();
  rmSync(folder, { recursive: true });
});

/** The names shown for the private chat, and for the sender and name of the group. */
const names = () => [
  runs.personal(1)[0]?.chat.name,
  runs.nextUnsorted()?.message.senderName,
  runs.nextUnsorted()?.chat.name,
];

test("the saved name comes first, and follows changes until it is removed", () => {
  expect(names()).toEqual(["joan 🎉", "joan 🎉", group.name]);
  const ids = [PHONE, "friend@lid"];
  contacts.save([{ source, ids, name: "Joan" }]);
  expect(names()).toEqual(["Joan", "Joan", group.name]);
  contacts.save([{ source, ids, name: "Joan Work" }]);
  expect(names()).toEqual(["Joan Work", "Joan Work", group.name]);
  contacts.save([{ source, ids, name: null }]);
  expect(names()).toEqual(["joan 🎉", "joan 🎉", group.name]);
});

test("a name saved for a phone number is found once the addresses are joined", () => {
  contacts.join(source, "friend@lid", PHONE);
  contacts.save([{ source, ids: [PHONE], name: "Joan" }]);
  expect(names()[0]).toBe("joan 🎉");
  contacts.join(source, "friend@lid", PHONE);
  expect(names()[0]).toBe("Joan");
});
