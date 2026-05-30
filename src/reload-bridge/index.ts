/**
 * Injected into the Electron main process via --require on the electron binary.
 * Must NOT import electron at module load time — NODE_OPTIONS would break npm/node.
 */
/* eslint-disable @typescript-eslint/no-var-requires */
(function setupReloadBridge(): void {
  if (!process.versions.electron) {
    return;
  }

  const http = require('node:http') as typeof import('node:http');
  const { app, BrowserWindow } = require('electron') as typeof import('electron');

  const PORT = Number(process.env.ELECTRON_LIVE_SERVER_PORT ?? 0);
  let server: import('node:http').Server | undefined;

  function reloadAllWindows(): number {
    const windows = BrowserWindow.getAllWindows();
    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.webContents.reloadIgnoringCache();
      }
    }
    return windows.length;
  }

  function startReloadServer(): void {
    if (!PORT || server) {
      return;
    }

    server = http.createServer((req, res) => {
      if (req.method === 'GET' && req.url === '/reload') {
        const count = reloadAllWindows();
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(`reloaded ${count} window(s)`);
        return;
      }

      if (req.method === 'GET' && req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('ok');
        return;
      }

      res.writeHead(404);
      res.end('not found');
    });

    server.listen(PORT, '127.0.0.1', () => {
      process.stdout?.write?.(
        `[electron-live-server] reload bridge listening on ${PORT}\n`
      );
    });
  }

  function setup(): void {
    startReloadServer();

    if (process.env.ELECTRON_LIVE_SERVER_DEVTOOLS === '1') {
      app.on('browser-window-created', (_event, win) => {
        win.webContents.openDevTools({ mode: 'detach' });
      });
    }
  }

  if (app.isReady()) {
    setup();
  } else {
    app.whenReady().then(setup);
  }

  app.on('will-quit', () => {
    server?.close();
    server = undefined;
  });
})();

export {};
