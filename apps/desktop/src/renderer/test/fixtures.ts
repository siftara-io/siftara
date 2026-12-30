import type { Inbox, InboxSection } from "@shared/window-api.ts";

const empty: InboxSection = { total: 0, messages: [] };
/** An inbox with nothing in it. */
export const inbox: Inbox = {
  profile: { name: "Daniel", preferences: "Family plans" },
  isSorting: false,
  unsorted: 2,
  lastRun: null,
  personal: empty,
  done: empty,
  sections: { relevant: empty, uncertain: empty, "low-priority": empty },
};
