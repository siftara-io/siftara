import { PRODUCT_NAME } from "@siftara/core";
import { ConnectionView } from "./ConnectionView.tsx";
import { InboxView } from "./InboxView.tsx";
import { useConnection } from "./use-connection.ts";
import { useInbox } from "./use-inbox.ts";

export function App() {
  const connection = useConnection();
  const inbox = useInbox();
  return (
    <main>
      <h1>{PRODUCT_NAME}</h1>
      {connection && (
        <ConnectionView
          connection={connection}
          onConnect={() => void window.siftara.connect()}
        />
      )}
      {inbox && connection && connection.status !== "off" && (
        <InboxView
          inbox={inbox}
          onSort={() => void window.siftara.sort()}
          onOpen={(id) => void window.siftara.openInWhatsApp(id)}
          onSaveProfile={(profile) => window.siftara.saveProfile(profile)}
        />
      )}
    </main>
  );
}
