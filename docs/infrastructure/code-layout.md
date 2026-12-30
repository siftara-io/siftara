# Code layout

One repository holds everything, divided so that each part has one job.

```text
siftara/
├── apps/
│   └── desktop/     the Mac app
│       └── src/
│           ├── main/       opens the window and starts the engine
│           ├── preload/    the short list of requests the window can make
│           ├── renderer/   the window, built with React
│           └── shared/     types that both sides use
├── packages/
│   ├── core/        shared message types
│   ├── engine/      schedule, sorting and storage
│   ├── google/      the Google sign-in
│   ├── secrets/     keeps sign-ins encrypted
│   ├── sqlite/      opens private databases
│   └── whatsapp/    the WhatsApp gateway
└── docs/            these pages
```

## Inside the window

`renderer/` is organised like our other React apps:

| Folder        | Holds                                                                           |
| ------------- | ------------------------------------------------------------------------------- |
| `pages/`      | One component for each screen, made from features                               |
| `features/`   | Everything about one subject, such as `inbox/` or `connection/`                 |
| `styles/`     | Styles that every part shares, with colours, type and light or dark in `theme/` |
| `layouts/`    | What surrounds every page, such as the sidebar                                  |
| `components/` | Small pieces that belong to no single feature                                   |
| `lib/`        | Helpers without any React                                                       |
| `types/`      | Shared type definitions                                                         |
| `test/`       | Examples that several tests share                                               |

A test sits next to the file it covers. Where a folder would hold several subjects, each file and its test get a folder of their own. The styles of a single part sit beside it. Import from another folder with `@/`, such as `@/lib/format-time.ts`, and types from `shared/` with `@shared/`.

## How the parts depend on each other

```mermaid
flowchart LR
  desktop[apps/desktop] --> engine[packages/engine]
  engine --> whatsapp[packages/whatsapp]
  engine --> core[packages/core]
  engine --> sqlite[packages/sqlite]
  whatsapp --> core
  engine --> secrets[packages/secrets]
  whatsapp --> secrets
  google[packages/google] --> secrets
  secrets --> sqlite
  desktop --> core
```

Arrows mean "uses".

## Three boundaries

- **Only `packages/whatsapp` may use Baileys.** To know what Siftara can do to your account, you need to read only that package.
- **Only `packages/google` may contact Google.** It asks only for permission to read.
- **Only `apps/desktop` may use Electron.** The engine can then be tested, or later run elsewhere, without the app.

The lint check fails if Baileys or Electron is used elsewhere. The Google boundary is checked in review.

**Tools:** TypeScript, Electron, Node.js, pnpm workspaces, SQLite, React and Ollama.

## Adding another source

Each new source of messages would be another package that turns its messages into the shared type. Sorting and the inbox should then need little change.
