import { useEffect, useState } from "react";
import type { ConnectionState } from "../shared/window-api.ts";

/** Undefined until the engine has answered. */
export function useConnection(): ConnectionState | undefined {
  const [connection, setConnection] = useState<ConnectionState>();
  useEffect(() => {
    let changed = false;
    const stopListening = window.siftara.onConnection((state) => {
      changed = true;
      setConnection(state);
    });
    void window.siftara.getConnection().then((state) => {
      // A change that arrived in the meantime is newer than this answer.
      if (!changed) setConnection(state);
    });
    return stopListening;
  }, []);
  return connection;
}
