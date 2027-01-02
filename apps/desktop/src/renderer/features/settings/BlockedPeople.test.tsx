// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { BlockedPeople } from "./BlockedPeople.tsx";

const people = [
  { id: 2, name: "Peter" },
  { id: 1, name: "Sarah" },
];

test("unblocks only the person that was chosen", async () => {
  const onUnblock = vi.fn(() => Promise.resolve());
  render(<BlockedPeople people={people} onUnblock={onUnblock} />);
  await userEvent.click(screen.getByRole("button", { name: "Unblock Sarah" }));
  expect(onUnblock).toHaveBeenCalledExactlyOnceWith(1);
});

test("says so when nobody is blocked, and when unblocking fails", async () => {
  const onUnblock = () => Promise.reject(new Error("full disk"));
  const { rerender } = render(
    <BlockedPeople people={[]} onUnblock={onUnblock} />,
  );
  expect(screen.getByText("Nobody is blocked.")).toBeDefined();
  rerender(<BlockedPeople people={people} onUnblock={onUnblock} />);
  await userEvent.click(screen.getByRole("button", { name: "Unblock Peter" }));
  expect(screen.getByRole("status").textContent).toContain("not be saved");
});
