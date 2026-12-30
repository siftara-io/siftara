import type { InboxMessage } from "@shared/window-api.ts";
import { useState } from "react";

export interface Selection {
  /** In the order of the list. */
  ids: readonly number[];
  toggle: (messageId: number) => void;
  clear: () => void;
}

/** Forgets a message once it leaves the screen, so nothing is ever marked unseen. */
export function useSelection(messages: readonly InboxMessage[]): Selection {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const ids = messages.map(({ id }) => id).filter((id) => selected.has(id));
  if (ids.length < selected.size) setSelected(new Set(ids));
  return {
    ids,
    toggle: (messageId) => {
      setSelected((before) => {
        const after = new Set(before);
        if (!after.delete(messageId)) after.add(messageId);
        return after;
      });
    },
    clear: () => {
      setSelected(new Set());
    },
  };
}
