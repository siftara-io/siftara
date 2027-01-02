import type { InboxMessage } from "@shared/window-api.ts";
import { formatTime } from "@/lib/format-time.ts";
import { Avatar } from "../avatar/Avatar.tsx";
import { BlockPerson } from "../block-person/BlockPerson.tsx";
import { MessageText } from "./MessageText.tsx";
import { WhatsAppLinks } from "./WhatsAppLinks.tsx";

export interface MessageActions {
  /** Whether to name the chat, where the page does not. */
  showsChat?: boolean;
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  /** Whether these can be selected and marked as done, and their senders blocked. */
  canBeDone: boolean;
  onDone: (messageIds: readonly number[]) => void;
  onPin: (messageId: number, isPinned: boolean) => void;
  onBlock: (messageId: number) => Promise<void>;
  onToggle: (messageIds: readonly number[]) => void;
}

interface Props extends MessageActions {
  message: InboxMessage;
  isSelected: boolean;
}

export function MessageItem({
  message,
  isSelected,
  canBeDone,
  onDone,
  onPin,
  onBlock,
  showsChat = false,
  onToggle,
  onOpen,
  onFind,
}: Props) {
  const { chat, sender, sentAt, text, why, isPinned } = message;
  const from = sender ?? chat;
  return (
    <li>
      {canBeDone && (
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
          {showsChat && sender && <span className="quiet">{chat}</span>}
          <time className="quiet">{formatTime(sentAt)}</time>
          <button
            type="button"
            className="secondary"
            aria-label={`${isPinned ? "Unpin" : "Pin"}: ${from}, ${formatTime(sentAt)}`}
            onClick={() => {
              onPin(message.id, !isPinned);
            }}
          >
            {isPinned ? "Unpin" : "Pin"}
          </button>
          {canBeDone && (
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
          {canBeDone && message.canBlockSender && (
            <BlockPerson name={from} onBlock={() => onBlock(message.id)} />
          )}
        </div>
      </div>
    </li>
  );
}
