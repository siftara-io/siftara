# 5. Marking as read

When you mark messages as done, Siftara also marks them as read in WhatsApp. This is the only thing it changes on your WhatsApp account. It is on at first, and **Settings** has one switch for personal messages and one for groups.

```mermaid
sequenceDiagram
  participant You
  participant Inbox
  participant Engine
  participant WhatsApp
  You->>Inbox: Mark 3 messages as done
  Inbox->>Engine: Those 3 messages
  Engine->>Engine: Records the request and waits 10 seconds
  Note over You,Engine: Undo cancels it
  Engine->>WhatsApp: Mark those 3 as read
```

## The rules

**Only what you marked.** Other messages in the same chat stay unread, and so does one that arrives in the meantime. If the sender edits a message while it is waiting, it returns to your list and is not marked as read.

**Time to undo.** WhatsApp cannot take this back, so Siftara waits until the offer to undo has normally gone. After that, putting a message back changes only Siftara.

**Nothing is lost.** If WhatsApp is disconnected or Siftara is closed, the request is kept and sent after the next connection. A failed one is tried again after a minute.

**Senders may see it.** If read receipts are on in your WhatsApp privacy settings, senders see blue ticks. If they are off, only your own devices are updated.

**Turning it off** also cancels what is still waiting. Messages you mark as done while it is off are never marked as read later.

## Not yet confirmed

How the unread badge on the phone behaves, especially in groups, still has to be checked on a real account. Messages that Siftara never collected can keep a chat unread.

Back to the [overview](../README.md)
