# What runs where

The MVP has no cloud servers. It runs on one computer and talks to WhatsApp.

```mermaid
flowchart TB
  subgraph PC[Your computer]
    B[Browser<br/>inbox page]
    S[Siftara server]
    O[Ollama<br/>AI model]
    D[(Database)]
    K[macOS Keychain<br/>encryption key]
    B <--> S
    S <--> O
    S <--> D
    S --- K
  end
  S <-->|internet| W[WhatsApp]
```

| Part           | Job                                                       | Reachable from     |
| -------------- | --------------------------------------------------------- | ------------------ |
| Siftara server | Connects to WhatsApp, runs the schedule, serves the inbox | This computer only |
| Ollama         | Runs the AI model                                         | This computer only |
| Database       | A SQLite file; no separate database program               | The server         |
| Keychain       | Holds the key that unlocks the WhatsApp session           | The server         |

The server is one Node.js program, not several services. For one user, that means one thing to start, stop and look at when something breaks.

## What this means in practice

- **The computer must be on and awake** to collect and sort. [Recovery](schedule-and-recovery.md) covers what happens when it is not.
- **Memory is the main limit.** The target machine has 16 GB, and the model shares it with everything else you have open.
- **You cannot open the inbox from your phone.** That would mean exposing private messages to a network, so it is outside the MVP.
