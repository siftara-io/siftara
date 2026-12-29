import type {
  Inbox,
  InboxMessage,
  InboxSection,
  UserProfile,
} from "../shared/window-api.ts";
import { ProfileForm } from "./ProfileForm.tsx";

interface Props {
  inbox: Inbox;
  onSort: () => void;
  onOpen: (messageId: number) => void;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

export function InboxView({ inbox, onSort, onOpen, onSaveProfile }: Props) {
  const { profile, personal, sections } = inbox;
  if (!profile)
    return (
      <section>
        <h2>What matters to you?</h2>
        <p>Siftara uses this to choose what to show. It stays on this Mac.</p>
        <ProfileForm profile={null} onSave={onSaveProfile} />
      </section>
    );
  return (
    <>
      <Section title="Personal" section={personal} onOpen={onOpen} />
      <SortingStatus inbox={inbox} onSort={onSort} />
      <Section title="Relevant" section={sections.relevant} onOpen={onOpen} />
      <Section title="Not sure" section={sections.uncertain} onOpen={onOpen} />
      <details>
        <summary>
          Low priority ({String(sections["low-priority"].total)})
        </summary>
        <Messages section={sections["low-priority"]} onOpen={onOpen} />
      </details>
      <details>
        <summary>What matters to you</summary>
        <ProfileForm profile={profile} onSave={onSaveProfile} />
      </details>
    </>
  );
}

function SortingStatus({ inbox, onSort }: Pick<Props, "inbox" | "onSort">) {
  const { isSorting, unsorted, lastRun } = inbox;
  return (
    <section>
      <p role="status">
        {isSorting
          ? `Sorting… ${String(unsorted)} to go. This takes a few seconds each.`
          : `Group messages to sort: ${String(unsorted)}.`}
        {lastRun && ` Last sorted at ${formatTime(lastRun.finishedAt)}.`}
      </p>
      {lastRun?.error && !isSorting && (
        <p role="alert" className="warning">
          {lastRun.error === "model-unavailable"
            ? "Sorting stopped because the model did not answer. Open Ollama, then sort again."
            : "Sorting stopped because of a problem in Siftara. Try again."}
        </p>
      )}
      <button
        type="button"
        onClick={onSort}
        disabled={isSorting || unsorted === 0}
      >
        Sort now
      </button>
    </section>
  );
}

interface MessagesProps extends Pick<Props, "onOpen"> {
  section: InboxSection;
}

function Section({
  title,
  section,
  onOpen,
}: MessagesProps & { title: string }) {
  return (
    <section>
      <h2>
        {title} ({String(section.total)})
      </h2>
      <Messages section={section} onOpen={onOpen} />
    </section>
  );
}

function Messages({ section: { messages, total }, onOpen }: MessagesProps) {
  if (messages.length === 0) return <p>Nothing here.</p>;
  return (
    <>
      <ul className="messages">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} onOpen={onOpen} />
        ))}
      </ul>
      {total > messages.length && (
        <p>Showing the newest {String(messages.length)}.</p>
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
      <p className="origin">
        <strong>{chat}</strong>
        {sender && ` · ${sender}`} · {formatTime(sentAt)}
      </p>
      <p className="text">{text}</p>
      {why && (
        <p className="reason">
          Why ({why.category}): {why.reason}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          onOpen(id);
        }}
      >
        {opensChat
          ? "Open chat in WhatsApp"
          : `Open WhatsApp to find “${chat}”`}
      </button>
    </li>
  );
}

const formatTime = (time: number) =>
  new Date(time).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
