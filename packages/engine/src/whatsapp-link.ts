import type { Chat } from "@siftara/core";

/** Opens WhatsApp's own app, wherever it was left. */
export const WHATSAPP_APP = "whatsapp://";

/**
 * Opens the chat in WhatsApp's own app, or only the app when there is no link to the chat,
 * as for groups. It never carries any text, so nothing is ever drafted for the user.
 */
export function whatsAppLink(chat: Chat): string {
  return opensChat(chat)
    ? `whatsapp://send?phone=${chat.phone ?? ""}`
    : WHATSAPP_APP;
}

export function opensChat({ type, phone }: Chat): boolean {
  return type === "private" && phone !== undefined;
}
