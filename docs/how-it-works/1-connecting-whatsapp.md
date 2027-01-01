# 1. Connecting WhatsApp

Siftara joins your account as a **linked device**, the same way WhatsApp Web does. You scan a QR code once, and the connection is remembered.

```mermaid
sequenceDiagram
  participant You
  participant Siftara
  participant WhatsApp
  Siftara->>You: Shows a QR code
  You->>WhatsApp: Scan it with your phone
  WhatsApp->>Siftara: Linked
  Siftara->>Siftara: Saves the session, encrypted
```

## The gateway

One small part of the code, the **gateway**, owns this connection. The rest of Siftara can ask it for only five things:

- Is WhatsApp connected?
- What messages have arrived?
- What has been read on the phone?
- What names did you save for your contacts?
- Mark these specific messages as read.

It has no "send" option, so nothing else in Siftara can send a message, even by mistake.

## Good to know

- Siftara connects quietly, without showing you as online. The connection library, Baileys, does the opposite by default, so we must switch that off.
- You can disconnect at any time from **Linked devices** on your phone.
- Baileys is unofficial, so there is a [risk to the account](../security/risks.md#whatsapp-restricts-the-account). Use a secondary account first.

Next: [Collecting messages](2-collecting-messages.md)
