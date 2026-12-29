import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ConnectionView } from "./ConnectionView.tsx";
import type { ConnectionState } from "../shared/window-api.ts";

const render = (
  status: ConnectionState["status"],
  linkCode: string | null = null,
) =>
  renderToStaticMarkup(
    <ConnectionView
      connection={{ status, linkCode }}
      onConnect={() => undefined}
    />,
  );

test("shows the code to scan with instructions", () => {
  const page = render("needs-linking", "code");
  expect(page).toContain("<svg");
  expect(page).toContain("Linked devices");
  expect(page).not.toContain("<button");
});

test("offers a new code when the last one expired", () => {
  const page = render("needs-linking");
  expect(page).not.toContain("<svg");
  expect(page).toContain("Show a new code</button>");
});

test("a locked session says what to do and that nothing is lost", () => {
  const page = render("locked");
  expect(page).toContain("Keychain");
  expect(page).toContain("Try again</button>");
});

test.each(["connecting", "connected"] as const)(
  "asks for nothing while %s",
  (status) => {
    expect(render(status)).toBe("");
  },
);

test.each(["disconnected", "failed"] as const)(
  "offers to try again when %s",
  (status) => {
    expect(render(status)).toContain("Try again</button>");
  },
);
