import type { Chat, ChatPreference, Message } from "@siftara/core";

export interface UserProfile {
  name: string;
  /** In the user's own words. */
  preferences: string;
}

export interface ClassificationInput {
  message: Message;
  chat: Chat;
  chatPreference: ChatPreference;
  /** The messages just before this one in the same chat, oldest first. */
  before: readonly Message[];
  user: UserProfile;
}
