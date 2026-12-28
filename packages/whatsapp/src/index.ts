import type { MessageSource } from "@siftara/core";
import { makeWASocket } from "baileys";
import { WhatsAppGateway, type WhatsAppOptions } from "./gateway.ts";

export { SOURCE_NAME, type WhatsAppOptions } from "./gateway.ts";
export {
  SessionLockedError,
  type KeyProtector,
} from "./session/key-protector.ts";

export function createWhatsAppSource(options: WhatsAppOptions): MessageSource {
  return new WhatsAppGateway(options, makeWASocket);
}
