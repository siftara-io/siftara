# 3. Sorting messages

At 08:00, 13:00 and 19:00 Kampala time, Siftara sorts every new group message. Personal messages are not sorted: they were sent to you, so the inbox always shows them all. Groups you [follow](4-the-inbox.md) are not sorted either: you asked to see everything.

```mermaid
flowchart TD
  N[New messages] --> R{Does a simple<br/>rule decide it?}
  R -->|yes| L[Label]
  R -->|no| M[Local AI model reads it<br/>with nearby messages]
  M --> V{Clear, valid answer?}
  V -->|yes| L
  V -->|no| U[Uncertain]
```

## The three labels

- **Relevant:** you probably want to see it, such as a family meeting, a suitable job or a question for you.
- **Uncertain:** Siftara is not sure, so you decide.
- **Low priority:** greetings, memes and unrelated discussion.

Every label comes with a short reason.

## How it decides

**Rules come first.** Some cases need no AI: chats you chose to ignore, direct mentions and replies to you.

**The model handles the rest.** It sees a few surrounding messages, so it can recognise "can the engineer in the family help?" as being about you. It also uses your stated preferences and past corrections.

**Doubt never hides a message.** If the answer is missing, broken or unsure, the message becomes uncertain, not low priority.

The model runs on your computer through Ollama. It can only return a label, and has no way to act on anything.

Next: [The inbox](4-the-inbox.md)
