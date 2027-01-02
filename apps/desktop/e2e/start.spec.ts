import { spawn } from "node:child_process";
import { once } from "node:events";
import { electronPath, expect, test } from "./siftara.ts";

test("starts with an offer to link WhatsApp, in a locked-down window", async ({
  siftara,
}) => {
  await siftara.open();
  const { app, window } = siftara;
  await expect(
    window.getByRole("button", { name: "Link WhatsApp" }),
  ).toBeVisible();
  expect(await app.evaluate((electron) => electron.app.getName())).toBe(
    "Siftara",
  );
  // Adding to this list widens what a compromised page could do.
  expect(
    await window.evaluate(() => [
      Object.keys(Reflect.get(globalThis, "siftara") as object).sort(),
      typeof Reflect.get(globalThis, "require"),
      typeof Reflect.get(globalThis, "process"),
    ]),
  ).toEqual([
    [
      "blockSender",
      "connect",
      "eraseDone",
      "findInWhatsApp",
      "getConnection",
      "getInbox",
      "onConnection",
      "onInboxChange",
      "openInWhatsApp",
      "saveMarkRead",
      "saveProfile",
      "setDone",
      "setFollowed",
      "setPinned",
      "sort",
      "unblock",
    ],
    "undefined",
    "undefined",
  ]);
});

test("opens once and keeps running when its window is closed", async ({
  siftara,
}) => {
  await siftara.open();
  const { app, window } = siftara;
  await window.getByRole("heading", { name: "Siftara" }).waitFor();
  await window.close();
  expect(
    await app.evaluate((e) => e.BrowserWindow.getAllWindows().length),
  ).toBe(0);

  const reopened = app.waitForEvent("window");
  const second = spawn(electronPath, siftara.args, { stdio: "ignore" });
  const [inbox] = await Promise.all([reopened, once(second, "exit")]);
  expect(second.exitCode).toBe(0);
  await inbox.getByRole("heading", { name: "Siftara" }).waitFor();
});

test("shows the code to scan, and what to do when the connection is lost", async ({
  siftara,
}) => {
  await siftara.open();
  await siftara.showConnection({
    status: "needs-linking",
    linkCode: "example-code",
  });
  await expect(
    siftara.window.getByRole("img", { name: "QR code to scan with WhatsApp" }),
  ).toBeVisible();
  await siftara.showConnection({ status: "disconnected", linkCode: null });
  await expect(siftara.window.getByRole("alert")).toContainText(
    "WhatsApp is disconnected",
  );
});
