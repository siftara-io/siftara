import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Chat, Message } from "@siftara/core";
import { afterEach, beforeEach, expect, test } from "vitest";
import { openDatabase } from "../database/database.ts";
import { MessageStore } from "./message-store.ts";

const chat: Chat = {
  source: "whatsapp",
  chatId: "family@example",
  name: "Family Group",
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
  sentAt: Date.UTC(2026, 0, 4, 11),
  fromMe: false,
  content: { kind: "text", text: "Family meeting on Sunday at 2 PM." },
  replyToMessageId: "A0",
  mentionsMe: true,
  repliesToMe: false,
  isRead: false,
};

let folder: string;
let db: DatabaseSync;
let store: MessageStore;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "siftara-"));
  db = openDatabase(folder);
  store = new MessageStore(db);
});
afterEach(() => {
  db.close();
  rmSync(folder, { recursive: true });
});

const count = (table: string) =>
  db.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.["n"];

test("returns a message exactly as it was saved, even after a restart", () => {
  store.save(message, chat);
  db.close();
  db = openDatabase(folder);
  store = new MessageStore(db);
  expect(store.find(message.ref)).toEqual(message);
  expect(store.findChat(chat.source, chat.chatId)).toEqual(chat);
});

test("keeps the details of content it cannot read", () => {
  const voiceNote: Message = {
    ...message,
    senderName: null,
    replyToMessageId: null,
    content: { kind: "media", mediaType: "voice-note", caption: null },
  };
  store.save(voiceNote, chat);
  expect(store.find(voiceNote.ref)).toEqual(voiceNote);
});

test("saving the same message twice leaves one row, as first saved", () => {
  expect(store.save(message, chat)).toBe(true);
  expect(store.save({ ...message, isRead: true }, chat)).toBe(false);
  expect(count("messages")).toBe(1);
  expect(store.find(message.ref)).toEqual(message);
});

test("the same message ID from another sender is a different message", () => {
  store.save(message, chat);
  store.save(
    { ...message, ref: { ...message.ref, senderId: "uncle@example" } },
    chat,
  );
  expect(count("messages")).toBe(2);
});

test("follows a renamed chat, but keeps the name when none is given", () => {
  store.save(message, chat);
  store.save(message, { ...chat, name: "Family" });
  store.save(message, { ...chat, name: null });
  expect(store.findChat(chat.source, chat.chatId)?.name).toBe("Family");
});

test("refuses a message filed under the wrong chat", () => {
  expect(() =>
    store.save(message, { ...chat, chatId: "work@example" }),
  ).toThrow(/chat/);
  expect(count("chats")).toBe(0);
});

test("returns nothing for an unknown message or chat", () => {
  expect(store.find(message.ref)).toBeUndefined();
  expect(store.findChat("whatsapp", "nobody")).toBeUndefined();
});

test("deleting a message deletes everything derived from its text", () => {
  store.save(message, chat);
  db.exec(`
    INSERT INTO runs (id, started_at, model, prompt_version) VALUES (1, 1, 'm', '1');
    INSERT INTO classifications VALUES (1, 1, 1, 'relevant', 'family', 'A meeting', 0.9, 'model');
    INSERT INTO corrections VALUES (1, 'uncertain', 1);
    INSERT INTO read_requests (message_id, requested_at, status) VALUES (1, 1, 'pending');
    DELETE FROM messages;
  `);
  expect(
    ["classifications", "corrections", "read_requests"].map(count),
  ).toEqual([0, 0, 0]);
});

const text = (value: string) => ({ kind: "text", text: value }) as const;
const label = () => {
  db.exec(`
    INSERT INTO runs (id, started_at, model, prompt_version) VALUES (1, 1, 'm', '1');
    INSERT INTO classifications VALUES (1, 1, 1, 'relevant', 'family', 'A meeting', 0.9, 'model');
  `);
};

test("an edit replaces the text and asks for a new label", () => {
  store.save(message, chat);
  label();
  expect(store.edit(message.ref, text("Now at 3 PM."))).toBe(true);
  expect(store.find(message.ref)?.content).toEqual(text("Now at 3 PM."));
  expect(count("classifications")).toBe(0);
});

test("nobody can edit a message from someone else", () => {
  store.save(message, chat);
  label();
  const ref = { ...message.ref, senderId: "uncle@example" };
  expect(store.edit(ref, text("Cancelled"))).toBe(false);
  expect(store.find(message.ref)).toEqual(message);
  expect(count("classifications")).toBe(1);
});

test("a deleted message loses its text for good but stays listed", () => {
  store.save(message, chat);
  label();
  expect(store.markDeleted(message.ref)).toBe(true);
  expect(store.edit(message.ref, text("Late edit"))).toBe(false);
  expect(store.save(message, chat)).toBe(false);
  expect(store.find(message.ref)?.content).toEqual({ kind: "deleted" });
  expect(count("classifications")).toBe(0);
});

test("a message that could not be decrypted gets its content once it arrives", () => {
  const undecrypted: Message = {
    ...message,
    content: { kind: "undecrypted" },
    replyToMessageId: null,
    mentionsMe: false,
  };
  store.save(undecrypted, chat);
  expect(store.save(undecrypted, chat)).toBe(false);
  expect(store.save(message, chat)).toBe(true);
  expect(store.save(undecrypted, chat)).toBe(false);
  expect(store.find(message.ref)).toEqual(message);
});
