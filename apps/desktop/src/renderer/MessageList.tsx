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
  onFind: (messageId: number) => Promise<void>;
  /** Whether this is the list of done messages. */
  isDone: boolean;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => void;
}

export function MessageList({
  section: { messages, total },
  empty,
  ...actions
}: Props) {
  if (messages.length === 0) return <p className="empty">{empty}</p>;
  return (
    <>
      <ul className="messages">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} {...actions} />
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

type ItemProps = Omit<Props, "section" | "empty"> & { message: InboxMessage };

function MessageItem({
  message,
  isDone,
  onSetDone,
  onOpen,
  onFind,
}: ItemProps) {
  const { chat, sender, sentAt, text, why } = message;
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

/** WhatsApp has no link to a message or a group, so searching is the only way to reach those. */
function WhatsAppLinks({
  message: { id, chat, opensChat, canBeFound },
  onOpen,
  onFind,
}: Pick<ItemProps, "message" | "onOpen" | "onFind">) {
  const [result, setResult] = useState("");
  const find = () => {
    onFind(id).then(
      () => {
        setResult("Copied. In WhatsApp, press ⌘F, then ⌘V.");
      },
      () => {
        setResult("WhatsApp could not be opened.");
      },
    );
  };
  return (
    <>
      <div className="links">
        {(opensChat || !canBeFound) && (
          <button
            type="button"
            className="link"
            title={opensChat ? undefined : `Look for “${chat}” there.`}
            onClick={() => {
              onOpen(id);
            }}
          >
            {opensChat ? "Open chat in WhatsApp" : "Open WhatsApp"}
          </button>
        )}
        {canBeFound && (
          <button
            type="button"
            className="link"
            title="Copies the first words of this message, to paste into WhatsApp’s search."
            onClick={find}
          >
            Find in WhatsApp
          </button>
        )}
      </div>
      <p role="status" className="quiet">
        {result}
      </p>
    </>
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
