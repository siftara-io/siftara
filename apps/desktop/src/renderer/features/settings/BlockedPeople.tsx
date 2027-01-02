import { useState } from "react";
import type { BlockedPerson } from "@shared/window-api.ts";
import "./blocked-people.css";

interface Props {
  people: readonly BlockedPerson[];
  onUnblock: (id: number) => Promise<void>;
}

export function BlockedPeople({ people, onUnblock }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <section className="blocked-people" aria-labelledby="blocked-people">
      <h3 id="blocked-people">Blocked people</h3>
      <p className="quiet">
        Their messages are hidden in Siftara only. To block someone, open a chat
        and choose Block under one of their messages.
      </p>
      <ul>
        {people.map(({ id, name }) => (
          <li key={id}>
            <span>{name}</span>
            <button
              type="button"
              className="secondary"
              aria-label={`Unblock ${name}`}
              onClick={() => {
                setFailed(false);
                onUnblock(id).catch(() => {
                  setFailed(true);
                });
              }}
            >
              Unblock
            </button>
          </li>
        ))}
      </ul>
      {people.length === 0 && <p>Nobody is blocked.</p>}
      <p role="status">{failed && "This could not be saved. Try again."}</p>
    </section>
  );
}
