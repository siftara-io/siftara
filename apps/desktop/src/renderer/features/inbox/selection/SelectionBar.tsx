import { countMessages } from "@/lib/count-messages.ts";
import type { Selection } from "./use-selection.ts";

interface Props {
  selection: Selection;
  onDone: (messageIds: readonly number[]) => void;
}

export function SelectionBar({ selection: { ids, clear }, onDone }: Props) {
  if (ids.length === 0) return null;
  return (
    <p>
      <span>{countMessages(ids.length)} selected</span>
      <button
        type="button"
        onClick={() => {
          onDone(ids);
        }}
      >
        Mark as done
      </button>
      <button type="button" onClick={clear}>
        Clear
      </button>
    </p>
  );
}
