import { useState } from "react";
import { ConnectionView } from "@/features/connection/ConnectionView.tsx";
import { useConnection } from "@/features/connection/use-connection.ts";
import { useInbox } from "@/features/inbox/use-inbox.ts";
import { needsProfile, type View } from "@/features/inbox/views.ts";
import { AppLayout } from "@/layouts/AppLayout.tsx";
import { MessagesPage } from "@/pages/MessagesPage.tsx";
import { ProfilePage } from "@/pages/ProfilePage.tsx";
import { SettingsPage } from "@/pages/SettingsPage.tsx";
import { WelcomePage } from "@/pages/WelcomePage.tsx";

interface Place {
  /** Undefined until the user has chosen. */
  chosen?: View;
  visit: number;
}

export function App() {
  const connection = useConnection();
  const inbox = useInbox();
  const [{ chosen, visit }, setPlace] = useState<Place>({ visit: 0 });
  if (!connection || !inbox) return null;

  const connect = () => void window.siftara.connect();
  if (connection.status === "off") return <WelcomePage onConnect={connect} />;

  const { profile } = inbox;
  const view = chosen ?? (profile ? "personal" : "profile");
  return (
    <AppLayout
      inbox={inbox}
      status={connection.status}
      view={view}
      visit={visit}
      onView={(chosen) => {
        setPlace({ chosen, visit: visit + 1 });
      }}
    >
      <ConnectionView connection={connection} onConnect={connect} />
      {view === "settings" ? (
        <SettingsPage
          markRead={inbox.markRead}
          blocked={inbox.blocked}
          onUnblock={(id) => window.siftara.unblock(id)}
          onSaveMarkRead={(changed) => window.siftara.saveMarkRead(changed)}
        />
      ) : view === "profile" || needsProfile(view, profile) ? (
        <ProfilePage
          profile={profile}
          onSave={(changed) => window.siftara.saveProfile(changed)}
        />
      ) : (
        <MessagesPage
          inbox={inbox}
          view={view}
          onSort={() => void window.siftara.sort()}
          onOpen={(id) => void window.siftara.openInWhatsApp(id)}
          onFind={(id) => window.siftara.findInWhatsApp(id)}
          onSetDone={(ids, isDone) => window.siftara.setDone(ids, isDone)}
          onPin={(id, isPinned) => void window.siftara.setPinned(id, isPinned)}
          onBlock={(id) => window.siftara.blockSender(id)}
          onFollow={(chatId, isFollowed) =>
            window.siftara.setFollowed(chatId, isFollowed)
          }
          onEraseDone={() => window.siftara.eraseDone()}
        />
      )}
    </AppLayout>
  );
}
