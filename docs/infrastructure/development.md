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

- **AI accuracy** is measured with `pnpm accuracy <model>` on your own machine, against a set of invented, labelled messages in English, Luganda and a mix, whenever the model or prompt changes. It lists the relevant messages that were missed and the ones wrongly shown as relevant.
- **Real WhatsApp behaviour**, such as unread badges and blue ticks, is checked by hand on a secondary account.

## Releases

On a Mac with this repository, `pnpm run update-app` installs Siftara, and updates it when you run it again. From the `main` branch it fetches the latest version, builds it, closes the running copy, replaces the app in Applications and opens it. If the build fails, the installed version stays as it was. Your data is kept outside the app.

Siftara cannot update itself, because macOS accepts that only from an app with a paid Apple signature. See [why it is not signed](../decisions/0007-unsigned-installer.md).

For a Mac without the repository, `pnpm run package` builds the installer for Apple Silicon into `apps/desktop/dist`, and `pnpm run package:intel` builds the one for Intel Macs. Database changes are applied automatically at startup.

See [Contributing](../../CONTRIBUTING.md) for the working rules.
