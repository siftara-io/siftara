import { z } from "zod";

export const identifierSchema = z.string().min(1);

/** Milliseconds since 1 January 1970, UTC. */
export const timestampSchema = z.int().nonnegative();

export const sourceNameSchema = z.enum(["whatsapp"]);
export type SourceName = z.infer<typeof sourceNameSchema>;

/** All four parts are needed: a message ID alone is not unique across chats and senders. */
export const messageRefSchema = z.strictObject({
  source: sourceNameSchema,
  chatId: identifierSchema,
  senderId: identifierSchema,
  messageId: identifierSchema,
});
export type MessageRef = z.infer<typeof messageRefSchema>;

/** Content we cannot read is still described, so the inbox can show that something arrived. */
export const messageContentSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: z.string().min(1) }),
  z.strictObject({
    kind: z.literal("media"),
    mediaType: z.enum([
      "image",
      "video",
      "audio",
      "voice-note",
      "sticker",
      "document",
    ]),
    caption: z.string().min(1).nullable(),
  }),
  z.strictObject({
    kind: z.literal("unsupported"),
    description: z.string().min(1),
  }),
  /** Arrived, but could not be decrypted. The real content may still follow. */
  z.strictObject({ kind: z.literal("undecrypted") }),
  z.strictObject({ kind: z.literal("deleted") }),
]);
export type MessageContent = z.infer<typeof messageContentSchema>;

export const messageSchema = z.strictObject({
  ref: messageRefSchema,
  senderName: z.string().min(1).nullable(),
  sentAt: timestampSchema,
  fromMe: z.boolean(),
  content: messageContentSchema,
  replyToMessageId: identifierSchema.nullable(),
  mentionsMe: z.boolean(),
  repliesToMe: z.boolean(),
  isRead: z.boolean(),
});
export type Message = z.infer<typeof messageSchema>;

/** A single string for a message's identity, safe to use as a map key. */
export function messageKey({
  source,
  chatId,
  senderId,
  messageId,
}: MessageRef): string {
  return JSON.stringify([source, chatId, senderId, messageId]);
}
