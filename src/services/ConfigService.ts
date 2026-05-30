import * as vscode from 'vscode';
import type { ElectronLiveServerConfig, ReloadStrategy } from '../types';
import { DEFAULT_IGNORE_PATTERNS } from '../types';

export class ConfigService implements vscode.Disposable {
  private readonly _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChange = this._onDidChange.event;

  private readonly _disposables: vscode.Disposable[] = [];

  constructor() {
    this._disposables.push(
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('electronLiveServer')) {
          this._onDidChange.fire();
        }
      })
    );
  }

  getConfig(): ElectronLiveServerConfig {
    const config = vscode.workspace.getConfiguration('electronLiveServer');

    return {
      autoStart: config.get<boolean>('autoStart', false),
      reloadStrategy: config.get<ReloadStrategy>('reloadStrategy', 'reload'),
      showNotifications: config.get<boolean>('showNotifications', true),
      electronPath: config.get<string>('electronPath', ''),
      ignorePatterns: config.get<string[]>('ignorePatterns', [
        ...DEFAULT_IGNORE_PATTERNS,
      ]),
      debounceMs: config.get<number>('debounceMs', 150),
      startupArgs: config.get<string[]>('startupArgs', []),
      env: config.get<Record<string, string>>('env', {}),
      autoOpenDevTools: config.get<boolean>('autoOpenDevTools', false),
      autoInstallElectron: config.get<boolean>('autoInstallElectron', false),
      useNpmScript: config.get<boolean>('useNpmScript', true),
      startScript: config.get<string>('startScript', 'start'),
    };
  }

  dispose(): void {
    this._onDidChange.dispose();
    for (const disposable of this._disposables) {
      disposable.dispose();
    }
  }
}
