export interface DoneChange {
  ids: readonly number[];
  isDone: boolean;
  failed: boolean;
}

interface Props {
  change: DoneChange | undefined;
  onUndo: (change: DoneChange) => void;
}

/** Stays in sight, because the message it is about has just left the list. */
export function DoneNotice({ change, onUndo }: Props) {
  return (
    <div role="status" className="done-notice">
      {change && (
        <p>
          {textFor(change)}
          {!change.failed && (
            <button
              type="button"
              onClick={() => {
                onUndo(change);
              }}
            >
              Undo
            </button>
          )}
        </p>
      )}
    </div>
  );
}

function textFor({ ids, isDone, failed }: DoneChange): string {
  if (failed) return "This could not be saved. Try again.";
  const messages =
    ids.length === 1 ? "1 message" : `${String(ids.length)} messages`;
  return isDone ? `${messages} marked as done.` : `${messages} put back.`;
}
