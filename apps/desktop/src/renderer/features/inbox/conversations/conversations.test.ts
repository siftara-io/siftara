import { expect, test } from "vitest";
import { message } from "@/test/fixtures.ts";
import { toConversations } from "./conversations.ts";

test("puts the messages of a chat together, even when two chats share a name", () => {
  const list = [
    { ...message, id: 1, chatId: "a", chat: "Grace" },
    { ...message, id: 2, chatId: "b", chat: "Grace" },
    { ...message, id: 3, chatId: "a", chat: "Grace" },
  ];
  expect(
    toConversations(list).map(({ chatId, latest, messages }) => [
      chatId,
      latest.id,
      messages.map(({ id }) => id),
    ]),
  ).toEqual([
    ["a", 1, [1, 3]],
    ["b", 2, [2]],
  ]);
  expect(toConversations([])).toEqual([]);
});
