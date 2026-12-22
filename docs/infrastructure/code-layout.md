# Code layout

One repository holds everything, divided so that each part has one job.

```text
siftara/
├── apps/
│   ├── server/      schedule, sorting, storage and local API
│   └── web/         the inbox page
├── packages/
│   ├── core/        shared message types
│   └── whatsapp/    the WhatsApp gateway
└── docs/            these pages
```

```mermaid
flowchart LR
  web[apps/web] --> core[packages/core]
  server[apps/server] --> core
  server --> whatsapp[packages/whatsapp]
  whatsapp --> core
```

Arrows mean "uses". The inbox page reaches the server only through its API.

**One strict boundary:** only `packages/whatsapp` may use Baileys, and an automated check enforces it. To know what Siftara can do to your account, you need to read only that package.

**Tools:** TypeScript, Node.js, pnpm workspaces, SQLite, React and Ollama.

## Adding email or Telegram later

Each new source would be another package that turns its messages into the shared type. Sorting and the inbox should then need little change.
