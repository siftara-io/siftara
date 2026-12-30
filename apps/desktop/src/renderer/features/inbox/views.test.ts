import { expect, test } from "vitest";
import { needsProfile } from "./views.ts";

const profile = { name: "Daniel", preferences: "Family plans" };

test("asks what matters before any group messages can be shown", () => {
  expect(needsProfile("relevant", null)).toBe(true);
  expect(needsProfile("relevant", profile)).toBe(false);
  expect(needsProfile("personal", null)).toBe(false);
  expect(needsProfile("done", null)).toBe(false);
});
