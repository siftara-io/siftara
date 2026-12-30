import type { InboxMessage } from "@shared/window-api.ts";

/** The messages of one person or group that are in one list. */
export interface Conversation {
  chatId: string;
  name: string;
  isGroup: boolean;
  /** In the order of the list. */
  messages: readonly InboxMessage[];
  latest: InboxMessage;
}

/** The chat of the first message comes first. */
export function toConversations(
  messages: readonly InboxMessage[],
): Conversation[] {
  const chats = Map.groupBy(messages, ({ chatId }) => chatId);
  return [...chats].flatMap(([chatId, messages]) => {
    const [latest] = messages;
    if (!latest) return [];
    const { chat: name, isGroup } = latest;
    return { chatId, name, isGroup, messages, latest };
  });
}
