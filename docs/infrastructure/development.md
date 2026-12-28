# Development and releases

```mermaid
flowchart LR
  I[Issue] --> T[Write tests] --> B[Build the change] --> P[Pull request] --> C{Checks pass?}
  C -->|yes| M[Merge to main]
  C -->|no| B
```

## Automated checks

GitHub Actions runs formatting, linting, type checks, tests and the build on every pull request, then opens the built app to check that it starts and keeps running when its window is closed. These checks never connect to WhatsApp or use real messages: the gateway is replaced by a stand-in and the examples are invented.

## Two things checked separately

- **AI accuracy** is measured with a command on your own machine, against a set of labelled examples, whenever the model or prompt changes.
- **Real WhatsApp behaviour**, such as unread badges and blue ticks, is checked by hand on a secondary account.

## Releases

For the MVP, updating means pulling the latest `main` and restarting. With the installer, it means replacing the app in Applications; your data is kept separately. `pnpm run package` builds the installer for Apple Silicon into `apps/desktop/dist`, and `pnpm run package:intel` builds the one for Intel Macs. Database changes are applied automatically at startup.

See [Contributing](../../CONTRIBUTING.md) for the working rules.
