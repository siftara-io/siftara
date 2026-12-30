import type { Category, Label } from "@siftara/core";
import type { UserProfile } from "../classify/input.ts";
import type { MarkReadSettings } from "../mark-read/settings.ts";
import { readableText } from "./readable-text.ts";
import type { ProfileStore } from "../storage/profile-store.ts";
import type {
  FinishedRun,
  RunStore,
  SavedMessage,
} from "../storage/run-store.ts";
import { searchPhrase } from "./search-phrase.ts";
import { opensChat } from "./whatsapp-link.ts";

/** In each list. The window shows them by chat, so even this many stay easy to read. */
export const MOST_SHOWN = 500;

export interface InboxMessage {
  id: number;
  /** Only to tell chats apart, because two can have the same name. Not to be shown. */
  chatId: string;
  chat: string;
  isGroup: boolean;
  /** Null in a private chat, where the chat already names the sender. */
  sender: string | null;
  sentAt: number;
  text: string;
  /** Null for personal messages, which are never sorted, and once a message is done. */
  why: { category: Category; reason: string } | null;
  /** Whether WhatsApp can open this very chat, and not only its app. */
  opensChat: boolean;
  /** Whether it has words that WhatsApp's search can find. */
  canBeFound: boolean;
  isPinned: boolean;
}

export interface InboxSection {
  total: number;
  /** Newest first, and only the most recent ones. */
  messages: readonly InboxMessage[];
}

export interface Inbox {
  profile: UserProfile | null;
  markRead: MarkReadSettings;
  isSorting: boolean;
  unsorted: number;
  lastRun: FinishedRun | null;
  /** Everything other people sent in private chats. */
  personal: InboxSection;
  /** Group messages, by the label they were given. */
  sections: Record<Label, InboxSection>;
  /** What the user wants to keep at hand, done or not. */
  pinned: InboxSection;
  /** What the user has dealt with. It is in no other list. */
  done: InboxSection;
}

export function readInbox(
  runs: RunStore,
  profiles: ProfileStore,
  markRead: MarkReadSettings,
  isSorting: boolean,
): Inbox {
  const section = (label: Label): InboxSection => ({
    total: runs.countLabelled(label),
    messages: runs
      .labelled(label, MOST_SHOWN)
      .map((message) => toInboxMessage(message, message.classification)),
  });
  return {
    profile: profiles.get(),
    markRead,
    isSorting,
    unsorted: runs.countUnsorted(),
    lastRun: runs.lastFinished(),
    personal: {
      total: runs.countPersonal(),
      messages: runs.personal(MOST_SHOWN).map(withoutReason),
    },
    pinned: {
      total: runs.countPinned(),
      messages: runs.pinned(MOST_SHOWN).map(withoutReason),
    },
    done: {
      total: runs.countDone(),
      messages: runs.done(MOST_SHOWN).map(withoutReason),
    },
    sections: {
      relevant: section("relevant"),
      uncertain: section("uncertain"),
      "low-priority": section("low-priority"),
    },
  };
}

const withoutReason = (message: SavedMessage) => toInboxMessage(message, null);

function toInboxMessage(
  { id, message, chat, isPinned }: SavedMessage,
  why: InboxMessage["why"],
): InboxMessage {
  const isGroup = chat.type === "group";
  return {
    id,
    chatId: chat.chatId,
    chat: chat.name ?? (isGroup ? "Unnamed group" : "Unknown sender"),
    isGroup,
    sender: isGroup ? message.senderName : null,
    sentAt: message.sentAt,
    text: readableText(message.content),
    why: why && { category: why.category, reason: why.reason },
    opensChat: opensChat(chat),
    canBeFound: searchPhrase(message.content) !== null,
    isPinned,
  };
}
