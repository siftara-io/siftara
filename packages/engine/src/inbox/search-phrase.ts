import type { MessageContent } from "@siftara/core";

const MOST_WORDS = 6;
const MOST_CHARACTERS = 60;
const ENOUGH_WORDS = 3;

/** WhatsApp shows these differently from how they are saved, so a search would miss them. */
const SHOWN_DIFFERENTLY = /\n|\S*(?:https?:\/\/|@)\S*|[*_~`]/;

/** A few words that find this message in WhatsApp's own search, or null when it has none. */
export function searchPhrase(content: MessageContent): string | null {
  const parts = wordsOf(content)
    .split(SHOWN_DIFFERENTLY)
    .filter((part) => /[\p{L}\p{N}]/u.test(part))
    .map((part) => part.trim().split(/\s+/));
  const longest = parts.toSorted((a, b) => b.length - a.length)[0];
  const words = parts.find(({ length }) => length >= ENOUGH_WORDS) ?? longest;
  if (!words) return null;
  const phrase = words.slice(0, MOST_WORDS).join(" ");
  return Array.from(phrase).slice(0, MOST_CHARACTERS).join("").trim();
}

function wordsOf(content: MessageContent): string {
  if (content.kind === "text") return content.text;
  return content.kind === "media" ? (content.caption ?? "") : "";
}
