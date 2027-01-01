# Data storage

Everything is kept in a private folder on your computer, outside the code.

```mermaid
erDiagram
  CHAT ||--o{ MESSAGE : contains
  MESSAGE ||--o{ LABEL : receives
  RUN ||--o{ LABEL : produces
  MESSAGE ||--o{ CORRECTION : "corrected by you"
  MESSAGE ||--o{ READ_REQUEST : "marked as done by you"
```

| Stored        | Why                                                    |
| ------------- | ------------------------------------------------------ |
| Chats         | Names, and whether you always want or ignore them      |
| Contacts      | The names you saved, to show instead of WhatsApp names |
| Messages      | Sender, time, text, and whether they are read          |
| Runs          | When sorting ran, with which model, and any errors     |
| Labels        | The result, reason and confidence for each message     |
| Corrections   | What you changed, to improve later runs                |
| Read requests | What to mark as read, and whether it was sent          |

The WhatsApp session is stored separately and encrypted, because it gives access to the account itself.

## How long it is kept

Emptying the Done list erases the text, sender names, labels and corrections of the messages in it at once. Your saved contacts stay. Only their IDs, chat and times stay, to recognise them if WhatsApp sends them again.

Messages are deleted after 30 days by default, along with labels and corrections containing their text. One command unlinks WhatsApp and erases everything.
