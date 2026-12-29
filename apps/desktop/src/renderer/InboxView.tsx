import type { Inbox, UserProfile } from "../shared/window-api.ts";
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
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

export function InboxView({
  inbox,
  view,
  onSort,
  onOpen,
  onFind,
  onSaveProfile,
}: Props) {
  const { profile } = inbox;
  // Groups cannot be sorted before this is known. Personal messages need no sorting.
  if (view === "profile" || (view !== "personal" && !profile))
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
  return (
    <>
      <header>
        <h2>{title}</h2>
        <p>{about}</p>
      </header>
      {view !== "personal" && <SiftBar inbox={inbox} onSort={onSort} />}
      <MessageList
        key={view}
        section={sectionOf(inbox, view)}
        empty={empty}
        onOpen={onOpen}
        onFind={onFind}
      />
    </>
  );
}
