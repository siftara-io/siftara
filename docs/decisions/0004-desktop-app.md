# 0004: Build a desktop app with Electron

**Status:** Accepted, December 2026

## Context

Siftara is for one person and runs on their own Mac. The first design was a local server with an inbox page in the browser, which would mean starting it from a terminal and protecting a local web address from other websites.

## Decision

Package Siftara as an Electron app that installs on any Mac. Collecting, sorting and storage live in a separate engine that does not depend on Electron.

## Consequences

- It installs and opens like any other app, can stay in the menu bar and can start at login.
- The window talks to the engine directly, so no network port is opened.
- It uses a few hundred megabytes more memory than a plain server.
- Electron must be updated regularly for security fixes.
- Without a paid Apple Developer account, macOS warns when the app is first opened on another Mac.
- The engine could later run on an always-on machine without a rewrite.
