import { expect, test } from "vitest";
import { formatTime } from "./format-time.ts";

const now = new Date(2026, 0, 14, 20, 0).getTime();

test("shows only the time for today", () => {
  const time = new Date(2026, 0, 14, 8, 5).getTime();
  expect(formatTime(time, now)).toBe("08:05");
});

test("adds the day to anything older", () => {
  const time = new Date(2026, 0, 13, 23, 59).getTime();
  const text = formatTime(time, now);
  expect(text).toContain("Tue");
  expect(text).toContain("13 Jan");
  expect(text).toContain("23:59");
});
