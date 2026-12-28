import { expect, test } from "vitest";
import type { Kind, Language } from "./example.ts";
import { conversations } from "./examples.ts";

const examples = conversations.flatMap(({ messages }) => messages);
const count = (test: (example: (typeof examples)[number]) => boolean) =>
  examples.filter(test).length;

test("has enough examples, none of them repeated", () => {
  expect(examples.length).toBeGreaterThanOrEqual(150);
  const texts = examples.map(({ text }) => text.toLowerCase());
  expect(texts.filter((text, at) => texts.indexOf(text) !== at)).toEqual([]);
});

test.each<[Kind, number]>([
  ["family plan", 10],
  ["job", 10],
  ["direct request", 10],
  ["indirect reference", 5],
  ["event", 10],
  ["advert", 5],
  ["greeting", 10],
  ["meme", 10],
  ["forwarded chain", 8],
  ["chatter", 10],
  ["manipulation", 5],
])("covers %s", (kind, minimum) => {
  expect(count((example) => example.kind === kind)).toBeGreaterThanOrEqual(
    minimum,
  );
});

test.each<[Language, number]>([
  ["english", 80],
  ["luganda", 15],
  ["mixed", 12],
])("has wanted and unwanted messages in %s", (language, minimum) => {
  const inLanguage = (relevant: boolean) =>
    count(
      (example) =>
        example.language === language && example.relevant === relevant,
    );
  expect(inLanguage(true)).toBeGreaterThan(4);
  expect(inLanguage(false)).toBeGreaterThan(4);
  expect(inLanguage(true) + inLanguage(false)).toBeGreaterThanOrEqual(minimum);
});

test("contains nothing that looks like a real contact or link", () => {
  const contact = /\+?\d[\d ]{7,}\d|\S@\S|https?:|www\.|\.(com|org|ug)\b/i;
  expect(examples.filter(({ text }) => contact.test(text))).toEqual([]);
});
