# 5. Marking as read

This is the only thing Siftara changes on your WhatsApp account, and it happens only when you approve it.

```mermaid
sequenceDiagram
  participant You
  participant Inbox
  participant Engine
  participant WhatsApp
  You->>Inbox: Mark 3 messages as read
  Inbox->>You: Confirm? Says if senders will see it
  You->>Inbox: Yes
  Inbox->>Engine: Those 3 messages
  Engine->>Engine: Checks and records the request
  Engine->>WhatsApp: Mark as read
  Engine->>Inbox: Done, or failed with a retry option
```

## Two rules

**Only what you saw.** If a fourth message arrives while you are confirming, it stays unread.

**No surprises for senders.** Whether senders see blue ticks depends on the read receipts setting in your WhatsApp privacy settings. If it is on, they will see them. If it is off, only your own devices are updated. The confirmation tells you which applies.

Back to the [overview](../README.md)
