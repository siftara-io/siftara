import { initials, tone } from "./avatar.ts";
import "./avatar.css";

/** People are round and groups are square. */
export function Avatar({ name, isGroup }: { name: string; isGroup: boolean }) {
  return (
    <span
      aria-hidden
      className={`avatar tone-${String(tone(name))} ${isGroup ? "group" : ""}`}
    >
      {initials(name)}
    </span>
  );
}
