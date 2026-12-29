import type { SQLOutputValue } from "node:sqlite";
import {
  chatSchema,
  messageSchema,
  type Chat,
  type Message,
} from "@siftara/core";

export type Row = Record<string, SQLOutputValue>;

export function toChat(row: Row): Chat {
  return chatSchema.parse({
    source: row["source"],
    chatId: row["chat_id"],
    name: row["name"],
    type: row["type"],
    phone: row["phone"] ?? undefined,
  });
}

export function toMessage(row: Row): Message {
  return messageSchema.parse({
    ref: {
      source: row["source"],
      chatId: row["chat_id"],
      senderId: row["sender_id"],
      messageId: row["external_id"],
    },
    senderName: row["sender_name"],
    sentAt: row["sent_at"],
    fromMe: row["from_me"] === 1,
    content: JSON.parse(String(row["content"])) as unknown,
    replyToMessageId: row["reply_to_external_id"],
    mentionsMe: row["mentions_me"] === 1,
    repliesToMe: row["replies_to_me"] === 1,
    isRead: row["is_read"] === 1,
  });
}
