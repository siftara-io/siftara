import type { Inbox, InboxSection } from "@shared/window-api.ts";

/** What the main part of the window can show, in the order of the menu. */
export const messageViews = [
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
    about: "Messages you have dealt with. You can put them back.",
    empty: "Messages you mark as done move here.",
  },
};

export function sectionOf(inbox: Inbox, view: MessageView): InboxSection {
  return view === "personal" || view === "done"
    ? inbox[view]
    : inbox.sections[view];
}

export function isAboutGroups(view: MessageView): boolean {
  return view !== "personal" && view !== "done";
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
