import { useState } from "react";
import type { GroupChoice } from "@shared/window-api.ts";
import "./group-picker.css";

interface Props {
  groups: readonly GroupChoice[];
  onFollow: (chatId: string, isFollowed: boolean) => Promise<void>;
}

/** Where the user picks the groups to follow. Open at first only if there are none yet. */
export function GroupPicker({ groups, onFollow }: Props) {
  const followed = groups.filter(({ isFollowed }) => isFollowed).length;
  const [startsOpen] = useState(followed === 0);
  const [search, setSearch] = useState("");
  const [failed, setFailed] = useState(false);
  const wanted = search.trim().toLowerCase();
  const found = groups.filter(({ name }) =>
    name.toLowerCase().includes(wanted),
  );
  return (
    <details className="group-picker" open={startsOpen}>
      <summary>
        Choose groups <span className="quiet">({followed} followed)</span>
      </summary>
      <input
        type="search"
        aria-label="Find a group"
        placeholder="Find a group"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />
      <fieldset>
        <legend className="visually-hidden">Groups to follow</legend>
        {found.map(({ chatId, name, isFollowed }) => (
          <label key={chatId}>
            <input
              type="checkbox"
              checked={isFollowed}
              onChange={() => {
                setFailed(false);
                onFollow(chatId, !isFollowed).catch(() => {
                  setFailed(true);
                });
              }}
            />
            {name}
          </label>
        ))}
      </fieldset>
      {found.length === 0 && (
        <p className="quiet">
          No group found. A group appears here after its first new message.
        </p>
      )}
      <p role="status">{failed && "This could not be saved. Try again."}</p>
    </details>
  );
}
