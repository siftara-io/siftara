import type { Chat } from "../chat/chat.ts";
import type { Contact } from "../contact/contact.ts";
import type {
  Message,
  MessageContent,
  MessageRef,
  SourceName,
} from "../message/message.ts";

/** Leaves out the sender, because a group admin can delete messages from others. */
export type DeletedMessageRef = Omit<MessageRef, "senderId">;

export type SourceStatus =
  "disconnected" | "connecting" | "connected" | "needs-linking";

export interface SourceEvents {
  onStatus(status: SourceStatus): void;
  onMessage(message: Message, chat: Chat): void;
  onEdited(ref: MessageRef, content: MessageContent): void;
  onDeleted(ref: DeletedMessageRef): void;
  /** Something about the chat itself became known or changed, such as its name. */
  onChat(chat: Chat): void;
  /** Contacts that the user saved, renamed or removed. */
  onContacts(contacts: readonly Contact[]): void;
  /** One person turned out to have both of these addresses. */
  onSameContact(source: SourceName, id: string, otherId: string): void;
  /** The message was read somewhere else, such as on the phone. */
  onRead(ref: MessageRef): void;
}

/**
 * What a source can do besides receiving messages. A source supports an action by providing it.
 * Sending, replying and deleting are deliberately absent: see docs/security/permissions.md.
 */
export interface SourceActions {
  markRead?(refs: readonly MessageRef[]): Promise<void>;
}

export interface MessageSource {
  readonly name: SourceName;
  readonly actions: SourceActions;
  start(events: SourceEvents): Promise<void>;
  stop(): Promise<void>;
}
