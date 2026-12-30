import type { InboxMessage } from "@shared/window-api.ts";
import { formatTime } from "@/lib/format-time.ts";
import { Avatar } from "../avatar/Avatar.tsx";
import { MessageText } from "./MessageText.tsx";
import { WhatsAppLinks } from "./WhatsAppLinks.tsx";

export interface MessageActions {
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  /** Whether this is the list of done messages, which can only be read. */
  isDone: boolean;
  onDone: (messageIds: readonly number[]) => void;
  onToggle: (messageIds: readonly number[]) => void;
}

interface Props extends MessageActions {
  message: InboxMessage;
  isSelected: boolean;
}

export function MessageItem({
  message,
  isSelected,
  isDone,
  onDone,
  onToggle,
  onOpen,
  onFind,
}: Props) {
  const { chat, sender, sentAt, text, why } = message;
  // The page already names the chat.
  const from = sender ?? chat;
  return (
    <li>
      {!isDone && (
        <input
          type="checkbox"
          aria-label={`Select: ${from}, ${formatTime(sentAt)}`}
          checked={isSelected}
          onChange={() => {
            onToggle([message.id]);
          }}
        />
      )}
      <Avatar name={from} isGroup={false} />
      <div className="message">
        <p className="origin">
          <strong>{from}</strong>
          <time className="quiet">{formatTime(sentAt)}</time>
          {!isDone && (
            <button
              type="button"
              className="secondary"
              aria-label={`Done: ${from}, ${formatTime(sentAt)}`}
              onClick={() => {
                onDone([message.id]);
              }}
            >
              Done
            </button>
          )}
        </p>
        <MessageText text={text} />
        <div className="message-foot">
          {why && (
            <p className="why">
              <span className="category">{why.category}</span> {why.reason}
            </p>
          )}
          <WhatsAppLinks message={message} onOpen={onOpen} onFind={onFind} />
        </div>
      </div>
    </li>
  );
}
