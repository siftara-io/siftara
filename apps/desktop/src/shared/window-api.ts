import type { ConnectionState } from "@siftara/engine";

export type { ConnectionState };

/** Everything the window can ask for. Adding to this list widens what a compromised page could do. */
export interface WindowApi {
  getConnection(): Promise<ConnectionState>;
  /** Connects, or shows a new code to scan. */
  connect(): Promise<void>;
  /** Returns a function that stops listening. */
  onConnection(listener: (state: ConnectionState) => void): () => void;
}

export const channels = {
  getConnection: "siftara:get-connection",
  connect: "siftara:connect",
  connectionChanged: "siftara:connection-changed",
} as const;
