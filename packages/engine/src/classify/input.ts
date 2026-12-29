import type { Chat, ChatPreference, Message } from "@siftara/core";
import { z } from "zod";

/** What the user says about themselves, in their own words. */
export const userProfileSchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  preferences: z.string().trim().min(1).max(2_000),
});
export type UserProfile = z.infer<typeof userProfileSchema>;

export interface ClassificationInput {
  message: Message;
  chat: Chat;
  chatPreference: ChatPreference;
  /** The messages just before this one in the same chat, oldest first. */
  before: readonly Message[];
  user: UserProfile;
}
