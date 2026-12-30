import { LONGEST_NAME, LONGEST_PREFERENCES } from "@siftara/core";
import { useState, type SubmitEvent } from "react";
import type { UserProfile } from "@shared/window-api.ts";
import "./profile-form.css";

interface Props {
  profile: UserProfile | null;
  onSave: (profile: UserProfile) => Promise<void>;
}

export function ProfileForm({ profile, onSave }: Props) {
  const [name, setName] = useState(profile?.name ?? "");
  const [preferences, setPreferences] = useState(profile?.preferences ?? "");
  const [result, setResult] = useState("");

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    onSave({ name, preferences }).then(
      () => {
        setResult("Saved. It applies to messages sorted from now on.");
      },
      () => {
        setResult("This could not be saved.");
      },
    );
  };

  return (
    <form onSubmit={save}>
      <label>
        What people call you
        <input
          required
          maxLength={LONGEST_NAME}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
      </label>
      <label>
        What matters to you, and what does not
        <textarea
          required
          rows={8}
          maxLength={LONGEST_PREFERENCES}
          placeholder="For example: I am a teacher in Jinja. I want to see family plans, anything that asks something of me, and changes to events. I do not need greetings, jokes or adverts."
          value={preferences}
          onChange={(event) => {
            setPreferences(event.target.value);
          }}
        />
      </label>
      <button type="submit" className="primary">
        Save
      </button>
      <p role="status" className="quiet">
        {result}
      </p>
    </form>
  );
}
