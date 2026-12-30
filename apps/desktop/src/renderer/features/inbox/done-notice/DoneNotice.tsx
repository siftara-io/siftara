import { useEffect, useEffectEvent, useRef } from "react";
import { countMessages } from "@/lib/count-messages.ts";

const SHOWN_MS = 8_000;

export interface DoneChange {
  ids: readonly number[];
  isDone: boolean;
  /** Whether WhatsApp is told too, once it is connected. */
  marksRead: boolean;
  failed: boolean;
}

interface Props {
  change: DoneChange | undefined;
  onUndo: (change: DoneChange) => void;
  onClose: () => void;
}

/** In sight for a while, because the message it is about has just left the list. */
export function DoneNotice({ change, onUndo, onClose }: Props) {
  const notice = useRef<HTMLDivElement>(null);
  const closeUnlessInUse = useEffectEvent(() => {
    if (!notice.current?.matches(":hover, :has(:focus-visible)")) onClose();
  });
  useEffect(() => {
    // A failure stays until it is closed, so that it cannot be missed.
    if (!change || change.failed) return;
    const timer = setInterval(closeUnlessInUse, SHOWN_MS);
    return () => {
      clearInterval(timer);
    };
  }, [change]);
  return (
    <div ref={notice} role="status">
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
          <button
            type="button"
            className="close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </p>
      )}
    </div>
  );
}

function textFor({ ids, isDone, marksRead, failed }: DoneChange): string {
  if (failed) return "This could not be saved. Try again.";
  const messages = countMessages(ids.length);
  if (!isDone) return `${messages} put back.`;
  return marksRead
    ? `${messages} marked as done, and soon as read in WhatsApp.`
    : `${messages} marked as done.`;
}
