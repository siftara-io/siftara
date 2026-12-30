import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  _electron,
  test as base,
  type ElectronApplication,
  type Page,
} from "@playwright/test";
import { saveMessages } from "@siftara/engine/testing";
import { channels, type ConnectionState } from "../src/shared/window-api.ts";
import { messages } from "./messages.ts";

export const electronPath = createRequire(import.meta.url)(
  "electron",
) as unknown as string;

/** What the app tried to do outside itself. None of it really happens. */
interface Outside {
  opened: string[];
  copied: string[];
}

/** The real, built app with its own empty data. It never contacts WhatsApp or a real model. */
export class Siftara {
  readonly #data = mkdtempSync(path.join(tmpdir(), "siftara-e2e-"));
  #app: ElectronApplication | undefined;
  #window: Page | undefined;

  readonly args = [
    path.resolve(import.meta.dirname, ".."),
    `--user-data-dir=${this.#data}`,
    // The Linux machines that run CI do not allow Electron's sandbox.
    ...(process.platform === "linux" ? ["--no-sandbox"] : []),
  ];

  get app(): ElectronApplication {
    if (!this.#app) throw new Error("The app is not open");
    return this.#app;
  }

  get window(): Page {
    if (!this.#window) throw new Error("The window is not open");
    return this.#window;
  }

  async open(): Promise<void> {
    this.#app = await _electron.launch({
      executablePath: electronPath,
      args: this.args,
    });
    await this.app.evaluate(({ clipboard, shell }) => {
      const outside: Outside = { opened: [], copied: [] };
      Object.assign(globalThis, {
        outside,
        fetch: () => Promise.reject(new Error("There is no network in tests")),
      });
      shell.openExternal = (address) => {
        outside.opened.push(address);
        return Promise.resolve();
      };
      clipboard.writeText = (text) => {
        outside.copied.push(text);
        return Promise.resolve();
      };
    });
    this.#window = await this.app.firstWindow();
  }

  /** Opens the app with messages, as if WhatsApp had been linked before. */
  async openWithMessages(): Promise<void> {
    saveMessages(path.join(this.#data, "private"), messages);
    await this.open();
    await this.showConnection({ status: "connected", linkCode: null });
  }

  async reopen(): Promise<void> {
    await this.app.close();
    await this.open();
    await this.showConnection({ status: "connected", linkCode: null });
  }

  /** Tells the window about a connection that does not exist. */
  async showConnection(state: ConnectionState): Promise<void> {
    await this.window.getByRole("heading", { name: "Siftara" }).waitFor();
    await this.app.evaluate(
      ({ BrowserWindow }, [channel, details]) => {
        BrowserWindow.getAllWindows()[0]?.webContents.send(channel, details);
      },
      [channels.connectionChanged, state] as const,
    );
  }

  /** Answers in place of Ollama: only messages with this word are relevant. */
  async useModelThatLikes(word: string): Promise<void> {
    await this.app.evaluate((_electron, liked) => {
      const answer = (address: string, { body }: { body: string }) => {
        if (address.endsWith("/api/show")) return {};
        const { messages } = JSON.parse(body) as {
          messages: { content: string }[];
        };
        const { message } = JSON.parse(messages[1]?.content ?? "") as {
          message: { text: string };
        };
        const isLiked = message.text.includes(liked);
        const content = JSON.stringify({
          reason: isLiked ? "It is about work." : "It is a greeting.",
          category: isLiked ? "job" : "social",
          label: isLiked ? "relevant" : "low-priority",
          confidence: 0.9,
        });
        return { message: { content } };
      };
      Object.assign(globalThis, {
        fetch: (address: string, request: { body: string }) =>
          Promise.resolve(Response.json(answer(address, request))),
      });
    }, word);
  }

  outside(): Promise<Outside> {
    return this.app.evaluate(
      () => (globalThis as unknown as { outside: Outside }).outside,
    );
  }

  dispose(): void {
    // Not closed politely: an app that is stuck would never answer.
    this.#app?.process().kill("SIGKILL");
    rmSync(this.#data, { recursive: true, force: true, maxRetries: 5 });
  }
}

export const test = base.extend<{ siftara: Siftara }>({
  // Playwright reads the names of what a fixture needs from this pattern.
  // eslint-disable-next-line no-empty-pattern
  siftara: async ({}, use) => {
    const siftara = new Siftara();
    await use(siftara);
    siftara.dispose();
  },
});
export { expect } from "@playwright/test";
