import { expect, test } from "vitest";
import { initials, tone, TONES } from "./avatar.ts";

test.each([
  ["Family Group", "FG"],
  ["grace", "G"],
  ["🎉 Old Students 2010", "OS"],
  ["🎉🎉", "#"],
  ["", "#"],
])("%s is shown as %s", (name, expected) => {
  expect(initials(name)).toBe(expected);
});

test("a chat keeps its colour", () => {
  expect(tone("Family Group")).toBe(tone("Family Group"));
  for (const name of ["", "Grace", "🎉", "x".repeat(500)]) {
    expect(tone(name)).toBeGreaterThanOrEqual(0);
    expect(tone(name)).toBeLessThan(TONES);
  }
});
