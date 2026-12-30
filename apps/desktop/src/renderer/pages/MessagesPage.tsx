import { useState } from "react";
import type { Inbox } from "@shared/window-api.ts";
import {
  DoneNotice,
  type DoneChange,
} from "@/features/inbox/done-notice/DoneNotice.tsx";
import { MessageList } from "@/features/inbox/message-list/MessageList.tsx";
import { SiftBar } from "@/features/inbox/sift-bar/SiftBar.tsx";
import {
  isAboutGroups,
  sectionOf,
  viewText,
  type MessageView,
} from "@/features/inbox/views.ts";

interface Props {
  inbox: Inbox;
  view: MessageView;
  onSort: () => void;
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => Promise<void>;
}

export function MessagesPage({
  inbox,
  view,
  onSort,
  onOpen,
  onFind,
  onSetDone,
}: Props) {
  const [lastChange, setLastChange] = useState<DoneChange>();
  const { title, about, empty } = viewText[view];
  const section = sectionOf(inbox, view);
  const isDoneView = view === "done";
  const setDone = (ids: readonly number[], isDone: boolean) => {
    onSetDone(ids, isDone).then(
      () => {
        setLastChange({ ids, isDone, failed: false });
      },
      () => {
        setLastChange({ ids, isDone, failed: true });
      },
    );
  };
  return (
    <>
      <header>
        <h2>{title}</h2>
        <p>{about}</p>
        {!isDoneView && section.messages.length > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              // Only what is on the screen, so nothing disappears unseen.
              setDone(
                section.messages.map(({ id }) => id),
                true,
              );
            }}
          >
            {section.total > section.messages.length
              ? `Mark these ${String(section.messages.length)} as done`
              : "Mark all as done"}
          </button>
        )}
      </header>
      {isAboutGroups(view) && <SiftBar inbox={inbox} onSort={onSort} />}
      <MessageList
        key={view}
        section={section}
        isDone={isDoneView}
        empty={empty}
        onOpen={onOpen}
        onFind={onFind}
        onSetDone={setDone}
      />
      <DoneNotice
        change={lastChange}
        onUndo={({ ids, isDone }) => {
          setDone(ids, !isDone);
        }}
        onClose={() => {
          setLastChange(undefined);
        }}
      />
    </>
  );
}
