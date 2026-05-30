import * as http from 'node:http';
import WebSocket from 'ws';

interface CdpTarget {
  type: string;
  webSocketDebuggerUrl?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function httpGet(url: string, timeoutMs = 2000): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      let data = '';

      response.on('data', (chunk) => {
        data += chunk.toString();
      });

      response.on('end', () => {
        if (response.statusCode && response.statusCode >= 200 && response.statusCode < 300) {
          resolve(data);
          return;
        }
        reject(new Error(`HTTP ${response.statusCode ?? 'unknown'}`));
      });
    });

    request.on('error', reject);
    request.setTimeout(timeoutMs, () => {
      request.destroy();
      reject(new Error('Request timed out'));
    });
  });
}

export async function waitForCdp(
  port: number,
  timeoutMs = 15000,
  intervalMs = 250
): Promise<boolean> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      await httpGet(`http://127.0.0.1:${port}/json/version`, 1000);
      return true;
    } catch {
      await sleep(intervalMs);
    }
  }

  return false;
}

export async function reloadPagesViaCdp(port: number): Promise<boolean> {
  let rawTargets: string;

  try {
    rawTargets = await httpGet(`http://127.0.0.1:${port}/json/list`);
  } catch {
    return false;
  }

  const targets = JSON.parse(rawTargets) as CdpTarget[];
  const pages = targets.filter(
    (target) => target.type === 'page' && target.webSocketDebuggerUrl
  );

  if (pages.length === 0) {
    return false;
  }

  let reloaded = false;
  for (const page of pages) {
    if (!page.webSocketDebuggerUrl) {
      continue;
    }
    reloaded = (await reloadPage(page.webSocketDebuggerUrl)) || reloaded;
  }

  return reloaded;
}

function reloadPage(wsUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    const ws = new WebSocket(wsUrl);
    let finished = false;

    const finish = (ok: boolean): void => {
      if (finished) {
        return;
      }
      finished = true;
      try {
        ws.close();
      } catch {
        // ignore close errors
      }
      resolve(ok);
    };

    ws.on('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Page.enable', params: {} }));
      ws.send(
        JSON.stringify({
          id: 2,
          method: 'Page.reload',
          params: { ignoreCache: true },
        })
      );
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString()) as { id?: number };
        if (message.id === 2) {
          finish(true);
        }
      } catch {
        finish(false);
      }
    });

    ws.on('error', () => finish(false));
    setTimeout(() => finish(false), 5000);
  });
}
