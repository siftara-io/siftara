import { useEffect, useState } from "react";
import type { Inbox } from "../shared/window-api.ts";

/** Undefined until the engine has answered. */
export function useInbox(): Inbox | undefined {
  const [inbox, setInbox] = useState<Inbox>();
  useEffect(() => {
    let newest = 0;
    const refresh = () => {
      const request = (newest += 1);
      void window.siftara.getInbox().then((answer) => {
        // Answers can arrive out of order, and an old one must not win.
        if (request === newest) setInbox(answer);
      });
    };
    refresh();
    const stopListening = window.siftara.onInboxChange(refresh);
    return () => {
      newest = -1;
      stopListening();
    };
  }, []);
  return inbox;
}
