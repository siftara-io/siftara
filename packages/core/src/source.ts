import type { Chat } from "./chat.ts";
import type { Message, MessageRef, SourceName } from "./message.ts";

export type SourceStatus =
  "disconnected" | "connecting" | "connected" | "needs-linking";

export interface SourceEvents {
  onStatus(status: SourceStatus): void;
  onMessage(message: Message, chat: Chat): void;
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
