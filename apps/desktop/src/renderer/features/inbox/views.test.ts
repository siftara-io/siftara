import { expect, test } from "vitest";
import { alsoMarksRead, needsProfile } from "./views.ts";

const profile = { name: "Daniel", preferences: "Family plans" };

test("asks what matters before any group messages can be shown", () => {
  expect(needsProfile("relevant", null)).toBe(true);
  expect(needsProfile("relevant", profile)).toBe(false);
  expect(needsProfile("personal", null)).toBe(false);
  expect(needsProfile("followed", null)).toBe(false);
  expect(needsProfile("done", null)).toBe(false);
});

test("personal messages and groups are marked as read separately", () => {
  const markRead = { personal: false, groups: true };
  expect(alsoMarksRead({ markRead }, "personal")).toBe(false);
  expect(alsoMarksRead({ markRead }, "followed")).toBe(true);
  expect(alsoMarksRead({ markRead }, "low-priority")).toBe(true);
});
