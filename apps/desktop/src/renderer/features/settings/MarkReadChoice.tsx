import type { MarkReadSettings } from "@shared/window-api.ts";
import { useState } from "react";
import "./mark-read-choice.css";

interface Props {
  settings: MarkReadSettings;
  onSave: (settings: MarkReadSettings) => Promise<void>;
}

const choices = [
  ["personal", "Personal messages"],
  ["groups", "Group messages"],
] as const;

export function MarkReadChoice({ settings, onSave }: Props) {
  const [shown, setShown] = useState(settings);
  const [failed, setFailed] = useState(false);
  const save = (changed: MarkReadSettings) => {
    setShown(changed);
    setFailed(false);
    onSave(changed).catch(() => {
      setShown(shown);
      setFailed(true);
    });
  };
  return (
    <fieldset className="mark-read-choice">
      <legend>Mark done messages as read in WhatsApp</legend>
      {choices.map(([kind, name]) => (
        <label key={kind}>
          <input
            type="checkbox"
            checked={shown[kind]}
            onChange={(event) => {
              save({ ...shown, [kind]: event.target.checked });
            }}
          />
          {name}
        </label>
      ))}
      <p className="quiet">
        This happens as soon as you mark a message as done. If you undo it, the
        message returns to your list but stays read in WhatsApp. Other messages
        in the chat stay unread.
      </p>
      <p className="quiet">
        If read receipts are on in WhatsApp’s privacy settings, people see blue
        ticks. If they are off, only your own devices are told.
      </p>
      <p role="status">{failed && "This could not be saved. Try again."}</p>
    </fieldset>
  );
}
