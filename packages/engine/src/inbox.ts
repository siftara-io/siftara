import type { Category, Label } from "@siftara/core";
import type { UserProfile } from "./classify/input.ts";
import { readableText } from "./readable-text.ts";
import type { ProfileStore } from "./storage/profile-store.ts";
import type {
  FinishedRun,
  RunStore,
  SortedMessage,
} from "./storage/run-store.ts";
import { opensChat } from "./whatsapp-link.ts";

const MOST_SHOWN = 100;

export interface InboxMessage {
  id: number;
  chat: string;
  /** Null in a private chat, where the chat already names the sender. */
  sender: string | null;
  sentAt: number;
  text: string;
  category: Category;
  reason: string;
  /** Whether WhatsApp can open this very chat, and not only its app. */
  opensChat: boolean;
}

export interface InboxSection {
  total: number;
  /** Newest first, and only the most recent ones. */
  messages: readonly InboxMessage[];
}

export interface Inbox {
  profile: UserProfile | null;
  isSorting: boolean;
  unsorted: number;
  lastRun: FinishedRun | null;
  sections: Record<Label, InboxSection>;
}

export function readInbox(
  runs: RunStore,
  profiles: ProfileStore,
  isSorting: boolean,
): Inbox {
  const section = (label: Label): InboxSection => ({
    total: runs.countLabelled(label),
    messages: runs.labelled(label, MOST_SHOWN).map(toInboxMessage),
  });
  return {
    profile: profiles.get(),
    isSorting,
    unsorted: runs.countUnsorted(),
    lastRun: runs.lastFinished(),
    sections: {
      relevant: section("relevant"),
      uncertain: section("uncertain"),
      "low-priority": section("low-priority"),
    },
  };
}

function toInboxMessage({
  id,
  message,
  chat,
  classification,
}: SortedMessage): InboxMessage {
  const isGroup = chat.type === "group";
  return {
    id,
    chat: chat.name ?? (isGroup ? "Unnamed group" : "Unknown sender"),
    sender: isGroup ? message.senderName : null,
    sentAt: message.sentAt,
    text: readableText(message.content),
    category: classification.category,
    reason: classification.reason,
    opensChat: opensChat(chat),
  };
}
