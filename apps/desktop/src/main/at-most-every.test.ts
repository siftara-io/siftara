import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { atMostEvery } from "./at-most-every.ts";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("many calls at once become one, and later calls still count", () => {
  const work = vi.fn();
  const call = atMostEvery(300, work);
  for (let at = 0; at < 1000; at += 1) call();
  expect(work).not.toHaveBeenCalled();
  vi.advanceTimersByTime(300);
  expect(work).toHaveBeenCalledTimes(1);
  call();
  vi.advanceTimersByTime(300);
  expect(work).toHaveBeenCalledTimes(2);
});
