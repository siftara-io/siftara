import { countMessages } from "@/lib/count-messages.ts";
import type { Selection } from "./use-selection.ts";

interface Props {
  selection: Selection;
  /** Whether this is the list of done messages. */
  isDone: boolean;
  onSetDone: (messageIds: readonly number[], isDone: boolean) => void;
}

export function SelectionBar({
  selection: { ids, clear },
  isDone,
  onSetDone,
}: Props) {
  if (ids.length === 0) return null;
  return (
    <p>
      <span>{countMessages(ids.length)} selected</span>
      <button
        type="button"
        onClick={() => {
          onSetDone(ids, !isDone);
        }}
      >
        {isDone ? "Put back" : "Mark as done"}
      </button>
      <button type="button" onClick={clear}>
        Clear
      </button>
    </p>
  );
}
