import type { MessageSource } from "@siftara/core";
import { makeWASocket } from "baileys";
import { WhatsAppGateway, type WhatsAppOptions } from "./gateway.ts";

export type { WhatsAppOptions } from "./gateway.ts";
export { hasSavedSession } from "./session-store.ts";

export function createWhatsAppSource(options: WhatsAppOptions): MessageSource {
  return new WhatsAppGateway(options, makeWASocket);
}
