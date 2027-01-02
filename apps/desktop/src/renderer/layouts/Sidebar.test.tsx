import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { ConnectionState, Inbox } from "@shared/window-api.ts";
import { Sidebar } from "./Sidebar.tsx";

const section = (total: number) => ({ total, messages: [] });
const inbox: Inbox = {
  profile: null,
  markRead: { personal: true, groups: true },
  isSorting: false,
  unsorted: 0,
  lastRun: null,
  personal: section(41),
  followed: section(47),
  groups: [],
  blocked: [],
  pinned: section(46),
  done: section(45),
  sections: {
    relevant: section(42),
    uncertain: section(43),
    "low-priority": section(44),
  },
};
const render = (status: ConnectionState["status"]) => {
  vi.stubGlobal("localStorage", { getItem: () => "dark" });
  return renderToStaticMarkup(
    <Sidebar
      inbox={inbox}
      status={status}
      view="uncertain"
      onView={() => undefined}
    />,
  );
};

test("counts every kind of message, so nothing hides unseen", () => {
  const page = render("connected");
  for (const total of [41, 42, 43, 44, 45, 46, 47])
    expect(page).toContain(`>${String(total)}</span>`);
});

test("marks the one being shown", () => {
  expect(render("connected").match(/aria-current="page"/g)).toHaveLength(1);
});

test("always says how the connection is doing", () => {
  expect(render("connected")).toContain("Connected to WhatsApp");
  expect(render("disconnected")).toContain("Disconnected");
});

test("remembers the chosen theme", () => {
  expect(render("connected")).toMatch(/checked=""[^>]*\/><span>Dark/);
});
