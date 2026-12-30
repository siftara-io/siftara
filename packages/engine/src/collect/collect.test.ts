import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Chat, Message, SourceEvents } from "@siftara/core";
import { expect, onTestFinished, test } from "vitest";
import { collect } from "./collect.ts";
import { openDatabase } from "../storage/database/database.ts";
import { MessageStore } from "../storage/message-store/message-store.ts";

const chat: Chat = {
  source: "whatsapp",
  chatId: "family@example",
  name: null,
  type: "group",
};
const message: Message = {
  ref: {
    source: "whatsapp",
    chatId: chat.chatId,
    senderId: "aunt@example",
    messageId: "A1",
  },
  senderName: "Aunt Rose",
  sentAt: 1,
  fromMe: false,
  content: { kind: "text", text: "Lunch on Sunday?" },
  replyToMessageId: null,
  mentionsMe: false,
  repliesToMe: false,
  isRead: false,
};

test("saves what a source reports", async () => {
  const folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  const db = openDatabase(folder);
  onTestFinished(() => {
    db.close();
    rmSync(folder, { recursive: true });
  });
  const store = new MessageStore(db);
  const statuses: string[] = [];
  const connected: SourceEvents[] = [];
  const start = (events: SourceEvents) => {
    connected.push(events);
    return Promise.resolve();
  };

  let changes = 0;
  await collect(
    { start },
    store,
    (status) => void statuses.push(status),
    () => (changes += 1),
  );
  const [events] = connected;
  events?.onStatus("connected");
  events?.onMessage(message, chat);
  events?.onChat({ ...chat, name: "Family" });
  expect(statuses).toEqual(["connected"]);
  expect(store.find(message.ref)).toEqual(message);
  expect(store.findChat("whatsapp", chat.chatId)?.name).toBe("Family");

  events?.onEdited(message.ref, { kind: "text", text: "Monday" });
  expect(store.find(message.ref)?.content).toMatchObject({ text: "Monday" });
  events?.onDeleted(message.ref);
  expect(store.find(message.ref)?.content).toEqual({ kind: "deleted" });
  expect(changes).toBe(3);
});
