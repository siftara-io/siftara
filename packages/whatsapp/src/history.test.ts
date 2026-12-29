import { EventEmitter } from "node:events";
import type { Chat, Message, SourceEvents } from "@siftara/core";
import type { WASocket } from "baileys";
import { expect, test } from "vitest";
import { reportHistory } from "./history.ts";

const me = { id: "256000000001@s.whatsapp.net", lid: "900@lid" };
const HOUR = 60 * 60;
const hoursAgo = (hours: number) =>
  Math.floor(Date.now() / 1000) - hours * HOUR;
const said = (text: string, key: object, more: object = {}) => ({
  key: { id: text, ...key },
  message: { conversation: text },
  messageTimestamp: hoursAgo(1),
  ...more,
});

function receive(...parts: object[]): [Message, Chat][] {
  const saved: [Message, Chat][] = [];
  const ev = new EventEmitter();
  const events: Partial<SourceEvents> = {
    onMessage: (message, chat) => void saved.push([message, chat]),
  };
  reportHistory(
    ev as unknown as WASocket["ev"],
    () => me,
    events as SourceEvents,
  );
  for (const part of parts)
    ev.emit("messaging-history.set", {
      chats: [],
      contacts: [],
      messages: [],
      ...part,
    });
  return saved;
}

test("keeps three days and throws older messages away", () => {
  const group = { remoteJid: "family@g.us", participant: "aunt@lid" };
  const saved = receive({
    messages: [
      said("recent", group, { messageTimestamp: hoursAgo(71) }),
      said("old", group, { messageTimestamp: hoursAgo(73) }),
      said("undated", group, { messageTimestamp: null }),
    ],
  });
  expect(saved.map(([{ ref }]) => ref.messageId)).toEqual(["recent"]);
});

test("a private chat gets the address that new messages use, its name and number", () => {
  const phone = "256000000002";
  const chats = [
    { id: `${phone}@s.whatsapp.net`, lidJid: "friend@lid", name: "Joan" },
  ];
  const messages = [said("Hello", { remoteJid: `${phone}@s.whatsapp.net` })];
  const [[message, chat] = []] = receive({ chats }, { messages });
  expect(message?.ref).toMatchObject({
    chatId: "friend@lid",
    senderId: "friend@lid",
  });
  expect(chat).toEqual({
    source: "whatsapp",
    chatId: "friend@lid",
    name: "Joan",
    type: "private",
    phone,
  });
});

test("a group message gets its sender and their name", () => {
  const saved = receive(
    { contacts: [{ id: "aunt@lid", notify: "Aunt Rose" }] },
    {
      chats: [{ id: "family@g.us", name: "Family Group" }],
      messages: [
        said(
          "Lunch?",
          { remoteJid: "family@g.us" },
          { participant: "aunt@lid" },
        ),
      ],
    },
  );
  expect(saved).toMatchObject([
    [
      { senderName: "Aunt Rose", ref: { senderId: "aunt@lid" } },
      { name: "Family Group", type: "group" },
    ],
  ]);
  expect(saved[0]?.[1]).not.toHaveProperty("phone");
});

test("ignores statuses and channels", () => {
  const messages = ["status@broadcast", "news@newsletter"].map((remoteJid) =>
    said(remoteJid, { remoteJid, participant: "aunt@lid" }),
  );
  expect(receive({ messages })).toEqual([]);
});
