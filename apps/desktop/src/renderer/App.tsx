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

export function App() {
  const connection = useConnection();
  const inbox = useInbox();
  const [chosen, setChosen] = useState<View>();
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
      onView={setChosen}
    >
      <ConnectionView connection={connection} onConnect={connect} />
      {view === "settings" ? (
        <SettingsPage
          markRead={inbox.markRead}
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
        />
      )}
    </AppLayout>
  );
}
