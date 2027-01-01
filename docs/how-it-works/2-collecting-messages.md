# 2. Collecting messages

While Siftara is running, new messages are saved to a database on your computer as they arrive. Nothing is analysed yet.

Just after you link your account, WhatsApp also sends recent history. Siftara keeps the last 3 days of it and drops the rest. This happens only once, so an account linked earlier has to be linked again to get it.

| Content                            | What happens                                           |
| ---------------------------------- | ------------------------------------------------------ |
| Private and group text             | Saved                                                  |
| Photo or video with a caption      | The caption is saved, with a note that there was media |
| Voice notes, stickers, other media | Saved as a placeholder such as "voice note"            |
| Statuses and channels              | Ignored                                                |

Edits update the saved copy. A deleted message loses its saved text and is shown as deleted. A message delivered twice is saved once, and one that cannot be decrypted is still listed, then filled in if its content arrives later.

## Names

People are shown under the name you saved in your contacts. Anyone you have not saved is shown under the name they chose in WhatsApp. WhatsApp sends your contacts to linked devices, and Siftara follows later changes. It can only read them: to rename someone, change the contact on your phone.

## How messages stay unread

Receiving a message and reading it are separate signals in WhatsApp. Siftara sends the first and not the second:

- The sender can see that the message was **delivered**, as with any linked device.
- The sender does **not** see that it was read, and it stays unread on your phone.

If you read a private chat on your phone, Siftara notices and updates the inbox. Whether group chats behave the same way still needs testing.

Next: [Sorting messages](3-sorting-messages.md)
