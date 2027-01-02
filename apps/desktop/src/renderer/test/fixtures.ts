import type { Inbox, InboxMessage, InboxSection } from "@shared/window-api.ts";

const empty: InboxSection = { total: 0, messages: [] };
/** An inbox with nothing in it. */
export const inbox: Inbox = {
  profile: { name: "Daniel", preferences: "Family plans" },
  markRead: { personal: true, groups: true },
  isSorting: false,
  unsorted: 2,
  lastRun: null,
  personal: empty,
  followed: empty,
  groups: [],
  blocked: [],
  pinned: empty,
  done: empty,
  sections: { relevant: empty, uncertain: empty, "low-priority": empty },
};

export const message: InboxMessage = {
  id: 1,
  chatId: "family@example",
  chat: "Family Group",
  isGroup: true,
  sender: "Aunt Rose",
  sentAt: 1,
  text: "Family meeting on Sunday at 2 PM.",
  why: { category: "family", reason: "A family event" },
  opensChat: false,
  canBeFound: true,
  isPinned: false,
  canBlockSender: true,
};
