/**
 * # Older messages
 *
 * WhatsApp sends these once, just after you scan the QR code. We keep the last few days and drop
 * the rest.
 */

import { HISTORY_DAYS, type SourceEvents } from "@siftara/core";
import {
  isPnUser,
  proto,
  type BaileysEventMap,
  type Chat as ReceivedChat,
  type WAMessage,
  type WASocket,
} from "baileys";
import { phoneOf, toChat, toMessage, type Me } from "./convert.ts";

/** WhatsApp may send more than this. Older messages are dropped and never saved. */
const HISTORY_MS = HISTORY_DAYS * 24 * 60 * 60 * 1000;

const { HistorySyncType } = proto.Message;
const wantedHistory = new Set<proto.Message.HistorySyncType | null | undefined>(
  [
    HistorySyncType.INITIAL_BOOTSTRAP,
    HistorySyncType.RECENT,
    HistorySyncType.PUSH_NAME,
  ],
);

/** Leaves out the full history, which can go back years. */
export function isWantedHistory({
  syncType,
}: proto.Message.IHistorySyncNotification): boolean {
  return wantedHistory.has(syncType);
}

/** Passes on the recent messages that WhatsApp sends once, in parts, just after linking. */
export function reportHistory(
  ev: WASocket["ev"],
  me: () => Me,
  events: SourceEvents,
): void {
  // Later parts can refer to chats and people described only in earlier ones.
  const chats = new Map<string, ReceivedChat>();
  const names = new Map<string, string>();

  const report = (received: WAMessage, oldest: number) => {
    const known = chats.get(received.key.remoteJid ?? "");
    const complete = completeMessage(received, known, names);
    const message = toMessage(complete, me());
    if (!message || message.sentAt < oldest) return;
    const chat = toChat(message, complete.key);
    const name = known?.displayName || known?.name || chat.name;
    const phone = chat.type === "private" ? phoneOfChat(known) : undefined;
    events.onMessage(message, { ...chat, name, ...(phone && { phone }) });
  };

  ev.on("messaging-history.set", (part: HistoryPart) => {
    for (const chat of part.chats) if (chat.id) chats.set(chat.id, chat);
    for (const { id, notify } of part.contacts)
      if (id && notify) names.set(id, notify);
    const oldest = Date.now() - HISTORY_MS;
    for (const message of part.messages) report(message, oldest);
  });
}

type HistoryPart = BaileysEventMap["messaging-history.set"];

/** Fills in what live messages always have, so both are saved under the same chat and sender. */
function completeMessage(
  received: WAMessage,
  chat: ReceivedChat | undefined,
  names: ReadonlyMap<string, string>,
): WAMessage {
  const { key, pushName } = received;
  const participant = key.participant || received.participant;
  const remoteJid = chat?.lidJid || key.remoteJid;
  const sender = participant || key.remoteJid || "";
  return {
    ...received,
    pushName: pushName || names.get(sender) || null,
    key: {
      ...key,
      ...(remoteJid && { remoteJid }),
      ...(participant && { participant }),
    },
  };
}

function phoneOfChat(chat: ReceivedChat | undefined): string | undefined {
  const address = [chat?.pnJid, chat?.id].find((jid) => jid && isPnUser(jid));
  return address ? phoneOf(address) : undefined;
}
