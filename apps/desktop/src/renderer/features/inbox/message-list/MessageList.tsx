import type { InboxSection } from "@shared/window-api.ts";
import { MessageItem, type MessageActions } from "./MessageItem.tsx";
import "./message-list.css";

interface Props extends MessageActions {
  section: InboxSection;
  empty: string;
  selectedIds: readonly number[];
}

export function MessageList({
  section: { messages, total },
  empty,
  selectedIds,
  ...actions
}: Props) {
  if (messages.length === 0) return <p className="empty">{empty}</p>;
  return (
    <>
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
      {total > messages.length && (
        <p className="quiet">
          Showing {messages.length} of {total}.
        </p>
      )}
    </>
  );
}
