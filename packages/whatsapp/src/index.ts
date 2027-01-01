/**
 * # Start here: how Siftara talks to WhatsApp
 *
 * The rest of the app uses only this file to reach WhatsApp.
 *
 * What happens to a new message:
 * 1. `connection/gateway.ts` keeps the connection to WhatsApp open.
 * 2. `messages/receive.ts` notices that a message arrived.
 * 3. `messages/convert.ts` rewrites it in a simpler form.
 * 4. The engine (`packages/engine`) saves it, and the window shows it.
 *
 * Words you will see:
 * - Baileys: the library that connects to WhatsApp, the way WhatsApp Web does.
 * - Socket: the open connection to WhatsApp.
 * - `ev.on("messages.upsert", …)`: runs when messages arrive, like `onClick` runs on a click.
 * - Upsert: add it, or update it if we already have it.
 * - JID: a WhatsApp address. One ending in `@s.whatsapp.net` is a phone number, `@lid` is a person
 *   whose number is hidden, and `@g.us` is a group.
 */

import type { MessageSource } from "@siftara/core";
import { makeWASocket } from "baileys";
import { WhatsAppGateway, type WhatsAppOptions } from "./connection/gateway.ts";

export type { WhatsAppOptions } from "./connection/gateway.ts";
export { hasSavedSession } from "./session/session-store.ts";

export function createWhatsAppSource(options: WhatsAppOptions): MessageSource {
  return new WhatsAppGateway(options, makeWASocket);
}
