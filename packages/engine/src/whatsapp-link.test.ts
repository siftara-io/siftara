import type { Chat } from "@siftara/core";
import { expect, test } from "vitest";
import { whatsAppLink } from "./whatsapp-link.ts";

const chat: Chat = {
  source: "whatsapp",
  chatId: "friend@lid",
  name: "Joan",
  type: "private",
};

test("opens a private chat by its number, without any text", () => {
  expect(whatsAppLink({ ...chat, phone: "256000000002" })).toBe(
    "whatsapp://send?phone=256000000002",
  );
});

test.each<[string, Chat]>([
  ["a group", { ...chat, type: "group", phone: "256000000002" }],
  ["a chat with an unknown number", chat],
])("opens only the app for %s", (_case, other) => {
  expect(whatsAppLink(other)).toBe("whatsapp://");
});
