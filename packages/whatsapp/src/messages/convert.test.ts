import { proto, type WAMessage } from "baileys";
import { expect, test } from "vitest";
import { toChat, toMessage } from "./convert.ts";

const me = { id: "256000000001:7@s.whatsapp.net", lid: "900:7@lid" };
const key = {
  remoteJid: "family@g.us",
  participant: "aunt@lid",
  id: "A1",
  fromMe: false,
};
const received = (change: Partial<WAMessage>): WAMessage => ({
  key,
  pushName: "Aunt Rose",
  messageTimestamp: 1_767_000_000,
  message: { conversation: "Lunch on Sunday?" },
  ...change,
});
const convert = (change: Partial<WAMessage>) => toMessage(received(change), me);
const contentOf = (message: proto.IMessage) => convert({ message })?.content;

test("converts a group message", () => {
  expect(convert({})).toEqual({
    ref: {
      source: "whatsapp",
      chatId: "family@g.us",
      senderId: "aunt@lid",
      messageId: "A1",
    },
    senderName: "Aunt Rose",
    sentAt: 1_767_000_000_000,
    fromMe: false,
    content: { kind: "text", text: "Lunch on Sunday?" },
    replyToMessageId: null,
    mentionsMe: false,
    repliesToMe: false,
    isRead: false,
  });
});

test("understands the time in the form the protocol delivers it", () => {
  const encoded = proto.WebMessageInfo.encode(received({})).finish();
  const { messageTimestamp } = proto.WebMessageInfo.decode(encoded);
  expect(typeof messageTimestamp).toBe("object");
  expect(convert({ messageTimestamp: messageTimestamp ?? null })?.sentAt).toBe(
    1_767_000_000_000,
  );
});

test("in a private chat the sender is the other person", () => {
  const converted = convert({
    key: { remoteJid: "friend@lid", participant: "", id: "B1", fromMe: false },
  });
  expect(converted?.ref.senderId).toBe("friend@lid");
});

test("my own messages count as read and always have the same sender", () => {
  const own = { fromMe: true, id: "C1" };
  const inPrivate = convert({ key: { ...own, remoteJid: "friend@lid" } });
  const inGroup = convert({
    key: { ...own, remoteJid: "family@g.us", participant: "900@lid" },
  });
  expect(inPrivate?.isRead).toBe(true);
  expect(inPrivate?.ref.senderId).toBe("256000000001@s.whatsapp.net");
  expect(inGroup?.ref.senderId).toBe(inPrivate?.ref.senderId);
});

test.each([
  [
    "an image",
    { imageMessage: { caption: "The venue" } },
    "image",
    "The venue",
  ],
  ["a video", { videoMessage: {} }, "video", null],
  ["a voice note", { audioMessage: { ptt: true } }, "voice-note", null],
  ["other audio", { audioMessage: {} }, "audio", null],
  ["a sticker", { stickerMessage: {} }, "sticker", null],
  ["a document", { documentMessage: { caption: "" } }, "document", null],
])("describes %s", (_case, message, mediaType, caption) => {
  expect(contentOf(message)).toEqual({ kind: "media", mediaType, caption });
});

test("reads text inside disappearing and view-once messages", () => {
  const message = { extendedTextMessage: { text: "Hello" } };
  const text = { kind: "text", text: "Hello" };
  expect(contentOf({ ephemeralMessage: { message } })).toEqual(text);
  expect(contentOf({ viewOnceMessage: { message } })).toEqual(text);
});

test("shows that something arrived when it cannot be read", () => {
  expect(contentOf({ pollCreationMessage: { name: "Lunch?" } })).toEqual({
    kind: "unsupported",
    description: "poll",
  });
  expect(contentOf({ orderMessage: {} })).toEqual({
    kind: "unsupported",
    description: "message of an unknown type",
  });
  const messageStubType = proto.WebMessageInfo.StubType.CIPHERTEXT;
  expect(convert({ message: null, messageStubType })?.content).toEqual({
    kind: "undecrypted",
  });
});

test("notices replies to me and mentions of me, by either of my addresses", () => {
  const replyTo = (participant: string) =>
    convert({
      message: {
        extendedTextMessage: {
          text: "Yes",
          contextInfo: { stanzaId: "Z9", participant },
        },
      },
    });
  expect(replyTo("900@lid")).toMatchObject({
    replyToMessageId: "Z9",
    repliesToMe: true,
  });
  expect(replyTo("uncle@lid")?.repliesToMe).toBe(false);
  const mention = convert({
    message: {
      imageMessage: {
        contextInfo: { mentionedJid: ["256000000001@s.whatsapp.net"] },
      },
    },
  });
  expect(mention?.mentionsMe).toBe(true);
});

test.each([
  ["a status", { key: { ...key, remoteJid: "status@broadcast" } }],
  ["a channel", { key: { ...key, remoteJid: "news@newsletter" } }],
  ["a group status", { isGroupStatus: true }],
  ["a reaction", { message: { reactionMessage: { text: "👍" } } }],
  ["a poll vote", { message: { pollUpdateMessage: {} } }],
  ["a protocol message", { message: { protocolMessage: {} } }],
  ["a group notice", { message: null }],
])("ignores %s", (_case, change) => {
  expect(convert(change)).toBeUndefined();
});

test.each([
  [
    "a hidden number that is also given",
    { remoteJid: "friend@lid", remoteJidAlt: "256000000002@s.whatsapp.net" },
    "256000000002",
  ],
  [
    "a plain number",
    { remoteJid: "256000000002@s.whatsapp.net" },
    "256000000002",
  ],
  ["a hidden number", { remoteJid: "friend@lid" }, undefined],
  [
    "my own message, where the second address can be mine",
    {
      remoteJid: "friend@lid",
      remoteJidAlt: "256000000001@s.whatsapp.net",
      fromMe: true,
    },
    undefined,
  ],
])("keeps a private message from %s", (_case, address, phone) => {
  const key = { id: "P1", ...address };
  const received = {
    key,
    message: { conversation: "Hello" },
    pushName: "Joan",
  };
  const message = toMessage(received, me);
  if (!message) throw new Error("The message was not kept");
  expect(message.content).toEqual({ kind: "text", text: "Hello" });
  const chat = toChat(message, key);
  expect(chat.type).toBe("private");
  expect(chat.phone).toBe(phone);
});
