# Data storage

Everything is kept in a private folder on your computer, outside the code.

```mermaid
erDiagram
  CHAT ||--o{ MESSAGE : contains
  MESSAGE ||--o{ LABEL : receives
  RUN ||--o{ LABEL : produces
  MESSAGE ||--o{ CORRECTION : "corrected by you"
  MESSAGE ||--o{ READ_REQUEST : "approved by you"
```

| Stored        | Why                                                |
| ------------- | -------------------------------------------------- |
| Chats         | Names, and whether you always want or ignore them  |
| Messages      | Sender, time, text, and whether they are read      |
| Runs          | When sorting ran, with which model, and any errors |
| Labels        | The result, reason and confidence for each message |
| Corrections   | What you changed, to improve later runs            |
| Read requests | What you approved, and whether it worked           |

The WhatsApp session is stored separately and encrypted, because it gives access to the account itself.

## How long it is kept

Messages are deleted after 30 days by default, along with labels and corrections containing their text. One command unlinks WhatsApp and erases everything.
