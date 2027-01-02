// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { message } from "@/test/fixtures.ts";
import { MessageItem } from "./MessageItem.tsx";

const show = (change = {}, onFind = () => Promise.resolve()) => {
  const onDone = vi.fn();
  const onPin = vi.fn();
  render(
    <MessageItem
      message={{ ...message, ...change }}
      canBeDone
      isSelected={false}
      onToggle={() => undefined}
      onDone={onDone}
      onPin={onPin}
      onBlock={() => Promise.resolve()}
      onOpen={() => undefined}
      onFind={onFind}
    />,
  );
  return { onDone, onPin };
};
const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));

test("marks only its own message as done", async () => {
  const { onDone } = show({ id: 7 });
  await click(/^Done: Aunt Rose/);
  expect(onDone).toHaveBeenCalledExactlyOnceWith([7]);
});

test.each([
  ["Pin", false],
  ["Unpin", true],
])("offers to %s", async (action, isPinned) => {
  const { onPin } = show({ id: 7, isPinned });
  await click(new RegExp(`^${action}: Aunt Rose`));
  expect(onPin).toHaveBeenCalledExactlyOnceWith(7, !isPinned);
});

test("offers to block a sender only when it is known who that is", () => {
  show({ canBlockSender: false });
  expect(screen.queryByRole("button", { name: /^Block/ })).toBeNull();
});

test("a long message opens and folds again", async () => {
  show({ text: "Long ".repeat(200) });
  await click("Show all");
  await click("Show less");
  expect(screen.getByRole("button", { name: "Show all" })).toBeDefined();
});

test.each([
  ["what to press next", () => Promise.resolve(), "press ⌘F, then ⌘V"],
  ["when it failed", () => Promise.reject(new Error("x")), "not be opened"],
])("finding a message says %s", async (_case, onFind, expected) => {
  show({}, onFind);
  await click("Find in WhatsApp");
  expect(screen.getByRole("status").textContent).toContain(expected);
});
