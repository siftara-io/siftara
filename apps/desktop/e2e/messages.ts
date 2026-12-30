import type { Chat, Message } from "@siftara/core";

const MINUTE_MS = 60_000;
let count = 0;

/** All of these are invented. */
function example(
  chat: Chat,
  senderName: string,
  text: string,
): readonly [Message, Chat] {
  count += 1;
  return [
    {
      ref: {
        source: chat.source,
        chatId: chat.chatId,
        senderId: `${senderName}@example`,
        messageId: `example-${String(count)}`,
      },
      senderName,
      sentAt: Date.now() - count * MINUTE_MS,
      fromMe: false,
      content: { kind: "text", text },
      replyToMessageId: null,
      mentionsMe: false,
      repliesToMe: false,
      isRead: false,
    },
    chat,
  ];
}

const grace: Chat = {
  source: "whatsapp",
  chatId: "grace@example",
  name: "Grace",
  type: "private",
  phone: "256700000000",
};
const jobs: Chat = {
  source: "whatsapp",
  chatId: "jobs@example",
  name: "Tech Jobs",
  type: "group",
};

export const messages = [
  example(grace, "Grace", "Are you still coming tomorrow?"),
  example(grace, "Grace", "Mum is asking about the car."),
  example(jobs, "Peter", "Senior engineer wanted for a remote team."),
  example(jobs, "Sarah", "Good morning everyone, happy new week!"),
];
