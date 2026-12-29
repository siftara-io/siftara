import type { ConnectionState, Inbox, UserProfile } from "@siftara/engine";

export type {
  ConnectionState,
  Inbox,
  InboxMessage,
  InboxSection,
  UserProfile,
} from "@siftara/engine";

/** Everything the window can ask for. Adding to this list widens what a compromised page could do. */
export interface WindowApi {
  getConnection(): Promise<ConnectionState>;
  /** Connects, or shows a new code to scan. */
  connect(): Promise<void>;
  /** Returns a function that stops listening. */
  onConnection(listener: (state: ConnectionState) => void): () => void;
  getInbox(): Promise<Inbox>;
  /** Starts sorting the messages that have no label yet. */
  sort(): Promise<void>;
  saveProfile(profile: UserProfile): Promise<void>;
  /** Opens WhatsApp's own app, at the chat of this message when that is possible. */
  openInWhatsApp(messageId: number): Promise<void>;
  /** Copies a few words of this message to search for, and opens WhatsApp's own app. */
  findInWhatsApp(messageId: number): Promise<void>;
  /** Takes messages out of the lists, or puts them back. WhatsApp is not told. */
  setDone(messageIds: readonly number[], isDone: boolean): Promise<void>;
  /** Says only that something changed. Returns a function that stops listening. */
  onInboxChange(listener: () => void): () => void;
}

export const channels = {
  getConnection: "siftara:get-connection",
  connect: "siftara:connect",
  connectionChanged: "siftara:connection-changed",
  getInbox: "siftara:get-inbox",
  sort: "siftara:sort",
  saveProfile: "siftara:save-profile",
  openInWhatsApp: "siftara:open-in-whatsapp",
  findInWhatsApp: "siftara:find-in-whatsapp",
  setDone: "siftara:set-done",
  inboxChanged: "siftara:inbox-changed",
} as const;
