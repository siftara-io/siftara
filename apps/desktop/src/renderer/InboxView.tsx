import { useState } from "react";
import type { Inbox, UserProfile } from "../shared/window-api.ts";
import { DoneNotice, type DoneChange } from "./DoneNotice.tsx";
import { MessageList } from "./MessageList.tsx";
import { ProfileForm } from "./ProfileForm.tsx";
import { SiftBar } from "./SiftBar.tsx";
import { sectionOf, viewText, type View } from "./views.ts";

interface Props {
  inbox: Inbox;
  view: View;
  onSort: () => void;
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => Promise<void>;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

export function InboxView({
  inbox,
  view,
  onSort,
  onOpen,
  onFind,
  onSetDone,
  onSaveProfile,
}: Props) {
  const [lastChange, setLastChange] = useState<DoneChange>();
  const { profile } = inbox;
  const isAboutGroups = view !== "personal" && view !== "done";
  // Groups cannot be sorted before this is known. Personal messages need no sorting.
  if (view === "profile" || (isAboutGroups && !profile))
    return (
      <>
        <header>
          <h2>What matters to you?</h2>
          <p>
            Siftara uses this to choose which group messages to show. It stays
            on this Mac.
          </p>
        </header>
        <ProfileForm profile={profile} onSave={onSaveProfile} />
      </>
    );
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
      {isAboutGroups && <SiftBar inbox={inbox} onSort={onSort} />}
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
