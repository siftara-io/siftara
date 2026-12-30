import { expect, test } from "vitest";
import { countMessages } from "./count-messages.ts";

test.each([
  [1, "1 message"],
  [2, "2 messages"],
])("%i is written as %s", (count, expected) => {
  expect(countMessages(count)).toBe(expected);
});
