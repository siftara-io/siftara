// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { act, render, screen, userEvent } from "@/test/dom.ts";
import { fakeSiftara } from "@/test/fake-siftara.ts";
import { inbox, message } from "@/test/fixtures.ts";
import { App } from "./App.tsx";

let siftara: ReturnType<typeof fakeSiftara>;
beforeEach(() => {
  siftara = fakeSiftara();
});
const heading = (name: string) => screen.findByRole("heading", { name });

test("offers to link WhatsApp, and connects only when asked", async () => {
  siftara.answers.connection = { status: "off", linkCode: null };
  render(<App />);
  const link = await screen.findByRole("button", { name: "Link WhatsApp" });
  expect(siftara.api.connect).not.toHaveBeenCalled();
  await userEvent.click(link);
  expect(siftara.api.connect).toHaveBeenCalledOnce();
});

test("starts with personal messages, or with the question when nothing is known", async () => {
  const { unmount } = render(<App />);
  await heading("Personal");
  unmount();
  siftara.answers.inbox = { ...inbox, profile: null };
  render(<App />);
  await heading("What matters to you?");
});

test("moves between the lists and asks what matters before showing groups", async () => {
  siftara.answers.inbox = { ...inbox, profile: null };
  render(<App />);
  await userEvent.click(
    await screen.findByRole("button", { name: /^Personal/ }),
  );
  await heading("Personal");
  await userEvent.click(screen.getByRole("button", { name: /^Relevant/ }));
  await heading("What matters to you?");
});

test("follows changes to the connection and the inbox", async () => {
  render(<App />);
  await heading("Personal");
  act(() => {
    siftara.tellConnection({ status: "disconnected", linkCode: null });
  });
  expect(screen.getByRole("alert").textContent).toContain("disconnected");
  siftara.answers.inbox = {
    ...inbox,
    personal: { total: 1, messages: [{ ...message, chat: "Grace" }] },
  };
  act(() => {
    siftara.tellInbox();
  });
  expect(await screen.findByText("Grace")).toBeDefined();
});

test("choosing the same list again closes the open chat", async () => {
  const personal = { total: 1, messages: [{ ...message, chat: "Grace" }] };
  siftara.answers.inbox = { ...inbox, personal };
  render(<App />);
  await userEvent.click(await screen.findByRole("button", { name: /^Open: / }));
  await heading("Grace");
  await userEvent.click(screen.getByRole("button", { name: /^Personal/ }));
  await heading("Personal");
});

test("passes every action on to the engine", async () => {
  const relevant = {
    total: 1,
    messages: [{ ...message, opensChat: true }],
  };
  siftara.answers.inbox = {
    ...inbox,
    sections: { ...inbox.sections, relevant },
  };
  render(<App />);
  await userEvent.click(
    await screen.findByRole("button", { name: /^Relevant/ }),
  );
  for (const name of [
    "Sort now",
    /^Open: /,
    "Open chat in WhatsApp",
    "Find in WhatsApp",
    /^Pin: /,
    /^Done: /,
  ])
    await userEvent.click(screen.getByRole("button", { name }));
  expect(siftara.api.sort).toHaveBeenCalledOnce();
  expect(siftara.api.openInWhatsApp).toHaveBeenCalledWith(1);
  expect(siftara.api.findInWhatsApp).toHaveBeenCalledWith(1);
  expect(siftara.api.setPinned).toHaveBeenCalledWith(1, true);
  expect(siftara.api.setDone).toHaveBeenCalledWith([1], true);

  await userEvent.click(
    screen.getByRole("button", { name: "What matters to you" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(siftara.api.saveProfile).toHaveBeenCalledWith(inbox.profile);
});

test("follows a group that the user picks", async () => {
  const group = { chatId: "jobs", name: "Tech Jobs", isFollowed: false };
  siftara.answers.inbox = { ...inbox, groups: [group] };
  render(<App />);
  await userEvent.click(
    await screen.findByRole("button", { name: /^Followed groups/ }),
  );
  await userEvent.click(screen.getByRole("checkbox", { name: "Tech Jobs" }));
  expect(siftara.api.setFollowed).toHaveBeenCalledWith("jobs", true);
});

test("blocks the sender of a message, and unblocks from the settings", async () => {
  siftara.answers.inbox = {
    ...inbox,
    personal: { total: 1, messages: [message] },
    blocked: [{ id: 5, name: "Peter" }],
  };
  render(<App />);
  for (const name of [/^Open: /, "Block Aunt Rose", "Block"])
    await userEvent.click(await screen.findByRole("button", { name }));
  expect(siftara.api.blockSender).toHaveBeenCalledWith(1);
  for (const name of ["Settings", "Unblock Peter"])
    await userEvent.click(screen.getByRole("button", { name }));
  expect(siftara.api.unblock).toHaveBeenCalledWith(5);
});

test("empties the list of done messages", async () => {
  siftara.answers.inbox = { ...inbox, done: { total: 1, messages: [message] } };
  render(<App />);
  for (const name of [/^Done/, "Empty this list", "Erase"])
    await userEvent.click(await screen.findByRole("button", { name }));
  expect(siftara.api.eraseDone).toHaveBeenCalledOnce();
});

test("the settings decide whether WhatsApp is told", async () => {
  render(<App />);
  await userEvent.click(
    await screen.findByRole("button", { name: "Settings" }),
  );
  await userEvent.click(
    screen.getByRole("checkbox", { name: "Personal messages" }),
  );
  expect(siftara.api.saveMarkRead).toHaveBeenCalledWith({
    personal: false,
    groups: true,
  });
});
