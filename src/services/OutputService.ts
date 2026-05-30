import * as vscode from 'vscode';
import { formatTimestamp } from '../utils/workspace';

export class OutputService implements vscode.Disposable {
  private readonly _channel: vscode.OutputChannel;

  constructor() {
    this._channel = vscode.window.createOutputChannel('Electron Live Server');
  }

  show(preserveFocus = true): void {
    this._channel.show(preserveFocus);
  }

  log(message: string): void {
    this._channel.appendLine(`[${formatTimestamp()}] ${message}`);
  }

  logRaw(message: string): void {
    this._channel.append(message);
  }

  logStdout(chunk: string): void {
    for (const line of chunk.split(/\r?\n/)) {
      if (line.length > 0) {
        this._channel.appendLine(`[${formatTimestamp()}] [stdout] ${line}`);
      }
    }
  }

  logStderr(chunk: string): void {
    for (const line of chunk.split(/\r?\n/)) {
      if (line.length > 0) {
        this._channel.appendLine(`[${formatTimestamp()}] [stderr] ${line}`);
      }
    }
  }

  logWatcher(message: string): void {
    this.log(`[watcher] ${message}`);
  }

  clear(): void {
    this._channel.clear();
  }

  dispose(): void {
    this._channel.dispose();
  }
}
