import { countMessages } from "@/lib/count-messages.ts";
import { formatTime } from "@/lib/format-time.ts";
import { Avatar } from "../avatar/Avatar.tsx";
import type { Conversation } from "./conversations.ts";

export interface ConversationActions {
  onOpenChat: (chatId: string) => void;
  /** Whether this is the list of done messages. */
  isDone: boolean;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => void;
  onToggle: (messageIds: readonly number[]) => void;
}

interface Props extends ConversationActions {
  conversation: Conversation;
  selectedIds: readonly number[];
}

export function ConversationItem({
  conversation: { chatId, name, isGroup, messages, latest },
  selectedIds,
  isDone,
  onOpenChat,
  onSetDone,
  onToggle,
}: Props) {
  const ids = messages.map(({ id }) => id);
  const selected = ids.filter((id) => selectedIds.includes(id)).length;
  const about = `${name}, ${countMessages(ids.length)}`;
  return (
    <li>
      <input
        type="checkbox"
        aria-label={`Select: ${about}`}
        checked={selected === ids.length}
        ref={(box) => {
          if (box) box.indeterminate = selected > 0 && selected < ids.length;
        }}
        onChange={() => {
          onToggle(ids);
        }}
      />
      <button
        type="button"
        className="conversation"
        aria-label={`Open: ${about}`}
        onClick={() => {
          onOpenChat(chatId);
        }}
      >
        <Avatar name={name} isGroup={isGroup} />
        <span className="message">
          <span className="origin">
            <strong>{name}</strong>
            {ids.length > 1 && <span className="amount">{ids.length}</span>}
            <time className="quiet">{formatTime(latest.sentAt)}</time>
          </span>
          <span className="preview quiet">
            {latest.sender && `${latest.sender}: `}
            {latest.text}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="secondary"
        aria-label={`${isDone ? "Put back" : "Done"}: ${about}`}
        onClick={() => {
          onSetDone(ids, !isDone);
        }}
      >
        {isDone ? "Put back" : "Done"}
      </button>
    </li>
  );
}
