import { useState } from "react";
import { ConnectionView } from "./ConnectionView.tsx";
import { InboxView } from "./InboxView.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { useConnection } from "./use-connection.ts";
import { useInbox } from "./use-inbox.ts";
import type { View } from "./views.ts";
import { Welcome } from "./Welcome.tsx";

export function App() {
  const connection = useConnection();
  const inbox = useInbox();
  const [chosen, setChosen] = useState<View>();
  if (!connection || !inbox) return null;

  const connect = () => void window.siftara.connect();
  if (connection.status === "off") return <Welcome onConnect={connect} />;

  const view = chosen ?? (inbox.profile ? "personal" : "profile");
  return (
    <div className="app">
      <Sidebar
        inbox={inbox}
        status={connection.status}
        view={view}
        onView={setChosen}
      />
      {/* A new element for each view, so that it starts at the top. */}
      <main key={view} className="panel">
        <ConnectionView connection={connection} onConnect={connect} />
        <InboxView
          inbox={inbox}
          view={view}
          onSort={() => void window.siftara.sort()}
          onOpen={(id) => void window.siftara.openInWhatsApp(id)}
          onFind={(id) => window.siftara.findInWhatsApp(id)}
          onSetDone={(ids, isDone) => window.siftara.setDone(ids, isDone)}
          onSaveProfile={(profile) => window.siftara.saveProfile(profile)}
        />
      </main>
    </div>
  );
}
