# 2. Collecting messages

While Siftara is running, new messages are saved to a database on your computer as they arrive. Nothing is analysed yet.

| Content                            | What happens                                           |
| ---------------------------------- | ------------------------------------------------------ |
| Private and group text             | Saved                                                  |
| Photo or video with a caption      | The caption is saved, with a note that there was media |
| Voice notes, stickers, other media | Saved as a placeholder such as "voice note"            |
| Statuses and channels              | Ignored                                                |

Edits and deletions update the saved copy. A message delivered twice is saved once.

## How messages stay unread

Receiving a message and reading it are separate signals in WhatsApp. Siftara sends the first and not the second:

- The sender can see that the message was **delivered**, as with any linked device.
- The sender does **not** see that it was read, and it stays unread on your phone.

If you read a private chat on your phone, Siftara notices and updates the inbox. Whether group chats behave the same way still needs testing.

Next: [Sorting messages](3-sorting-messages.md)
