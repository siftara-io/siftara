import type { Inbox, InboxSection } from "../shared/window-api.ts";

/** What the main part of the window can show, in the order of the menu. */
export const messageViews = [
  "personal",
  "relevant",
  "uncertain",
  "low-priority",
] as const;
export type MessageView = (typeof messageViews)[number];
export type View = MessageView | "profile";

export const viewText: Record<
  MessageView,
  { title: string; about: string; empty: string }
> = {
  personal: {
    title: "Personal",
    about: "Everything people sent to you directly.",
    empty: "Personal messages appear here as soon as they arrive.",
  },
  relevant: {
    title: "Relevant",
    about: "Group messages that fit what matters to you.",
    empty: "No group message has been marked relevant yet.",
  },
  uncertain: {
    title: "Not sure",
    about: "Group messages for you to judge.",
    empty: "There is nothing you need to judge.",
  },
  "low-priority": {
    title: "Low priority",
    about: "Group messages you can probably skip. None are deleted.",
    empty: "No group message has been marked low priority yet.",
  },
};

export function sectionOf(inbox: Inbox, view: MessageView): InboxSection {
  return view === "personal" ? inbox.personal : inbox.sections[view];
}
