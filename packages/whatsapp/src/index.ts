import type { MessageSource } from "@siftara/core";
import { makeWASocket } from "baileys";
import { WhatsAppGateway, type WhatsAppOptions } from "./connection/gateway.ts";

export type { WhatsAppOptions } from "./connection/gateway.ts";
export { hasSavedSession } from "./session/session-store.ts";

export function createWhatsAppSource(options: WhatsAppOptions): MessageSource {
  return new WhatsAppGateway(options, makeWASocket);
}
