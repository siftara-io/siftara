/**
 * # Turns a WhatsApp message into a Siftara message
 *
 * WhatsApp has many kinds of messages. This turns them into the few kinds that Siftara uses, and
 * skips things that are not really messages, such as reactions.
 */

import type { Chat, Message, MessageContent, MessageRef } from "@siftara/core";
import {
  areJidsSameUser,
  extractMessageContent,
  getContentType,
  isJidBroadcast,
  isJidGroup,
  isPnUser,
  jidDecode,
  isJidNewsletter,
  jidNormalizedUser,
  WAMessageStubType,
  type Contact,
  type WAMessage,
  type WAMessageContent,
  type WAMessageKey,
} from "baileys";
import { SOURCE_NAME } from "../source-name.ts";

export type Me = Pick<Contact, "id" | "lid">;

/** Arrive like messages, but only act on another message or carry connection details. */
const notMessages = new Set<string>([
  "protocolMessage",
  "reactionMessage",
  "encReactionMessage",
  "pollUpdateMessage",
  "encEventResponseMessage",
  "secretEncryptedMessage",
  "keepInChatMessage",
  "pinInChatMessage",
]);

const descriptions: Partial<Record<string, string>> = {
  pollCreationMessage: "poll",
  pollCreationMessageV2: "poll",
  pollCreationMessageV3: "poll",
  contactMessage: "contact",
  contactsArrayMessage: "contacts",
  locationMessage: "location",
  liveLocationMessage: "live location",
  eventMessage: "event",
  groupInviteMessage: "group invitation",
  albumMessage: "album",
};

/** Statuses and channels are outside what Siftara collects. */
export function isIgnoredChat(jid: string): boolean {
  return Boolean(isJidBroadcast(jid)) || Boolean(isJidNewsletter(jid));
}

/** Returns undefined for anything that is not a message in a private or group chat. */
export function toMessage(received: WAMessage, me: Me): Message | undefined {
  const { key, isGroupStatus, pushName } = received;
  const ref = toMessageRef(key, me);
  if (!ref || isGroupStatus) return undefined;
  const content = toReceivedContent(received);
  if (!content) return undefined;

  const context = contextOf(received.message);
  const fromMe = key.fromMe === true;
  return {
    ref,
    senderName: pushName || null,
    sentAt: toMilliseconds(received.messageTimestamp),
    fromMe,
    content,
    replyToMessageId: context?.stanzaId || null,
    mentionsMe: (context?.mentionedJid ?? []).some((jid) => isMe(jid, me)),
    repliesToMe: isMe(context?.participant, me),
    isRead: fromMe,
  };
}

export function toMessageRef(
  key: WAMessageKey,
  me: Me,
): MessageRef | undefined {
  const { remoteJid: chatId, id: messageId } = key;
  if (!chatId || !messageId || isIgnoredChat(chatId)) return undefined;
  // My own address can arrive in two forms, so one is always used.
  const senderId = key.fromMe
    ? jidNormalizedUser(me.id)
    : key.participant || chatId;
  return { source: SOURCE_NAME, chatId, senderId, messageId };
}

/** Group names are not part of messages; they arrive separately. */
export function toChat(
  { ref, fromMe, senderName }: Message,
  key: WAMessageKey,
): Chat {
  const isGroup = isJidGroup(ref.chatId) === true;
  const phone = isGroup ? undefined : phoneOfSender(key);
  return {
    source: ref.source,
    chatId: ref.chatId,
    name: isGroup || fromMe ? null : senderName,
    type: isGroup ? "group" : "private",
    ...(phone && { phone }),
  };
}

/** WhatsApp often hides the number behind another address, and then gives it separately. */
function phoneOfSender({
  remoteJid,
  remoteJidAlt,
  fromMe,
}: WAMessageKey): string | undefined {
  // In my own messages the second address can be mine.
  const addresses = fromMe ? [remoteJid] : [remoteJid, remoteJidAlt];
  const address = addresses.find((jid) => jid && isPnUser(jid));
  return address ? phoneOf(address) : undefined;
}

export function phoneOf(address: string): string | undefined {
  const number = jidDecode(address)?.user;
  return number && /^\d{5,20}$/.test(number) ? number : undefined;
}

/** Large protocol numbers arrive as objects, which convert safely through text. */
function toMilliseconds(seconds: WAMessage["messageTimestamp"]): number {
  return Number(String(seconds ?? 0)) * 1000;
}

function toReceivedContent({
  message,
  messageStubType,
}: WAMessage): MessageContent | undefined {
  if (message) return toContent(message);
  return messageStubType === WAMessageStubType.CIPHERTEXT
    ? { kind: "undecrypted" }
    : undefined;
}

export function toContent(
  message: WAMessageContent,
): MessageContent | undefined {
  const content = extractMessageContent(message);
  const type = getContentType(content);
  if (!content || !type || notMessages.has(type)) return undefined;

  const text = content.conversation || content.extendedTextMessage?.text;
  if (text) return { kind: "text", text };
  return (
    toMedia(content) ?? {
      kind: "unsupported",
      description: descriptions[type] ?? "message of an unknown type",
    }
  );
}

function toMedia(content: WAMessageContent): MessageContent | undefined {
  const { imageMessage, videoMessage, documentMessage, audioMessage } = content;
  if (imageMessage) return media("image", imageMessage.caption);
  if (videoMessage) return media("video", videoMessage.caption);
  if (documentMessage) return media("document", documentMessage.caption);
  if (audioMessage) return media(audioMessage.ptt ? "voice-note" : "audio");
  if (content.stickerMessage) return media("sticker");
  return undefined;
}

function media(
  mediaType: Extract<MessageContent, { kind: "media" }>["mediaType"],
  caption?: string | null,
): MessageContent {
  return { kind: "media", mediaType, caption: caption || null };
}

/** Replies and mentions are recorded in the same place whatever the type of message. */
function contextOf(message: WAMessage["message"]) {
  const content = extractMessageContent(message ?? undefined);
  const type = getContentType(content);
  const part = type && content?.[type];
  return part && typeof part === "object" && "contextInfo" in part
    ? part.contextInfo
    : undefined;
}

function isMe(jid: string | null | undefined, me: Me): boolean {
  if (!jid) return false;
  return areJidsSameUser(jid, me.id) || areJidsSameUser(jid, me.lid);
}
