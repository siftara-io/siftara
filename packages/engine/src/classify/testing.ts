import type { Message, MessageContent } from "@siftara/core";
import type { ClassificationInput } from "./input.ts";

export function messageWith(
  content: MessageContent | string,
  change: Partial<Message> = {},
): Message {
  return {
    ref: {
      source: "whatsapp",
      chatId: "family@example",
      senderId: "aunt@example",
      messageId: "A1",
    },
    senderName: "Aunt Rose",
    sentAt: 1,
    fromMe: false,
    content:
      typeof content === "string" ? { kind: "text", text: content } : content,
    replyToMessageId: null,
    mentionsMe: false,
    repliesToMe: false,
    isRead: false,
    ...change,
  };
}

export function inputWith(
  message: Message,
  change: Partial<ClassificationInput> = {},
): ClassificationInput {
  return {
    message,
    chat: {
      source: "whatsapp",
      chatId: "family@example",
      name: "Family Group",
      type: "group",
    },
    chatPreference: "automatic",
    before: [],
    user: { name: "Daniel", preferences: "Family plans" },
    ...change,
  };
}
