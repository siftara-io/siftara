import type { InboxMessage } from "@shared/window-api.ts";
import { useState } from "react";

export interface Selection {
  /** In the order of the list. */
  ids: readonly number[];
  /** Selects all of these, or none of them if all were selected. */
  toggle: (messageIds: readonly number[]) => void;
  clear: () => void;
}

/** Forgets a message once it leaves the screen, so nothing is ever marked unseen. */
export function useSelection(messages: readonly InboxMessage[]): Selection {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const ids = messages.map(({ id }) => id).filter((id) => selected.has(id));
  if (ids.length < selected.size) setSelected(new Set(ids));
  return {
    ids,
    toggle: (messageIds) => {
      setSelected((before) => {
        const toggled = new Set(messageIds);
        return toggled.isSubsetOf(before)
          ? before.difference(toggled)
          : before.union(toggled);
      });
    },
    clear: () => {
      setSelected(new Set());
    },
  };
}
