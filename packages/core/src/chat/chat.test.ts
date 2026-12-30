import { expect, test } from "vitest";
import { chatPreferenceSchema, chatSchema } from "../index.ts";

const chat = {
  source: "whatsapp",
  chatId: "family@example",
  name: "Family Group",
  type: "group",
};

test("accepts private and group chats only", () => {
  expect(chatSchema.parse(chat)).toEqual(chat);
  expect(chatSchema.safeParse({ ...chat, type: "private" }).success).toBe(true);
  expect(chatSchema.safeParse({ ...chat, type: "channel" }).success).toBe(
    false,
  );
});

test("a chat can be left to the classifier, always relevant or ignored", () => {
  expect(chatPreferenceSchema.options).toEqual([
    "automatic",
    "always-relevant",
    "ignored",
  ]);
});
