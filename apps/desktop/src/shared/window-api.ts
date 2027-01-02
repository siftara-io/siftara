import type {
  ConnectionState,
  Inbox,
  MarkReadSettings,
  UserProfile,
} from "@siftara/engine";

export type {
  BlockedPerson,
  ConnectionState,
  GroupChoice,
  Inbox,
  InboxMessage,
  InboxSection,
  MarkReadSettings,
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
  /** Takes messages out of the lists, or puts them back. The done ones are then marked as read in WhatsApp, unless that is off. */
  setDone(messageIds: readonly number[], isDone: boolean): Promise<void>;
  /** Keeps a message in the list of pinned ones, or stops doing so. */
  setPinned(messageId: number, isPinned: boolean): Promise<void>;
  /** Shows everything from a group without sorting it, or stops doing so. */
  setFollowed(chatId: string, isFollowed: boolean): Promise<void>;
  /** Hides everything from the sender of this message, in Siftara only. */
  blockSender(messageId: number): Promise<void>;
  unblock(personId: number): Promise<void>;
  /** Erases the done messages from this Mac for good. It changes nothing in WhatsApp. */
  eraseDone(): Promise<void>;
  /** Whether marking as done also marks as read in WhatsApp. */
  saveMarkRead(settings: MarkReadSettings): Promise<void>;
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
  setPinned: "siftara:set-pinned",
  setFollowed: "siftara:set-followed",
  blockSender: "siftara:block-sender",
  unblock: "siftara:unblock",
  eraseDone: "siftara:erase-done",
  saveMarkRead: "siftara:save-mark-read",
  inboxChanged: "siftara:inbox-changed",
} as const;
