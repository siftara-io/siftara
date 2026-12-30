import { z } from "zod";
import { identifierSchema, sourceNameSchema } from "../message/message.ts";

export const chatSchema = z.strictObject({
  source: sourceNameSchema,
  chatId: identifierSchema,
  name: z.string().min(1).nullable(),
  type: z.enum(["private", "group"]),
  /** Digits only. Known for some private chats, and needed to open them in WhatsApp. */
  phone: z
    .string()
    .regex(/^\d{5,20}$/)
    .optional(),
});
export type Chat = z.infer<typeof chatSchema>;

/** Chosen by the user, so it is kept apart from what a source reports about a chat. */
export const chatPreferenceSchema = z.enum([
  "automatic",
  "always-relevant",
  "ignored",
]);
export type ChatPreference = z.infer<typeof chatPreferenceSchema>;
