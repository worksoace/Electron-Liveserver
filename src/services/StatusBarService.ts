import * as vscode from 'vscode';
import type { ServerState } from '../types';

const STATE_LABELS: Record<ServerState, string> = {
  running: '$(zap) Electron Running',
  stopped: '$(debug-stop) Electron Stopped',
  restarting: '$(sync~spin) Restarting',
};

const STATE_TOOLTIPS: Record<ServerState, string> = {
  running: 'Electron Live Server is running. Click for actions.',
  stopped: 'Electron Live Server is stopped. Click for actions.',
  restarting: 'Electron Live Server is restarting...',
};

export class StatusBarService implements vscode.Disposable {
  private readonly _statusBarItem: vscode.StatusBarItem;
  private _state: ServerState = 'stopped';

  constructor() {
    this._statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      100
    );
    this._statusBarItem.command = 'electronLiveServer.showQuickPick';
    this.update('stopped');
    this._statusBarItem.show();
  }

  get state(): ServerState {
    return this._state;
  }

  update(state: ServerState): void {
    this._state = state;
    this._statusBarItem.text = STATE_LABELS[state];
    this._statusBarItem.tooltip = STATE_TOOLTIPS[state];
  }

  dispose(): void {
    this._statusBarItem.dispose();
  }
}
