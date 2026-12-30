import { z } from "zod";
import type { PromptMessage } from "../prompt/prompt.ts";

const DEFAULT_ADDRESS = "http://127.0.0.1:11434";
/** Addresses written as numbers, because a name could be pointed at another computer. */
const THIS_COMPUTER = new Set(["127.0.0.1", "[::1]"]);
const LONGEST_WAIT_MS = 120_000;

const options = {
  temperature: 0,
  seed: 1,
  // Ollama cuts off longer prompts without saying so. This fits the longest we send.
  num_ctx: 8_192,
  num_predict: 400,
};

const detailsSchema = z.object({
  remote_host: z.string().optional(),
  remote_model: z.string().optional(),
});
const replySchema = z.object({ message: z.object({ content: z.string() }) });

/** The model could not be asked at all, so its messages stay unsorted until the next run. */
export class ModelUnavailableError extends Error {
  override readonly name = "ModelUnavailableError";
}

/** Asks a model run by Ollama on this computer. It can answer with text and do nothing else. */
export class LocalModel {
  readonly name: string;
  readonly #address: string;
  #checked: Promise<void> | undefined;

  constructor(name: string, address = DEFAULT_ADDRESS) {
    this.name = name;
    this.#address = requireThisComputer(address);
  }

  async ask(
    messages: readonly PromptMessage[],
    answerSchema: object,
  ): Promise<string> {
    await this.#requireLocalModel();
    const reply = await this.#post("/api/chat", replySchema, {
      messages,
      format: answerSchema,
      stream: false,
      think: false,
      options,
    });
    return reply.message.content;
  }

  /** Ollama can pass requests on to its cloud, even though its own address is local. */
  async #requireLocalModel(): Promise<void> {
    this.#checked ??= this.#post("/api/show", detailsSchema, {}).then(
      ({ remote_host, remote_model }) => {
        if (remote_host || remote_model)
          throw new ModelUnavailableError("The model runs in the cloud");
      },
    );
    try {
      await this.#checked;
    } catch (error) {
      this.#checked = undefined;
      throw error;
    }
  }

  async #post<Reply>(
    path: string,
    schema: z.ZodType<Reply>,
    body: object,
  ): Promise<Reply> {
    try {
      const response = await fetch(this.#address + path, {
        method: "POST",
        body: JSON.stringify({ model: this.name, ...body }),
        redirect: "error",
        signal: AbortSignal.timeout(LONGEST_WAIT_MS),
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`Status ${String(response.status)}`);
      }
      return schema.parse(await response.json());
    } catch (error) {
      throw new ModelUnavailableError("The local model did not answer", {
        cause: error,
      });
    }
  }
}

function requireThisComputer(address: string): string {
  const { protocol, hostname, origin } = new URL(address);
  if (protocol !== "http:" || !THIS_COMPUTER.has(hostname))
    throw new Error("The model must run on this computer");
  return origin;
}
