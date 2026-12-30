// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { act, render as show, screen } from "@/test/dom.ts";
import { DoneNotice } from "./DoneNotice.tsx";

const render = (ids: number[], isDone: boolean, failed = false) =>
  renderToStaticMarkup(
    <DoneNotice
      change={{ ids, isDone, marksRead: false, failed }}
      onUndo={() => undefined}
      onClose={() => undefined}
    />,
  );

test("says what happened and offers to undo it", () => {
  expect(render([1], true)).toContain("1 message marked as done.");
  expect(render([1, 2], false)).toContain("2 messages put back.");
  expect(render([1], true)).toContain("Undo</button>");
});

test("does not pretend that something was saved", () => {
  const page = render([1], true, true);
  expect(page).toContain("could not be saved");
  expect(page).not.toContain("Undo");
});

test.each([false, true])("can be closed (failed: %s)", (failed) => {
  expect(render([1], true, failed)).toContain('aria-label="Close"');
});

afterEach(() => {
  vi.useRealTimers();
});

test.each([
  ["goes away by itself", false, 1],
  ["stays when saving failed", true, 0],
])("%s", (_case, failed, closed) => {
  vi.useFakeTimers();
  const onClose = vi.fn();
  const change = { ids: [1], isDone: true, marksRead: false, failed };
  show(
    <DoneNotice change={change} onUndo={() => undefined} onClose={onClose} />,
  );
  act(() => {
    vi.advanceTimersByTime(7_900);
  });
  expect(onClose).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(onClose).toHaveBeenCalledTimes(closed);
});

test("stays while a button in it has the focus", () => {
  vi.useFakeTimers();
  const onClose = vi.fn();
  const change = { ids: [1], isDone: true, marksRead: false, failed: false };
  show(
    <DoneNotice change={change} onUndo={() => undefined} onClose={onClose} />,
  );
  screen.getByRole("button", { name: "Undo" }).focus();
  act(() => {
    vi.advanceTimersByTime(20_000);
  });
  expect(onClose).not.toHaveBeenCalled();
});

test("says that WhatsApp is told too", () => {
  const change = { ids: [1, 2], isDone: true, marksRead: true, failed: false };
  show(
    <DoneNotice
      change={change}
      onUndo={() => undefined}
      onClose={() => undefined}
    />,
  );
  expect(screen.getByRole("status").textContent).toContain(
    "2 messages marked as done, and soon as read in WhatsApp.",
  );
});
