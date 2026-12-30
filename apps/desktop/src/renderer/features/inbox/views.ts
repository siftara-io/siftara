import type { Inbox, InboxSection } from "@shared/window-api.ts";

type GroupView = keyof Inbox["sections"];

/** What the main part of the window can show, in the order of the menu. */
export const messageViews = [
  "pinned",
  "personal",
  "relevant",
  "uncertain",
  "low-priority",
  "done",
] as const;
export type MessageView = (typeof messageViews)[number];
export type View = MessageView | "profile" | "settings";

export const viewText: Record<
  MessageView,
  { title: string; about: string; empty: string }
> = {
  pinned: {
    title: "Pinned",
    about: "Kept here until you unpin them, even when they are done.",
    empty: "Open a chat and pin a message to keep it here.",
  },
  personal: {
    title: "Personal",
    about: "Everything people sent to you directly.",
    empty: "Nothing to deal with. New ones appear as soon as they arrive.",
  },
  relevant: {
    title: "Relevant",
    about: "Group messages that fit what matters to you.",
    empty: "Nothing to deal with.",
  },
  uncertain: {
    title: "Not sure",
    about: "Group messages for you to judge.",
    empty: "There is nothing you need to judge.",
  },
  "low-priority": {
    title: "Low priority",
    about: "Group messages you can probably skip. None are deleted.",
    empty: "Nothing here.",
  },
  done: {
    title: "Done",
    about: "Messages you have dealt with.",
    empty: "Messages you mark as done move here.",
  },
};

export function sectionOf(inbox: Inbox, view: MessageView): InboxSection {
  return isAboutGroups(view) ? inbox.sections[view] : inbox[view];
}

export function isAboutGroups(view: MessageView): view is GroupView {
  return view !== "pinned" && view !== "personal" && view !== "done";
}

/** Whether marking a message in this list as done also marks it as read in WhatsApp. */
export function alsoMarksRead(
  { markRead }: Pick<Inbox, "markRead">,
  view: MessageView,
): boolean {
  return isAboutGroups(view) ? markRead.groups : markRead.personal;
}

/** Groups cannot be sorted before this is known. Personal messages need no sorting. */
export function needsProfile(
  view: MessageView,
  profile: Inbox["profile"],
): boolean {
  return isAboutGroups(view) && !profile;
}
