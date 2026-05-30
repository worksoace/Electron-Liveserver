# Electron Live Server

Electron Live Server is a VS Code extension for running Electron apps during development with live reload. It is built for Electron projects that need a Live Server-style workflow without leaving VS Code.

## Features

- Start, stop, and restart Electron from the Command Palette or status bar.
- Watch HTML, CSS, JavaScript, TypeScript, JSX, and TSX files for changes.
- Choose between full process restart and BrowserWindow reload strategies.
- Run an npm start script or launch Electron directly.
- View timestamped process, watcher, and reload logs in a VS Code output channel.
- Use multi-root workspaces with folder selection.
- Auto-detect Electron projects from package metadata and common entry files.
- Configure debounce timing, ignored files, launch arguments, and environment variables.

## Commands

| Command | Description |
| --- | --- |
| `Electron Live Server: Start` | Start Electron and the file watcher |
| `Electron Live Server: Stop` | Stop Electron and the file watcher |
| `Electron Live Server: Restart` | Restart Electron while keeping the watcher active |
| `Electron Live Server: Open Logs` | Open the Electron Live Server output channel |
| `Electron Live Server: Show Quick Actions` | Open the status bar quick actions menu |

## Settings

```json
{
  "electronLiveServer.autoStart": false,
  "electronLiveServer.reloadStrategy": "reload",
  "electronLiveServer.useNpmScript": true,
  "electronLiveServer.startScript": "start",
  "electronLiveServer.showNotifications": true,
  "electronLiveServer.electronPath": "",
  "electronLiveServer.ignorePatterns": [
    "**/node_modules/**",
    "**/dist/**",
    "**/build/**",
    "**/.git/**"
  ],
  "electronLiveServer.debounceMs": 150,
  "electronLiveServer.startupArgs": [],
  "electronLiveServer.env": {}
}
```

## Reload Strategies

`reload` is the default strategy. It reloads BrowserWindow contents through an injected reload bridge and falls back to a process restart for main-process files.

`restart` fully restarts the Electron process whenever a watched file changes.

## Electron Entry Detection

The extension looks for an Electron entry point in this order:

1. The `main` field in `package.json`.
2. `electron/main.js` or `electron/main.ts`.
3. `main.js` or `main.ts`.
4. `src/main.js` or `src/main.ts`.

A warning is shown when no entry file can be detected.

## Development

### Prerequisites

- Node.js 18 or newer
- VS Code 1.85 or newer

### Install

```bash
npm install
```

### Build

```bash
npm run compile
```

### Test

```bash
npm run lint
npm run test
```

### Debug

1. Open this folder in VS Code.
2. Press `F5` to launch an Extension Development Host.
3. Open an Electron project in the new window.
4. Run `Electron Live Server: Start`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run compile` | Build the extension and reload bridge |
| `npm run watch` | Build in watch mode |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run package` | Create a VSIX package |
| `npm run publish` | Publish the extension package |

## Project Structure

```text
src/
  commands/          Command registration
  reload-bridge/     Injected Electron reload server
  services/          Process, config, output, and status bar services
  test/              Test suite
  types/             Shared TypeScript types
  ui/                Quick pick menu
  utils/             Workspace, entry, launch, and reload helpers
  watchers/          Chokidar file watcher
  extension.ts       Extension entry point
```

## Requirements

The target Electron project must have:

- A valid `package.json`.
- `electron` in `dependencies` or `devDependencies`.
- A detectable main entry file or npm start script.

## Publishing

See [PUBLISHING.md](./PUBLISHING.md) for marketplace deployment instructions.

## License

MIT
