import type { InboxMessage } from "@shared/window-api.ts";
import { MessageItem, type MessageActions } from "./MessageItem.tsx";
import "./message-list.css";

interface Props extends MessageActions {
  messages: readonly InboxMessage[];
  selectedIds: readonly number[];
}

export function MessageList({ messages, selectedIds, ...actions }: Props) {
  return (
    <ul className="messages">
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          isSelected={selectedIds.includes(message.id)}
          {...actions}
        />
      ))}
    </ul>
  );
}
