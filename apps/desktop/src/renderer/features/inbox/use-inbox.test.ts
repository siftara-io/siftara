// @vitest-environment jsdom
import type { Inbox } from "@shared/window-api.ts";
import { expect, test } from "vitest";
import { act, renderHook, waitFor } from "@/test/dom.ts";
import { fakeSiftara } from "@/test/fake-siftara.ts";
import { inbox } from "@/test/fixtures.ts";
import { useInbox } from "./use-inbox.ts";

test("an old answer that arrives late does not replace a newer one", async () => {
  const siftara = fakeSiftara();
  const answers: ((inbox: Inbox) => void)[] = [];
  siftara.api.getInbox.mockImplementation(
    () =>
      new Promise((resolve) => {
        answers.push(resolve);
      }),
  );
  const { result } = renderHook(() => useInbox());
  act(() => {
    siftara.tellInbox();
  });
  answers[1]?.({ ...inbox, unsorted: 2 });
  await waitFor(() => {
    expect(result.current?.unsorted).toBe(2);
  });
  await act(async () => {
    answers[0]?.({ ...inbox, unsorted: 1 });
    await Promise.resolve();
  });
  expect(result.current?.unsorted).toBe(2);
});

test("stops listening when the window is done with it", () => {
  const siftara = fakeSiftara();
  const { unmount } = renderHook(() => useInbox());
  expect(siftara.listeners.inbox.size).toBe(1);
  unmount();
  expect(siftara.listeners.inbox.size).toBe(0);
});
