# What runs where

Siftara has no servers of its own. It is a Mac app that talks to WhatsApp and to an AI model on the same computer. If you [connect Google](../how-it-works/6-connecting-google.md), it will also talk to Google.

```mermaid
flowchart TB
  subgraph PC[Your Mac]
    subgraph APP[Siftara app]
      W[Window<br/>the inbox]
      E[Engine<br/>collects and sorts]
      W <--> E
    end
    O[Ollama<br/>AI model]
    D[(Database)]
    K[macOS Keychain<br/>encryption key]
    E <--> O
    E <--> D
    E --- K
  end
  E <-->|internet| WA[WhatsApp]
```

| Part     | Job                                                                          |
| -------- | ---------------------------------------------------------------------------- |
| Window   | Shows the inbox. It has no direct access to files, the database or WhatsApp. |
| Engine   | Connects to WhatsApp, keeps the schedule and stores messages                 |
| Database | A SQLite file; no separate database program                                  |
| Keychain | Protects the keys that unlock the WhatsApp session and the Google sign-in    |
| Ollama   | Runs the AI model. It is a separate app, installed once.                     |

The window and engine talk inside the app, not over a network, so other websites and devices have nothing to connect to.

## What this means in practice

- **The Mac must be on and awake** to collect and sort. [Recovery](schedule-and-recovery.md) covers what happens when it is not.
- **Closing the window does not stop Siftara.** It stays in the menu bar until you quit. Opening it again brings back the same copy, and you can choose there to start it at login.
- **Memory is the main limit.** The model shares it with everything else you have open.
- **You cannot open the inbox from your phone.** That is outside the MVP.
