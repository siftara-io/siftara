import { expect, test } from "vitest";
import { searchPhrase } from "./search-phrase.ts";

const phrase = (text: string) => searchPhrase({ kind: "text", text });

test.each([
  ["a short message", "Lunch?", "Lunch?"],
  [
    "only the first words of a long one",
    "Family meeting on Sunday at 2 PM. Everyone should come.",
    "Family meeting on Sunday at 2",
  ],
  [
    "one line, so that it can be pasted into a search",
    "Hello\nThe meeting has moved\nto Monday",
    "The meeting has moved",
  ],
  [
    "words without a mention, which is saved as a number",
    "@256000000002 can you send the list",
    "can you send the list",
  ],
  ["words without a link", "Look https://example.com/a now", "Look"],
  [
    "words without the marks for bold or italic",
    "*Big* news about the school",
    "news about the school",
  ],
])("copies %s", (_case, text, expected) => {
  expect(phrase(text)).toBe(expected);
});

test("cuts a word without spaces, but never through an emoji", () => {
  expect(phrase("a" + "🎉".repeat(100))).toBe("a" + "🎉".repeat(59));
});

test("uses the caption of a photo", () => {
  expect(
    searchPhrase({ kind: "media", mediaType: "image", caption: "At home" }),
  ).toBe("At home");
});

test.each([
  { kind: "text", text: "👍👍" },
  { kind: "text", text: "https://example.com" },
  { kind: "media", mediaType: "voice-note", caption: null },
  { kind: "unsupported", description: "poll" },
  { kind: "deleted" },
  { kind: "undecrypted" },
] as const)("has nothing to search for in %j", (content) => {
  expect(searchPhrase(content)).toBeNull();
});
