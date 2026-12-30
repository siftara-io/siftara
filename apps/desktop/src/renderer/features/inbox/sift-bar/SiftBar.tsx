import type { Inbox } from "@shared/window-api.ts";
import { formatTime } from "@/lib/format-time.ts";
import "./sift-bar.css";

interface Props {
  inbox: Inbox;
  onSort: () => void;
}

/** How the group messages divide up. It fills while sorting runs. */
export function SiftBar({ inbox, onSort }: Props) {
  const { isSorting, unsorted, lastRun, sections } = inbox;
  const parts = [
    ["relevant", sections.relevant.total],
    ["uncertain", sections.uncertain.total],
    ["low-priority", sections["low-priority"].total],
    ["unsorted", unsorted],
  ] as const;
  return (
    <section className="sift" aria-label="Sorting">
      <div className={isSorting ? "sift-bar sorting" : "sift-bar"} aria-hidden>
        {parts.map(([name, count]) => (
          <span key={name} className={name} style={{ flexGrow: count }} />
        ))}
      </div>
      <div className="sift-status">
        <p role="status">
          <strong>{progressText(inbox)}</strong>
          {lastRun && !isSorting && (
            <span className="quiet">
              {" "}
              Last sorted {formatTime(lastRun.finishedAt)}.
            </span>
          )}
        </p>
        <button
          type="button"
          className="primary"
          onClick={onSort}
          disabled={isSorting || unsorted === 0}
        >
          Sort now
        </button>
      </div>
      {lastRun?.error && !isSorting && (
        <p role="alert" className="notice">
          {lastRun.error === "model-unavailable"
            ? "Sorting stopped because the model did not answer. Open Ollama, then sort again."
            : "Sorting stopped because of a problem in Siftara. Try again."}
        </p>
      )}
    </section>
  );
}

function progressText({ isSorting, unsorted }: Inbox): string {
  if (isSorting)
    return `Sorting, ${String(unsorted)} to go. Each takes a few seconds.`;
  if (unsorted === 0) return "Everything is sorted.";
  return `${String(unsorted)} waiting to be sorted.`;
}
