// @vitest-environment jsdom
import type { ConnectionState } from "@shared/window-api.ts";
import { expect, test } from "vitest";
import { act, renderHook } from "@/test/dom.ts";
import { fakeSiftara } from "@/test/fake-siftara.ts";
import { useConnection } from "./use-connection.ts";

test("a change that arrives before the first answer wins", async () => {
  const siftara = fakeSiftara();
  let answer: (state: ConnectionState) => void = () => undefined;
  siftara.api.getConnection.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const { result, unmount } = renderHook(() => useConnection());
  act(() => {
    siftara.tellConnection({ status: "connected", linkCode: null });
  });
  await act(async () => {
    answer({ status: "connecting", linkCode: null });
    await Promise.resolve();
  });
  expect(result.current?.status).toBe("connected");
  unmount();
  expect(siftara.listeners.connection.size).toBe(0);
});
