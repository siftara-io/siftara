import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, expect, test } from "vitest";
import { LocalModel, ModelUnavailableError } from "./local-model.ts";

let server: Server | undefined;
afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

type Answer = (path: string, body: Record<string, unknown>) => unknown;

async function startOllama(answer: Answer, status = 200) {
  const requests: { path: string; body: Record<string, unknown> }[] = [];
  server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk: Buffer) => (text += chunk.toString()));
    request.on("end", () => {
      const path = request.url ?? "";
      const body = JSON.parse(text) as Record<string, unknown>;
      requests.push({ path, body });
      const location = "http://127.0.0.1:1/elsewhere";
      response.writeHead(status, status === 302 ? { location } : {});
      response.end(JSON.stringify(answer(path, body)));
    });
  });
  await new Promise<void>((ready) => server?.listen(0, "127.0.0.1", ready));
  const { port } = server.address() as AddressInfo;
  return { address: `http://127.0.0.1:${String(port)}`, requests };
}

const localAnswers: Answer = (path) =>
  path === "/api/show" ? {} : { message: { content: "answer" } };
const prompt = [{ role: "user", content: "data" }] as const;

test.each([
  "http://example.com:11434",
  "http://192.168.1.20:11434",
  "https://127.0.0.1:11434",
  "http://127.0.0.1.example.com",
  "http://127.0.0.1@example.com",
  "http://localhost:11434",
  "file:///tmp/model",
])("refuses the address %s", (address) => {
  expect(() => new LocalModel("m", address)).toThrow(/this computer/);
});

test("asks for a fixed form of answer and offers no tools", async () => {
  const { address, requests } = await startOllama(localAnswers);
  const model = new LocalModel("small", address);
  const schema = { type: "object" };
  await expect(model.ask(prompt, schema)).resolves.toBe("answer");
  const { body } = requests.at(-1) ?? { body: {} };
  expect(body).toMatchObject({ model: "small", stream: false, format: schema });
  expect(body).not.toHaveProperty("tools");
});

test.each([
  { remote_host: "https://ollama.com" },
  { remote_model: "big-model" },
])("refuses a model that runs in the cloud", async (details) => {
  const { address, requests } = await startOllama(() => details);
  const model = new LocalModel("big:cloud", address);
  await expect(model.ask(prompt, {})).rejects.toThrow(ModelUnavailableError);
  expect(requests.map(({ path }) => path)).toEqual(["/api/show"]);
});

test.each([302, 404, 500])(
  "reports status %i as unavailable",
  async (status) => {
    const { address } = await startOllama(() => ({ error: "data" }), status);
    await expect(new LocalModel("m", address).ask(prompt, {})).rejects.toThrow(
      ModelUnavailableError,
    );
  },
);

test("reports a model that is not running", async () => {
  const model = new LocalModel("m", "http://127.0.0.1:9");
  await expect(model.ask(prompt, {})).rejects.toThrow(ModelUnavailableError);
});
