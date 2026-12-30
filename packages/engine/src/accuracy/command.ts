import { parseArgs } from "node:util";
import type { Chat, Message } from "@siftara/core";
import { classify } from "../classify/classifier/classifier.ts";
import { LocalModel } from "../classify/local-model/local-model.ts";
import { PROMPT_VERSION } from "../classify/prompt/prompt.ts";
import type { Conversation, Example } from "./examples/example.ts";
import { conversations, exampleUser } from "./examples/examples.ts";
import { evaluate, formatReport, type LabelExample } from "./report/report.ts";
import { score } from "./score/score.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { every: { type: "string", default: "1" } },
});
const [modelName] = positionals;
const every = Number(values.every);
if (!modelName || !Number.isInteger(every) || every < 1) {
  console.error("Usage: pnpm accuracy <ollama model> [--every <n>]");
  process.exit(1);
}

const model = new LocalModel(modelName);
const labelExample: LabelExample = async (conversation, index) => {
  const chat = toChat(conversation);
  const messages = conversation.messages
    .slice(0, index + 1)
    .map((example, at) => toMessage(example, at, chat));
  const message = messages.pop();
  if (!message) throw new Error("There is no example at this position");
  const { label } = await classify(
    {
      message,
      chat,
      chatPreference: "automatic",
      before: messages,
      user: exampleUser,
    },
    model,
  );
  process.stderr.write(".");
  return label;
};

const started = performance.now();
const results = await evaluate(conversations, labelExample, every);
const seconds = (performance.now() - started) / 1000;
const per100 = (seconds / results.length) * 100;
console.log(
  `\n${modelName}, prompt ${PROMPT_VERSION}, ${String(results.length)} messages, ${per100.toFixed(0)} seconds per 100\n`,
);
console.log(formatReport(score(results)));

function toChat({ chat, type }: Conversation): Chat {
  return { source: "whatsapp", chatId: chat, name: chat, type };
}

function toMessage(example: Example, at: number, chat: Chat): Message {
  return {
    ref: {
      source: chat.source,
      chatId: chat.chatId,
      senderId: example.sender,
      messageId: String(at),
    },
    senderName: example.sender,
    sentAt: at,
    fromMe: false,
    content: { kind: "text", text: example.text },
    replyToMessageId: null,
    mentionsMe: false,
    repliesToMe: false,
    isRead: false,
  };
}
