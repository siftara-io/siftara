# Development and releases

```mermaid
flowchart LR
  I[Issue] --> T[Write tests] --> B[Build the change] --> P[Pull request] --> C{Checks pass?}
  C -->|yes| M[Merge to main]
  C -->|no| B
```

## Automated checks

| Check                        | Command                  | Before a commit | Before a push | On GitHub |
| ---------------------------- | ------------------------ | --------------- | ------------- | --------- |
| Formatting                   | `pnpm format:check`      | Changed files   |               | Yes       |
| Linting                      | `pnpm lint`              | Changed files   |               | Yes       |
| Types                        | `pnpm typecheck`         |                 | Yes           | Yes       |
| Unit tests                   | `pnpm test`              |                 | Yes           | Yes       |
| Coverage of the unit tests   | `pnpm test:coverage`     |                 |               | Yes       |
| Build, then end-to-end tests | `pnpm build && pnpm e2e` |                 |               | Yes       |

`pnpm check` runs all of them. `pnpm format` fixes the formatting. `pnpm install` turns on the checks before a commit and a push the first time. If they do not run, turn them on with `pnpm run prepare`.

**Unit tests** sit next to the code they cover. Tests that click or type use the helpers in the window's `test/` folder.

**End-to-end tests** are in `apps/desktop/e2e`. They open the real, built app with its real database and use it as a person would, so windows appear for a few seconds. Each test has its own empty data, apart from yours.

These checks never connect to WhatsApp, a real model or your clipboard, and never use real messages: stand-ins answer instead, and the examples are invented.

## Two things checked separately

- **AI accuracy** is measured with `pnpm accuracy <model>` on your own machine, against a set of invented, labelled messages in English, Luganda and a mix, whenever the model or prompt changes. It lists the relevant messages that were missed and the ones wrongly shown as relevant.
- **Real WhatsApp behaviour**, such as unread badges and blue ticks, is checked by hand on a secondary account.

## Releases

On a Mac with this repository, `pnpm run update-app` installs Siftara, and updates it when you run it again. From the `main` branch it fetches the latest version, builds it, closes the running copy, replaces the app in Applications and opens it. If the build fails, the installed version stays as it was. Your data is kept outside the app.

Siftara cannot update itself, because macOS accepts that only from an app with a paid Apple signature. See [why it is not signed](../decisions/0007-unsigned-installer.md).

For a Mac without the repository, `pnpm run package` builds the installer for Apple Silicon into `apps/desktop/dist`, and `pnpm run package:intel` builds the one for Intel Macs. Database changes are applied automatically at startup.

See [Contributing](../../CONTRIBUTING.md) for the working rules.
