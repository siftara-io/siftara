// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { act, render as show, screen, userEvent } from "@/test/dom.ts";
import type { Inbox, InboxMessage, InboxSection } from "@shared/window-api.ts";
import { inbox, message } from "@/test/fixtures.ts";
import { MessagesPage } from "./MessagesPage.tsx";
import type { MessageView } from "@/features/inbox/views.ts";

const relevant: InboxSection = {
  total: 1,
  messages: [
    {
      ...message,
      text: 'Lunch? <img src="https://example.com/x.png"> https://example.com',
    },
  ],
};

const page = (
  change: Partial<Inbox> = {},
  view: MessageView = "relevant",
  onSetDone: () => Promise<void> = () => Promise.resolve(),
  onEraseDone: () => Promise<void> = () => Promise.resolve(),
) => (
  <MessagesPage
    inbox={{ ...inbox, ...change }}
    view={view}
    onSort={() => undefined}
    onOpen={() => undefined}
    onFind={() => Promise.resolve()}
    onSetDone={onSetDone}
    onPin={() => undefined}
    onBlock={() => Promise.resolve()}
    onFollow={() => Promise.resolve()}
    onEraseDone={onEraseDone}
  />
);
const graceAndPeter = [
  { id: 1, chatId: "grace", chat: "Grace", text: "Are you coming?" },
  { id: 2, chatId: "peter", chat: "Peter", text: "Thanks!" },
  { id: 3, chatId: "grace", chat: "Grace", text: "Hello?" },
].map((change) => ({ ...message, isGroup: false, sender: null, ...change }));
const render = (change?: Partial<Inbox>, view?: MessageView) =>
  renderToStaticMarkup(page(change, view));
const button = (name: string | RegExp) => screen.getByRole("button", { name });

/** The page of a chat, as HTML. */
const openChat = async (change: Partial<Inbox>, view?: MessageView) => {
  const { container } = show(page(change, view));
  await userEvent.click(button(/^Open: /));
  return container.innerHTML;
};
const withRelevant = (change: Partial<InboxMessage> = {}): Partial<Inbox> => ({
  sections: {
    ...inbox.sections,
    relevant: {
      total: 1,
      messages: relevant.messages.map((shown) => ({ ...shown, ...change })),
    },
  },
});

test("lists a chat once, with its latest message and how many there are", () => {
  const list = render(
    { personal: { total: 3, messages: graceAndPeter } },
    "personal",
  );
  expect(list.match(/<li>/g)).toHaveLength(2);
  expect(list).toContain('"Open: Grace, 2 messages"');
  expect(list).toContain("Are you coming?");
  expect(list).not.toContain("Hello?");
  expect(list).toContain('"Open: Peter, 1 message"');
  expect(list).not.toContain("Sort now");
});

test("opens a chat to show only its messages, and goes back", async () => {
  show(page({ personal: { total: 3, messages: graceAndPeter } }, "personal"));
  await userEvent.click(button("Open: Grace, 2 messages"));
  expect(screen.getByRole("heading", { name: "Grace" })).toBeDefined();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  expect(screen.getByText("Hello?")).toBeDefined();
  expect(document.activeElement).toBe(button("‹ Personal"));
  await userEvent.click(button("‹ Personal"));
  expect(screen.getByRole("heading", { name: "Personal" })).toBeDefined();
  expect(button("Open: Peter, 1 message")).toBeDefined();
});

test("marks the messages of one chat as done, from the list or inside it", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  const personal = { total: 3, messages: graceAndPeter };
  show(page({ personal }, "personal", onSetDone));
  await userEvent.click(button("Done: Grace, 2 messages"));
  await userEvent.click(button("Open: Grace, 2 messages"));
  await userEvent.click(button("Mark all as done"));
  expect(onSetDone.mock.calls).toEqual([
    [[1, 3], true],
    [[1, 3], true],
  ]);
});

test("returns to the list once a chat is empty, and stays there", () => {
  const all = { total: 3, messages: graceAndPeter };
  const { rerender } = show(page({ personal: all }, "personal"));
  act(() => {
    button(/^Open: Peter/).click();
  });
  const rest = {
    total: 2,
    messages: graceAndPeter.filter(({ id }) => id !== 2),
  };
  rerender(page({ personal: rest }, "personal"));
  expect(screen.getByRole("heading", { name: "Personal" })).toBeDefined();
  rerender(page({ personal: all }, "personal"));
  expect(screen.getByRole("heading", { name: "Personal" })).toBeDefined();
});

test("shows a group message with its sender, category and reason", async () => {
  const chat = await openChat(withRelevant());
  expect(chat).toContain("Family Group</h2>");
  expect(chat).toContain("Aunt Rose");
  expect(chat).toContain("family</span> A family event");
});

test("shows pinned messages in full, with their chat, and only unpins them", () => {
  const pinned = {
    total: 2,
    messages: [{ ...message, id: 9, isPinned: true }, ...relevant.messages],
  };
  const list = render({ pinned, profile: null }, "pinned");
  expect(list.match(/<li>/g)).toHaveLength(2);
  expect(list).toContain("Family Group");
  expect(list).toContain("Unpin</button>");
  expect(list).toContain("Find in WhatsApp");
  expect(list).not.toMatch(/checkbox|Done<|Block|Mark all|Sort now|Empty this/);
});

test("offers to mark a whole list only when there is something in it", () => {
  expect(render(withRelevant())).toContain("Mark all as done</button>");
  expect(render()).not.toContain("Mark all");
});

test("never offers to mark messages that are not on the screen", () => {
  const section = { ...relevant, total: 250 };
  const list = render({ sections: { ...inbox.sections, relevant: section } });
  expect(list).toContain("Mark these 1 as done</button>");
  expect(list).toContain("Only the newest 1 of 250 messages");
  expect(list).not.toContain("Mark all");
});

test("done messages can only be read, or erased together", async () => {
  const onEraseDone = vi.fn(() => Promise.resolve());
  const done = { total: 3, messages: graceAndPeter };
  show(page({ done, profile: null }, "done", undefined, onEraseDone));
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(
    screen.queryByRole("button", { name: /^Done|^Mark|^Sort/ }),
  ).toBeNull();
  await userEvent.click(button("Empty this list"));
  await userEvent.click(button("Erase"));
  expect(onEraseDone).toHaveBeenCalledOnce();

  await userEvent.click(button(/^Open: Grace/));
  expect(screen.getByText("Hello?")).toBeDefined();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(
    screen.queryByRole("button", { name: /^Done|^Mark|^Empty/ }),
  ).toBeNull();
});

test.each([
  ["Short", false],
  ["Long ".repeat(200), true],
])("folds a long message, and says so", async (text, isFolded) => {
  const chat = await openChat(withRelevant({ text }));
  expect(chat.includes("Show all</button>")).toBe(isFolded);
});

test("shows text only as text, without images or links", async () => {
  for (const html of [render(withRelevant()), await openChat(withRelevant())]) {
    expect(html).toContain("&lt;img");
    expect(html).not.toMatch(/<img|<a /);
  }
});

test.each([
  ["a person", true, true, ["Open chat in WhatsApp", "Find in WhatsApp"]],
  ["a photo from a person", true, false, ["Open chat in WhatsApp"]],
  ["a group", false, true, ["Find in WhatsApp"]],
  ["a photo in a group", false, false, ["Open WhatsApp"]],
])(
  "offers what WhatsApp can do for %s",
  async (_case, opensChat, canBeFound, links) => {
    const chat = await openChat(withRelevant({ opensChat, canBeFound }));
    const shown = [...chat.matchAll(/>([^<>]*WhatsApp)<\/button>/g)];
    expect(shown.map(([, text]) => text)).toEqual(links);
  },
);

test.each([
  ["while sorting", { isSorting: true }],
  ["with nothing new", { unsorted: 0 }],
])("cannot start sorting %s", (_case, change) => {
  expect(render(change)).toMatch(/<button[^>]*disabled[^>]*>Sort now/);
});

test("says what to do when the model is not running", () => {
  const lastRun = { finishedAt: 1, error: "model-unavailable" } as const;
  expect(render({ lastRun })).toContain("Open Ollama");
});

const markAll = async (onSetDone: () => Promise<void>) => {
  show(page(withRelevant(), "relevant", onSetDone));
  await userEvent.click(button("Mark all as done"));
};

test("undo puts back exactly what was marked", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  await markAll(onSetDone);
  await userEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(onSetDone.mock.calls).toEqual([
    [[1], true],
    [[1], false],
  ]);
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByText(/put back\./)).toBeNull();
});

test("says when marking failed", async () => {
  await markAll(() => Promise.reject(new Error("full disk")));
  expect(screen.getByText(/could not be saved/)).toBeDefined();
});

const three: InboxSection = {
  total: 3,
  messages: [1, 2, 3].map((id) => ({
    ...message,
    id,
    chatId: String(id),
    chat: `Chat ${String(id)}`,
  })),
};
const showList = (
  view: MessageView,
  onSetDone: () => Promise<void>,
  personal = three,
) => page({ personal }, view, onSetDone);
const tick = (id: number) =>
  userEvent.click(
    screen.getByRole("checkbox", { name: new RegExp(`Chat ${String(id)}`) }),
  );
const ticked = () => screen.queryAllByRole("checkbox", { checked: true });

test("acts on only the selected messages", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  const { rerender } = show(showList("personal", onSetDone));
  expect(screen.queryByRole("button", { name: "Mark as done" })).toBeNull();
  await tick(1);
  await tick(2);
  await tick(3);
  await tick(2);
  expect(screen.getByText("2 messages selected")).toBeDefined();
  await userEvent.click(button("Mark as done"));
  expect(onSetDone).toHaveBeenCalledExactlyOnceWith([1, 3], true);

  // They leave this list, and must not be selected if they return to it.
  rerender(showList("relevant", onSetDone));
  rerender(showList("personal", onSetDone));
  expect(ticked()).toHaveLength(0);
});

test("a selection can be cleared, and survives a failure", async () => {
  const onSetDone = vi.fn(() => Promise.reject(new Error("full disk")));
  show(showList("personal", onSetDone));
  await tick(1);
  await userEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  expect(screen.getByText(/could not be saved/)).toBeDefined();
  expect(ticked()).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(ticked()).toHaveLength(0);
});

test("never marks a selected message that has left the screen", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  const { rerender } = show(showList("personal", onSetDone));
  await tick(1);
  await tick(2);
  const left = { total: 2, messages: three.messages.slice(1) };
  rerender(showList("personal", onSetDone, left));
  expect(screen.getByText("1 message selected")).toBeDefined();
  await userEvent.click(screen.getByRole("button", { name: "Mark as done" }));
  expect(onSetDone).toHaveBeenCalledExactlyOnceWith([2], true);
});

test("selecting a chat selects all its messages, and opening it lets go of the others", async () => {
  const onSetDone = vi.fn(() => Promise.resolve());
  const personal = { total: 3, messages: graceAndPeter };
  show(page({ personal }, "personal", onSetDone));
  const box = (name: string) =>
    screen.getByRole<HTMLInputElement>("checkbox", { name: `Select: ${name}` });
  await userEvent.click(box("Grace, 2 messages"));
  await userEvent.click(box("Peter, 1 message"));
  expect(screen.getByText("3 messages selected")).toBeDefined();

  await userEvent.click(button("Open: Grace, 2 messages"));
  const [first] = screen.getAllByRole("checkbox");
  if (!first) throw new Error("There is no checkbox");
  await userEvent.click(first);
  expect(screen.getByText("1 message selected")).toBeDefined();
  await userEvent.click(button("‹ Personal"));
  expect(box("Grace, 2 messages").indeterminate).toBe(true);
  expect(ticked()).toHaveLength(0);
  await userEvent.click(button("Mark as done"));
  expect(onSetDone).toHaveBeenCalledExactlyOnceWith([3], true);
});
