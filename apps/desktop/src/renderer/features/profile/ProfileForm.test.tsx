// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { render, screen, userEvent } from "@/test/dom.ts";
import { ProfileForm } from "./ProfileForm.tsx";

async function fillIn(onSave: () => Promise<void>) {
  render(<ProfileForm profile={null} onSave={onSave} />);
  await userEvent.type(screen.getByLabelText(/call you/), "Daniel");
  await userEvent.type(screen.getByLabelText(/matters to you/), "Family");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
}

test("saves what was typed and says so", async () => {
  const onSave = vi.fn(() => Promise.resolve());
  await fillIn(onSave);
  expect(onSave).toHaveBeenCalledWith({
    name: "Daniel",
    preferences: "Family",
  });
  expect(screen.getByRole("status").textContent).toContain("Saved");
});

test("says when it could not be saved", async () => {
  await fillIn(() => Promise.reject(new Error("full disk")));
  expect(screen.getByRole("status").textContent).toContain(
    "could not be saved",
  );
});
