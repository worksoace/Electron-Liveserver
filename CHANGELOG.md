# Change Log

All notable changes to the Electron Live Server extension will be documented in this file.

## [0.1.6] - 2026-05-29

### Fixed

- CDP port flag must use `--remote-debugging-port=PORT` (not separate args — Electron treated port as app path)
- App path resolved to absolute workspace directory instead of `.`

## [0.1.5] - 2026-05-29

### Fixed

- Launch Electron via `electron.exe` directly instead of `electron.cmd` + shell (fixes `bad option: --remote-debugging-port`)
- Pass debug port as separate args: `--remote-debugging-port 9222`
- Strip `ELECTRON_RUN_AS_NODE` from env (inherited from VS Code breaks Electron flags)

## [0.1.4] - 2026-05-29

### Fixed

- Removed `--require` preload bridge (incompatible with Electron 42+ startup)
- Live reload now uses Chrome DevTools Protocol (`--remote-debugging-port`)
- Electron app starts cleanly without preload crashes

## [0.1.3] - 2026-05-29

### Fixed

- Reload bridge is copied into the project (`.electron-live-server/`) so `require('electron')` works inside Electron
- Fixes startup crash on Windows when bridge was loaded from the extension directory

## [0.1.2] - 2026-05-29

### Fixed

- Crash on start: removed `NODE_OPTIONS` injection that broke `npm run start`
- Simple `"start": "electron ."` scripts now launch Electron directly with `--require` reload bridge
- Reload bridge no longer loads in plain Node.js (fixes "Cannot find module 'electron'")
- Startup now fails fast with a clear error when Electron crashes
- File change log when Electron is not running

## [0.1.1] - 2026-05-29

### Fixed

- Start now runs `npm run start` by default (uses your project's start script)
- Live reload on save — instant BrowserWindow refresh for HTML/CSS/JS changes
- Reload bridge always injected via `NODE_OPTIONS` so it works with npm scripts
- VS Code save listener triggers reload immediately on Ctrl+S
- Default reload strategy changed to `reload` for faster UI updates

## [0.1.0] - 2026-05-29

### Added

- Start, Stop, Restart, and Open Logs commands
- Chokidar file watching with debounce for HTML, CSS, JS, TS, JSX, and TSX
- Configurable reload strategies: full restart and BrowserWindow reload
- Output channel with timestamped logs
- Status bar with quick actions menu
- Electron project auto-detection and entry file resolution
- Multi-root workspace folder selection
- Extension settings for auto-start, reload strategy, notifications, and more
- Cross-platform Electron process management (Windows, macOS, Linux)
