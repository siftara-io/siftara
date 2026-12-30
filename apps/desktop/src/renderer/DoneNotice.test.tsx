import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { DoneNotice } from "./DoneNotice.tsx";

const render = (ids: number[], isDone: boolean, failed = false) =>
  renderToStaticMarkup(
    <DoneNotice
      change={{ ids, isDone, failed }}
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
