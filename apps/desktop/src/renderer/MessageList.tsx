import { useState } from "react";
import type { InboxMessage, InboxSection } from "../shared/window-api.ts";
import { initials, tone } from "./avatar.ts";
import { formatTime } from "./format-time.ts";

/** Longer messages, such as adverts, start folded. */
const LONG_TEXT = 420;

interface Props {
  section: InboxSection;
  empty: string;
  onOpen: (messageId: number) => void;
}

export function MessageList({
  section: { messages, total },
  empty,
  onOpen,
}: Props) {
  if (messages.length === 0) return <p className="empty">{empty}</p>;
  return (
    <>
      <ul className="messages">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} onOpen={onOpen} />
        ))}
      </ul>
      {total > messages.length && (
        <p className="quiet">Showing the newest {messages.length}.</p>
      )}
    </>
  );
}

function MessageItem({
  message,
  onOpen,
}: Pick<Props, "onOpen"> & { message: InboxMessage }) {
  const { id, chat, sender, sentAt, text, why, opensChat } = message;
  return (
    <li>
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
        </p>
        <MessageText text={text} />
        <div className="message-foot">
          {why && (
            <p className="why">
              <span className="category">{why.category}</span> {why.reason}
            </p>
          )}
          <button
            type="button"
            className="link"
            title={
              opensChat
                ? undefined
                : `WhatsApp cannot be opened at this chat. Look for “${chat}” there.`
            }
            onClick={() => {
              onOpen(id);
            }}
          >
            {opensChat ? "Open chat in WhatsApp" : "Open WhatsApp"}
          </button>
        </div>
      </div>
    </li>
  );
}

function MessageText({ text }: Pick<InboxMessage, "text">) {
  const [isOpen, setIsOpen] = useState(false);
  const isLong = text.length > LONG_TEXT;
  return (
    <>
      <p className={isLong && !isOpen ? "text folded" : "text"}>{text}</p>
      {isLong && (
        <button
          type="button"
          className="link"
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          {isOpen ? "Show less" : "Show all"}
        </button>
      )}
    </>
  );
}
