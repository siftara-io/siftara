import { useState } from "react";
import type { InboxMessage } from "@shared/window-api.ts";

interface Props {
  message: InboxMessage;
  onOpen: (messageId: number) => void;
  onFind: (messageId: number) => Promise<void>;
}

/** WhatsApp has no link to a message or a group, so searching is the only way to reach those. */
export function WhatsAppLinks({
  message: { id, chat, opensChat, canBeFound },
  onOpen,
  onFind,
}: Props) {
  const [result, setResult] = useState("");
  const find = () => {
    onFind(id).then(
      () => {
        setResult("Copied. In WhatsApp, press ⌘F, then ⌘V.");
      },
      () => {
        setResult("WhatsApp could not be opened.");
      },
    );
  };
  return (
    <>
      <div className="links">
        {(opensChat || !canBeFound) && (
          <button
            type="button"
            className="link"
            title={opensChat ? undefined : `Look for “${chat}” there.`}
            onClick={() => {
              onOpen(id);
            }}
          >
            {opensChat ? "Open chat in WhatsApp" : "Open WhatsApp"}
          </button>
        )}
        {canBeFound && (
          <button
            type="button"
            className="link"
            title="Copies the first words of this message, to paste into WhatsApp’s search."
            onClick={find}
          >
            Find in WhatsApp
          </button>
        )}
      </div>
      <p role="status" className="quiet">
        {result}
      </p>
    </>
  );
}
