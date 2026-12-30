import type { Chat, Message } from "@siftara/core";
import { openDatabase } from "./storage/database/database.ts";
import { MessageStore } from "./storage/message-store/message-store.ts";

/** Fills a folder with messages before the app opens it, as if they had been collected. */
export function saveMessages(
  folder: string,
  messages: readonly (readonly [Message, Chat])[],
): void {
  const db = openDatabase(folder);
  const store = new MessageStore(db);
  for (const [message, chat] of messages) store.save(message, chat);
  db.close();
}
