import { expect, test } from "vitest";
import { messageKey, messageSchema, type Message } from "./index.ts";

const ref = {
  source: "whatsapp",
  chatId: "family@example",
  senderId: "aunt@example",
  messageId: "A1",
} as const;

const message: Message = {
  ref,
  senderName: "Aunt Rose",
  sentAt: Date.UTC(2026, 0, 4, 11),
  fromMe: false,
  content: { kind: "text", text: "Family meeting on Sunday at 2 PM." },
  replyToMessageId: null,
  mentionsMe: false,
  repliesToMe: false,
  isRead: false,
};

test("accepts a complete message", () => {
  expect(messageSchema.parse(message)).toEqual(message);
});

test("the same message always has the same key", () => {
  expect(messageKey({ ...ref })).toBe(messageKey(ref));
});

test.each(["chatId", "senderId", "messageId"] as const)(
  "a different %s gives another key",
  (part) => {
    expect(messageKey({ ...ref, [part]: "other" })).not.toBe(messageKey(ref));
  },
);

test("identifiers containing separators cannot be confused with each other", () => {
  const first = messageKey({ ...ref, chatId: 'a","b', senderId: "c" });
  const second = messageKey({ ...ref, chatId: "a", senderId: 'b","c' });
  expect(first).not.toBe(second);
});

test.each([
  { kind: "media", mediaType: "image", caption: "The venue" },
  { kind: "media", mediaType: "voice-note", caption: null },
  { kind: "unsupported", description: "poll" },
  { kind: "undecrypted" },
  { kind: "deleted" },
])("represents $kind content instead of dropping it", (content) => {
  expect(messageSchema.parse({ ...message, content }).content).toEqual(content);
});

test.each([
  ["an empty identifier", { ref: { ...ref, chatId: "" } }],
  ["an unknown source", { ref: { ...ref, source: "pigeon" } }],
  ["a fractional time", { sentAt: 1.5 }],
  ["unknown content", { content: { kind: "hologram" } }],
  ["an unexpected field", { surprise: true }],
])("rejects %s", (_case, change) => {
  expect(messageSchema.safeParse({ ...message, ...change }).success).toBe(
    false,
  );
});

test("validation errors do not repeat message text", () => {
  const content = {
    kind: "text",
    text: "a private sentence",
    extra: "another secret",
  };
  const result = messageSchema.safeParse({
    ...message,
    sentAt: "private time",
    content,
  });
  expect(result.success).toBe(false);
  expect(result.error?.message).not.toMatch(/private|secret/);
});
