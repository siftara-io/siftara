import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { _electron } from "playwright-core";

const executablePath = createRequire(import.meta.url)(
  "electron",
) as unknown as string;
const TIMEOUT_MS = 20_000;

// Opens the real, built app: a freeze while starting is invisible to the other tests.
void test(
  "opens once and keeps running when its window is closed",
  { timeout: 30_000 },
  async (t) => {
    const data = mkdtempSync(path.join(tmpdir(), "siftara-smoke-"));
    const args = [
      path.resolve(import.meta.dirname, ".."),
      `--user-data-dir=${data}`,
      // The Linux machines that run CI do not allow Electron's sandbox.
      ...(process.platform === "linux" ? ["--no-sandbox"] : []),
    ];
    const app = await _electron.launch({
      executablePath,
      args,
      timeout: TIMEOUT_MS,
    });
    const processes = [app.process()];
    t.after(() => {
      // Not closed politely: an app that is stuck would never answer.
      for (const running of processes) running.kill("SIGKILL");
      rmSync(data, { recursive: true, force: true, maxRetries: 5 });
    });

    const window = await app.firstWindow({ timeout: TIMEOUT_MS });
    await window.getByRole("heading", { name: "Siftara" }).waitFor();
    assert.equal(await app.evaluate((e) => e.app.getName()), "Siftara");

    // Getting this far with a button also proves that the engine answered the window.
    await window.getByRole("button", { name: "Link WhatsApp" }).waitFor();
    assert.deepEqual(
      await window.evaluate(() => [
        Object.keys(Reflect.get(globalThis, "siftara") as object).sort(),
        typeof Reflect.get(globalThis, "require"),
        typeof Reflect.get(globalThis, "process"),
      ]),
      [
        [
          "connect",
          "findInWhatsApp",
          "getConnection",
          "getInbox",
          "onConnection",
          "onInboxChange",
          "openInWhatsApp",
          "saveProfile",
          "setDone",
          "sort",
        ],
        "undefined",
        "undefined",
      ],
    );

    await window.close();
    assert.equal(
      await app.evaluate((e) => e.BrowserWindow.getAllWindows().length),
      0,
    );

    const reopened = app.waitForEvent("window", { timeout: TIMEOUT_MS });
    const second = spawn(executablePath, args, { stdio: "ignore" });
    processes.push(second);
    const [inbox] = await Promise.all([reopened, once(second, "exit")]);
    assert.equal(second.exitCode, 0);
    await inbox.getByRole("heading", { name: "Siftara" }).waitFor();
  },
);
