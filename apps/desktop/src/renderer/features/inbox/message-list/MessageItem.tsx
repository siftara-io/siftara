import type { InboxMessage } from "@shared/window-api.ts";
import { formatTime } from "@/lib/format-time.ts";
import { initials, tone } from "./avatar.ts";
import { MessageText } from "./MessageText.tsx";
import { WhatsAppLinks } from "./WhatsAppLinks.tsx";

export interface MessageActions {
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  /** Whether this is the list of done messages. */
  isDone: boolean;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => void;
  onToggle: (messageId: number) => void;
}

interface Props extends MessageActions {
  message: InboxMessage;
  isSelected: boolean;
}

export function MessageItem({
  message,
  isSelected,
  isDone,
  onSetDone,
  onToggle,
  onOpen,
  onFind,
}: Props) {
  const { chat, sender, sentAt, text, why } = message;
  return (
    <li>
      <input
        type="checkbox"
        aria-label={`Select: ${chat}, ${formatTime(sentAt)}`}
        checked={isSelected}
        onChange={() => {
          onToggle(message.id);
        }}
      />
      <span
        aria-hidden
        className={`avatar tone-${String(tone(chat))} ${sender ? "group" : ""}`}
      >
        {initials(chat)}
      </span>
      <div className="message">
        <p className="origin">
          <strong>{chat}</strong>
          {sender && <span className="quiet">{sender}</span>}
          <time className="quiet">{formatTime(sentAt)}</time>
          <button
            type="button"
            className="secondary"
            aria-label={`${isDone ? "Put back" : "Done"}: ${chat}, ${formatTime(sentAt)}`}
            onClick={() => {
              onSetDone([message.id], !isDone);
            }}
          >
            {isDone ? "Put back" : "Done"}
          </button>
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
