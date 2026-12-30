# Code layout

One repository holds everything, divided so that each part has one job.

```text
siftara/
├── apps/
│   └── desktop/     the Mac app
│       └── src/
│           ├── main/       opens the window and starts the engine
│           └── renderer/   the inbox screen
├── packages/
│   ├── core/        shared message types
│   ├── engine/      schedule, sorting and storage
│   ├── secrets/     keeps sign-ins encrypted
│   ├── sqlite/      opens private databases
│   └── whatsapp/    the WhatsApp gateway
└── docs/            these pages
```

```mermaid
flowchart LR
  desktop[apps/desktop] --> engine[packages/engine]
  engine --> whatsapp[packages/whatsapp]
  engine --> core[packages/core]
  engine --> sqlite[packages/sqlite]
  whatsapp --> core
  engine --> secrets[packages/secrets]
  whatsapp --> secrets
  secrets --> sqlite
  desktop --> core
```

Arrows mean "uses".

## Two boundaries

- **Only `packages/whatsapp` may use Baileys.** To know what Siftara can do to your account, you need to read only that package.
- **Only `apps/desktop` may use Electron.** The engine can then be tested, or later run elsewhere, without the app.

The lint check fails if either is crossed.

**Tools:** TypeScript, Electron, Node.js, pnpm workspaces, SQLite, React and Ollama.

## Adding email or Telegram later

Each new source would be another package that turns its messages into the shared type. Sorting and the inbox should then need little change.
